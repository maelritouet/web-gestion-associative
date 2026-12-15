"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.creerApp = creerApp;
const path_1 = __importDefault(require("path"));
const express_1 = __importDefault(require("express"));
const express_session_1 = __importDefault(require("express-session"));
const helmet_1 = __importDefault(require("helmet"));
const env_1 = require("./config/env");
const auth_1 = require("./middlewares/auth");
const securite_1 = require("./middlewares/securite");
const erreurs_1 = require("./middlewares/erreurs");
const publicRoutes_1 = __importDefault(require("./routes/publicRoutes"));
const adminRoutes_1 = __importDefault(require("./routes/adminRoutes"));
const apiRoutes_1 = __importDefault(require("./routes/apiRoutes"));
const Evenement_1 = require("./models/Evenement");
const outils_1 = require("./utils/outils");
const RACINE = path_1.default.join(__dirname, '..');
/**
 * Fabrique l'application Express sans la démarrer : server.ts l'écoute sur un port,
 * les tests l'utilisent directement avec Supertest.
 */
function creerApp(options = {}) {
    const app = (0, express_1.default)();
    app.set('view engine', 'ejs');
    app.set('views', path_1.default.join(RACINE, 'views'));
    app.set('trust proxy', 1); // derrière un reverse-proxy (HTTPS terminé en amont)
    app.disable('x-powered-by');
    // En-têtes de sécurité HTTP (CSP, anti-clickjacking, nosniff…)
    app.use((0, helmet_1.default)({
        contentSecurityPolicy: {
            directives: {
                'default-src': ["'self'"],
                'style-src': ["'self'", 'https://fonts.googleapis.com'],
                // Attributs style="" autorisés (jauges de remplissage) : ils ne peuvent pas exécuter de script.
                'style-src-attr': ["'unsafe-inline'"],
                'font-src': ["'self'", 'https://fonts.gstatic.com'],
                'img-src': ["'self'", 'data:', 'https:'], // logos des associations : URL externes en HTTPS
                'script-src': ["'self'"],
                'form-action': ["'self'"],
                'upgrade-insecure-requests': env_1.env.isProd ? [] : null,
            },
        },
    }));
    app.use(express_1.default.static(path_1.default.join(RACINE, 'public'), { maxAge: env_1.env.isProd ? '1d' : 0 }));
    app.use(express_1.default.json({ limit: '100kb' }));
    app.use(express_1.default.urlencoded({ extended: false, limit: '100kb' }));
    // L'API REST (/api) est stateless (authentification par jeton JWT, sans session ni CSRF).
    app.use('/api', apiRoutes_1.default);
    app.use((0, express_session_1.default)({
        name: 'vie-asso.sid',
        secret: env_1.env.sessionSecret,
        store: options.sessionStore, // MongoStore en production, mémoire en test
        resave: false,
        saveUninitialized: false,
        cookie: {
            httpOnly: true, // inaccessible au JavaScript de la page (limite l'impact d'une XSS)
            sameSite: 'lax', // non envoyé sur les POST venant d'autres sites (anti-CSRF)
            secure: env_1.env.isProd,
            maxAge: 1000 * 60 * 60 * 24 * 7,
        },
    }));
    // Variables disponibles dans toutes les vues EJS
    app.locals.formaterDate = outils_1.formaterDate;
    app.locals.versInputDate = outils_1.versInputDate;
    app.locals.categories = Evenement_1.LIBELLES_CATEGORIES;
    app.use((req, res, next) => {
        res.locals.cheminCourant = req.originalUrl.split('?')[0];
        /** Lien vers une autre page de résultats en conservant les filtres actuels. */
        res.locals.lienPage = (page) => {
            const params = new URLSearchParams();
            for (const [cle, valeur] of Object.entries(req.query)) {
                if (typeof valeur === 'string' && valeur && cle !== 'page')
                    params.set(cle, valeur);
            }
            params.set('page', String(page));
            return `?${params.toString()}`;
        };
        next();
    });
    app.use(auth_1.chargerUtilisateur);
    app.use(securite_1.genererJetonCsrf);
    app.use(securite_1.flash);
    app.use('/admin', adminRoutes_1.default);
    app.use('/', publicRoutes_1.default);
    app.use(erreurs_1.routeIntrouvable);
    app.use(erreurs_1.gestionnaireErreurs);
    return app;
}
//# sourceMappingURL=app.js.map