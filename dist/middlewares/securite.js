"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.genererJetonCsrf = genererJetonCsrf;
exports.verifierCsrf = verifierCsrf;
exports.flash = flash;
const crypto_1 = __importDefault(require("crypto"));
const erreurs_1 = require("../services/erreurs");
const METHODES_SURES = new Set(['GET', 'HEAD', 'OPTIONS']);
/**
 * Protection CSRF (jeton synchronisé) pour les formulaires HTML.
 * Un jeton aléatoire est stocké en session et injecté dans chaque formulaire ;
 * toute requête POST doit le renvoyer. Un site tiers ne peut pas le lire, donc ne peut pas forger la requête.
 */
function genererJetonCsrf(req, res, next) {
    if (!req.session.csrfToken)
        req.session.csrfToken = crypto_1.default.randomBytes(32).toString('hex');
    res.locals.csrfToken = req.session.csrfToken;
    next();
}
/** Vérifie le jeton sur toute requête qui modifie des données (à placer après le parsing du corps). */
function verifierCsrf(req, _res, next) {
    if (METHODES_SURES.has(req.method) || !req.session.csrfToken) {
        return next(METHODES_SURES.has(req.method) ? undefined : new erreurs_1.ErreurHttp(403, 'Session expirée : rechargez la page'));
    }
    const recu = req.body?._csrf ?? req.get('x-csrf-token');
    const attendu = Buffer.from(req.session.csrfToken);
    const fourni = Buffer.from(typeof recu === 'string' ? recu : '');
    // Comparaison à temps constant : ne divulgue pas le jeton caractère par caractère.
    if (fourni.length === attendu.length && crypto_1.default.timingSafeEqual(fourni, attendu))
        return next();
    next(new erreurs_1.ErreurHttp(403, 'Jeton de sécurité invalide ou expiré : rechargez la page et réessayez'));
}
/** Messages flash : stockés en session, affichés une seule fois sur la page suivante. */
function flash(req, res, next) {
    res.locals.flash = req.session.flash ?? [];
    delete req.session.flash;
    res.flash = (type, message) => {
        req.session.flash = [...(req.session.flash ?? []), { type, message }];
    };
    next();
}
//# sourceMappingURL=securite.js.map