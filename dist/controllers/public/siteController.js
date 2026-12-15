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
exports.accueil = accueil;
exports.listerAssociations = listerAssociations;
exports.afficherAssociation = afficherAssociation;
exports.listerEvenements = listerEvenements;
exports.afficherEvenement = afficherEvenement;
const evenements = __importStar(require("../../services/evenementService"));
const associations = __importStar(require("../../services/associationService"));
const inscriptions = __importStar(require("../../services/inscriptionService"));
const Association_1 = require("../../models/Association");
const outils_1 = require("../../utils/outils");
/** Contrôleur des pages publiques de consultation (accueil, associations, événements). */
async function accueil(_req, res) {
    const [prochains, nbAssociations] = await Promise.all([
        evenements.prochains(6),
        Association_1.Association.countDocuments({ statut: 'active' }),
    ]);
    res.render('public/accueil', { titre: 'Accueil', prochains, nbAssociations });
}
async function listerAssociations(req, res) {
    const q = (0, outils_1.texte)(req.query.q) ?? '';
    res.render('public/associations', { titre: 'Associations', associations: await associations.listerActives(q), q });
}
async function afficherAssociation(req, res) {
    const { association, evenements: aVenir } = await associations.trouverPublique(String(req.params.id));
    res.render('public/association', { titre: association.nom, association, evenements: aVenir });
}
async function listerEvenements(req, res) {
    const filtres = {
        q: (0, outils_1.texte)(req.query.q),
        categorie: (0, outils_1.texte)(req.query.categorie),
        association: (0, outils_1.texte)(req.query.association),
        quand: (0, outils_1.texte)(req.query.quand) ?? 'a-venir',
        page: req.query.page,
    };
    const [resultat, listeAssociations] = await Promise.all([
        evenements.rechercherPublics(filtres),
        associations.listerActives(),
    ]);
    res.render('public/evenements', {
        titre: 'Événements',
        ...resultat,
        filtres,
        associations: listeAssociations,
    });
}
async function afficherEvenement(req, res) {
    const evenement = await evenements.trouver(null, String(req.params.id)); // vue publique, même pour un gestionnaire
    const monInscription = req.utilisateur ? await inscriptions.inscriptionDe(req.utilisateur._id, evenement._id) : null;
    res.render('public/evenement', { titre: evenement.titre, evenement, monInscription });
}
//# sourceMappingURL=siteController.js.map