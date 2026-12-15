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
const associations = __importStar(require("../../services/associationService"));
const outils_1 = require("../../utils/outils");
const outils_2 = require("../outils");
/** Convertit les champs à plat du formulaire HTML en objet attendu par le modèle. */
function donneesFormulaire(body) {
    return {
        nom: (0, outils_1.texte)(body.nom),
        description: (0, outils_1.texte)(body.description),
        contact: {
            email: (0, outils_1.texte)(body.contactEmail),
            telephone: (0, outils_1.texte)(body.contactTelephone) ?? '',
            siteWeb: (0, outils_1.texte)(body.contactSiteWeb) ?? '',
        },
        logo: (0, outils_1.texte)(body.logo) || null, // champ vide = pas de logo
        ...(body.statut !== undefined ? { statut: (0, outils_1.texte)(body.statut) } : {}),
    };
}
function valeursDepuis(association) {
    return {
        nom: association.nom,
        description: association.description,
        contactEmail: association.contact?.email,
        contactTelephone: association.contact?.telephone,
        contactSiteWeb: association.contact?.siteWeb,
        logo: association.logo,
        statut: association.statut,
    };
}
async function lister(req, res) {
    res.render('admin/associations', {
        titre: 'Associations',
        associations: await associations.listerPourGestion(req.utilisateur),
    });
}
function formulaireCreation(_req, res) {
    res.render('admin/association-form', { titre: 'Nouvelle association', association: null, valeurs: { statut: 'active' }, erreurs: {} });
}
async function creer(req, res) {
    await (0, outils_2.traiterFormulaire)(res, async () => {
        const association = await associations.creer(req.utilisateur, donneesFormulaire(req.body));
        return { message: `Association « ${association.nom} » créée.`, redirection: '/admin/associations' };
    }, (erreurs, status) => {
        res.status(status).render('admin/association-form', { titre: 'Nouvelle association', association: null, valeurs: req.body, erreurs });
    });
}
async function formulaireModification(req, res) {
    const association = await associations.chargerModifiable(req.utilisateur, String(req.params.id));
    res.render('admin/association-form', {
        titre: `Modifier ${association.nom}`,
        association,
        valeurs: valeursDepuis(association),
        erreurs: {},
    });
}
async function modifier(req, res) {
    const id = String(req.params.id);
    const association = await associations.chargerModifiable(req.utilisateur, id);
    await (0, outils_2.traiterFormulaire)(res, async () => {
        const modifiee = await associations.modifier(req.utilisateur, id, donneesFormulaire(req.body));
        return { message: `Association « ${modifiee.nom} » mise à jour.`, redirection: '/admin/associations' };
    }, (erreurs, status) => {
        res.status(status).render('admin/association-form', { titre: `Modifier ${association.nom}`, association, valeurs: req.body, erreurs });
    });
}
async function changerStatut(req, res) {
    const statut = (0, outils_1.texte)(req.body.statut);
    await (0, outils_2.traiterAction)(req, res, '/admin/associations', async () => {
        const association = await associations.changerStatut(req.utilisateur, String(req.params.id), statut);
        return `Association « ${association.nom} » ${statut === 'active' ? 'activée' : 'désactivée'}.`;
    });
}
async function supprimer(req, res) {
    await (0, outils_2.traiterAction)(req, res, '/admin/associations', async () => {
        await associations.supprimer(req.utilisateur, String(req.params.id));
        return 'Association supprimée.';
    });
}
//# sourceMappingURL=associationAdminController.js.map