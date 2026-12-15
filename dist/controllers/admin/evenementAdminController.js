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
exports.lister = lister;
exports.formulaireCreation = formulaireCreation;
exports.creer = creer;
exports.formulaireModification = formulaireModification;
exports.modifier = modifier;
exports.changerStatut = changerStatut;
exports.supprimer = supprimer;
exports.inscrits = inscrits;
exports.actionInscription = actionInscription;
const evenements = __importStar(require("../../services/evenementService"));
const associations = __importStar(require("../../services/associationService"));
const inscriptions = __importStar(require("../../services/inscriptionService"));
const outils_1 = require("../../utils/outils");
const permissions_1 = require("../../services/permissions");
const outils_2 = require("../outils");
const erreurs_1 = require("../../services/erreurs");
function donneesFormulaire(body) {
    const date = (0, outils_1.texte)(body.date);
    return {
        titre: (0, outils_1.texte)(body.titre),
        description: (0, outils_1.texte)(body.description),
        date: date ? new Date(date) : undefined,
        lieu: (0, outils_1.texte)(body.lieu),
        capacite: (0, outils_1.texte)(body.capacite),
        categorie: (0, outils_1.texte)(body.categorie),
        statut: body.statut === 'publie' ? 'publie' : 'brouillon',
        ...(body.association !== undefined ? { association: (0, outils_1.texte)(body.association) } : {}),
    };
}
async function contexteFormulaire(req) {
    return { associations: await associations.listerPourGestion(req.utilisateur) };
}
async function lister(req, res) {
    const filtres = {
        q: (0, outils_1.texte)(req.query.q),
        statut: (0, outils_1.texte)(req.query.statut),
        association: (0, outils_1.texte)(req.query.association),
        quand: (0, outils_1.texte)(req.query.quand) ?? 'tous',
        page: req.query.page,
    };
    const [resultat, listeAssociations] = await Promise.all([
        evenements.listerPourGestion(req.utilisateur, filtres),
        (0, permissions_1.estAdmin)(req.utilisateur) ? associations.listerPourGestion(req.utilisateur) : Promise.resolve([]),
    ]);
    res.render('admin/evenements', { titre: 'Événements', ...resultat, filtres, associations: listeAssociations });
}
async function formulaireCreation(req, res) {
    res.render('admin/evenement-form', {
        titre: 'Nouvel événement',
        evenement: null,
        valeurs: { statut: 'brouillon', capacite: 50, association: String(req.utilisateur.association ?? '') },
        erreurs: {},
        ...(await contexteFormulaire(req)),
    });
}
async function creer(req, res) {
    await (0, outils_2.traiterFormulaire)(res, async () => {
        const evenement = await evenements.creer(req.utilisateur, donneesFormulaire(req.body));
        return { message: `Événement « ${evenement.titre} » créé.`, redirection: '/admin/evenements' };
    }, async (erreurs, status) => {
        res.status(status).render('admin/evenement-form', {
            titre: 'Nouvel événement',
            evenement: null,
            valeurs: req.body,
            erreurs,
            ...(await contexteFormulaire(req)),
        });
    });
}
async function formulaireModification(req, res) {
    const evenement = await evenements.chargerGerable(req.utilisateur, String(req.params.id));
    res.render('admin/evenement-form', {
        titre: `Modifier « ${evenement.titre} »`,
        evenement,
        valeurs: { ...evenement.toObject(), date: (0, outils_1.versInputDate)(evenement.date), association: String(evenement.association) },
        erreurs: {},
        ...(await contexteFormulaire(req)),
    });
}
async function modifier(req, res) {
    const id = String(req.params.id);
    const evenement = await evenements.chargerGerable(req.utilisateur, id);
    await (0, outils_2.traiterFormulaire)(res, async () => {
        const modifie = await evenements.modifier(req.utilisateur, id, donneesFormulaire(req.body));
        return { message: `Événement « ${modifie.titre} » mis à jour.`, redirection: '/admin/evenements' };
    }, async (erreurs, status) => {
        res.status(status).render('admin/evenement-form', {
            titre: `Modifier « ${evenement.titre} »`,
            evenement,
            valeurs: req.body,
            erreurs,
            ...(await contexteFormulaire(req)),
        });
    });
}
async function changerStatut(req, res) {
    const statut = (0, outils_1.texte)(req.body.statut);
    await (0, outils_2.traiterAction)(req, res, '/admin/evenements', async () => {
        const evenement = await evenements.changerStatut(req.utilisateur, String(req.params.id), statut);
        return `Événement « ${evenement.titre} » ${statut === 'publie' ? 'publié' : 'repassé en brouillon'}.`;
    });
}
async function supprimer(req, res) {
    await (0, outils_2.traiterAction)(req, res, '/admin/evenements', async () => {
        await evenements.supprimer(req.utilisateur, String(req.params.id));
        return 'Événement et inscriptions associées supprimés.';
    });
}
async function inscrits(req, res) {
    const { evenement, inscriptions: liste } = await inscriptions.listerInscrits(req.utilisateur, String(req.params.id));
    res.render('admin/inscrits', { titre: `Inscrits — ${evenement.titre}`, evenement, inscriptions: liste });
}
/** Actions d'un gestionnaire sur une inscription (annuler, supprimer). */
async function actionInscription(req, res) {
    const action = String(req.params.action);
    if (action !== 'annuler' && action !== 'supprimer')
        throw (0, erreurs_1.nonTrouve)('Action');
    const inscription = await inscriptions.chargerAutorisee(req.utilisateur, String(req.params.id));
    const retour = `/admin/evenements/${inscription.evenement}/inscrits`;
    await (0, outils_2.traiterAction)(req, res, retour, async () => {
        if (action === 'annuler') {
            await inscriptions.annuler(inscription);
            return 'Inscription annulée.';
        }
        await inscriptions.supprimer(inscription);
        return 'Inscription supprimée.';
    });
}
//# sourceMappingURL=evenementAdminController.js.map