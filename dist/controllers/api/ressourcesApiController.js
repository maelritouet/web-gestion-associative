"use strict";
var __createBinding = (this && this.__createBinding) || (Object.create ? (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    var desc = Object.getOwnPropertyDescriptor(m, k);
    if (!desc || ("get" in desc ? !m.__esModule : desc.writable || desc.configurable)) {
      desc = { enumerable: true, get: function() { return m[k]; } };
    }
    Object.defineProperty(o, k2, desc);
}) : (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    o[k2] = m[k];
}));
var __setModuleDefault = (this && this.__setModuleDefault) || (Object.create ? (function(o, v) {
    Object.defineProperty(o, "default", { enumerable: true, value: v });
}) : function(o, v) {
    o["default"] = v;
});
var __importStar = (this && this.__importStar) || (function () {
    var ownKeys = function(o) {
        ownKeys = Object.getOwnPropertyNames || function (o) {
            var ar = [];
            for (var k in o) if (Object.prototype.hasOwnProperty.call(o, k)) ar[ar.length] = k;
            return ar;
        };
        return ownKeys(o);
    };
    return function (mod) {
        if (mod && mod.__esModule) return mod;
        var result = {};
        if (mod != null) for (var k = ownKeys(mod), i = 0; i < k.length; i++) if (k[i] !== "default") __createBinding(result, mod, k[i]);
        __setModuleDefault(result, mod);
        return result;
    };
})();
Object.defineProperty(exports, "__esModule", { value: true });
exports.inscriptionsApi = exports.evenementsApi = exports.associationsApi = exports.utilisateursApi = void 0;
exports.index = index;
const utilisateurs = __importStar(require("../../services/utilisateurService"));
const associations = __importStar(require("../../services/associationService"));
const evenements = __importStar(require("../../services/evenementService"));
const inscriptions = __importStar(require("../../services/inscriptionService"));
const Association_1 = require("../../models/Association");
const permissions_1 = require("../../services/permissions");
const erreurs_1 = require("../../services/erreurs");
const outils_1 = require("../../utils/outils");
/**
 * Contrôleurs de l'API REST. Chaque fonction se contente de traduire HTTP <-> service ;
 * les règles métier et les droits sont dans les services (partagés avec le back-office).
 * Les erreurs levées sont converties en JSON par le gestionnaire d'erreurs global.
 */
const id = (req) => String(req.params.id);
const corps = (req) => (req.body && typeof req.body === 'object' ? req.body : {});
/* ---------------------------- Utilisateurs ---------------------------- */
exports.utilisateursApi = {
    async lister(req, res) {
        res.json(await utilisateurs.lister(req.utilisateur, { q: (0, outils_1.texte)(req.query.q), role: (0, outils_1.texte)(req.query.role) }));
    },
    async lire(req, res) {
        res.json(await utilisateurs.chargerAccessible(req.utilisateur, id(req)));
    },
    async creer(req, res) {
        res.status(201).json(await utilisateurs.creer(req.utilisateur, corps(req)));
    },
    async modifier(req, res) {
        res.json(await utilisateurs.modifier(req.utilisateur, id(req), corps(req)));
    },
    async supprimer(req, res) {
        await utilisateurs.supprimer(req.utilisateur, id(req));
        res.status(204).end();
    },
};
/* ---------------------------- Associations ---------------------------- */
exports.associationsApi = {
    /** Public : associations actives. Gestionnaire avec ?gestion=1 : toutes celles qu'il gère. */
    async lister(req, res) {
        if (req.query.gestion && (0, permissions_1.accedeAuBackOffice)(req.utilisateur)) {
            res.json(await associations.listerPourGestion(req.utilisateur));
            return;
        }
        res.json(await associations.listerActives((0, outils_1.texte)(req.query.q)));
    },
    /** Une association inactive n'est lisible que par ses gestionnaires. */
    async lire(req, res) {
        res.json(await associations.lire(req.utilisateur, id(req)));
    },
    async creer(req, res) {
        res.status(201).json(await associations.creer(req.utilisateur, corps(req)));
    },
    async modifier(req, res) {
        res.json(await associations.modifier(req.utilisateur, id(req), corps(req)));
    },
    async supprimer(req, res) {
        await associations.supprimer(req.utilisateur, id(req));
        res.status(204).end();
    },
};
/* ----------------------------- Événements ----------------------------- */
const filtresDepuis = (req) => ({
    q: (0, outils_1.texte)(req.query.q),
    categorie: (0, outils_1.texte)(req.query.categorie),
    association: (0, outils_1.texte)(req.query.association),
    quand: (0, outils_1.texte)(req.query.quand),
    statut: (0, outils_1.texte)(req.query.statut),
    page: req.query.page,
});
exports.evenementsApi = {
    /** Public : événements publiés. Gestionnaire avec ?gestion=1 : tous ceux qu'il gère (brouillons inclus). */
    async lister(req, res) {
        const resultat = req.query.gestion && (0, permissions_1.accedeAuBackOffice)(req.utilisateur)
            ? await evenements.listerPourGestion(req.utilisateur, filtresDepuis(req))
            : await evenements.rechercherPublics(filtresDepuis(req));
        res.json({ donnees: resultat.evenements, total: resultat.total, page: resultat.page, pages: resultat.pages });
    },
    /** Un brouillon n'est lisible que par les gestionnaires de son association. */
    async lire(req, res) {
        res.json(await evenements.trouver(req.utilisateur, id(req)));
    },
    async creer(req, res) {
        res.status(201).json(await evenements.creer(req.utilisateur, corps(req)));
    },
    async modifier(req, res) {
        res.json(await evenements.modifier(req.utilisateur, id(req), corps(req)));
    },
    async supprimer(req, res) {
        await evenements.supprimer(req.utilisateur, id(req));
        res.status(204).end();
    },
    async inscrits(req, res) {
        const { inscriptions: liste } = await inscriptions.listerInscrits(req.utilisateur, id(req));
        res.json(liste);
    },
};
/* ---------------------------- Inscriptions ---------------------------- */
exports.inscriptionsApi = {
    async lister(req, res) {
        res.json(await inscriptions.listerPourApi(req.utilisateur, (0, outils_1.texte)(req.query.evenement)));
    },
    async lire(req, res) {
        const inscription = await inscriptions.chargerAutorisee(req.utilisateur, id(req));
        res.json(await inscription.populate([
            { path: 'utilisateur', select: 'prenom nom email' },
            { path: 'evenement', select: 'titre date lieu' },
        ]));
    },
    /** POST { evenement } : l'utilisateur connecté s'inscrit lui-même. */
    async creer(req, res) {
        const evenement = (0, outils_1.texte)(corps(req).evenement);
        if (!evenement)
            throw (0, erreurs_1.requeteInvalide)('Le champ « evenement » est obligatoire', { evenement: 'Obligatoire' });
        res.status(201).json(await inscriptions.inscrire(req.utilisateur._id, evenement));
    },
    /** PATCH { statut: "annulee" } : la seule modification possible est l'annulation (pour se réinscrire : POST). */
    async modifier(req, res) {
        if ((0, outils_1.texte)(corps(req).statut) !== 'annulee') {
            throw (0, erreurs_1.requeteInvalide)('Statut invalide', { statut: 'Seule valeur possible : annulee' });
        }
        const inscription = await inscriptions.chargerAutorisee(req.utilisateur, id(req));
        res.json(await inscriptions.annuler(inscription));
    },
    async supprimer(req, res) {
        const inscription = await inscriptions.chargerAutorisee(req.utilisateur, id(req));
        await inscriptions.supprimer(inscription);
        res.status(204).end();
    },
};
/** GET /api : petite page d'aide listant les routes disponibles. */
async function index(_req, res) {
    res.json({
        nom: 'API Vie associative',
        authentification: 'Bearer JWT (en-tête Authorization: Bearer <token>)',
        associationsActives: await Association_1.Association.countDocuments({ statut: 'active' }),
        routes: {
            auth: ['POST /api/auth/inscription', 'POST /api/auth/connexion', 'POST /api/auth/renouveler', 'GET /api/auth/moi'],
            utilisateurs: ['GET /api/utilisateurs', 'GET|PATCH|DELETE /api/utilisateurs/:id', 'POST /api/utilisateurs'],
            associations: ['GET /api/associations', 'GET|PATCH|DELETE /api/associations/:id', 'POST /api/associations'],
            evenements: [
                'GET /api/evenements?q=&categorie=&association=&quand=&page=',
                'GET|PATCH|DELETE /api/evenements/:id',
                'POST /api/evenements',
                'GET /api/evenements/:id/inscrits',
            ],
            inscriptions: ['GET /api/inscriptions', 'POST /api/inscriptions', 'GET|PATCH|DELETE /api/inscriptions/:id'],
        },
    });
}
//# sourceMappingURL=ressourcesApiController.js.map