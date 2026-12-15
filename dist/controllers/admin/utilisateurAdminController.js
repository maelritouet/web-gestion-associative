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
exports.supprimer = supprimer;
const utilisateurs = __importStar(require("../../services/utilisateurService"));
const Association_1 = require("../../models/Association");
const Utilisateur_1 = require("../../models/Utilisateur");
const outils_1 = require("../../utils/outils");
const outils_2 = require("../outils");
const champsFormulaire = (body) => (0, outils_1.choisir)(body ?? {}, ['prenom', 'nom', 'email', 'motDePasse', 'role', 'association']);
async function contexteFormulaire() {
    return { roles: Utilisateur_1.ROLES, associations: await Association_1.Association.find().select('nom').sort({ nom: 1 }) };
}
async function lister(req, res) {
    const filtres = { q: (0, outils_1.texte)(req.query.q), role: (0, outils_1.texte)(req.query.role) };
    res.render('admin/utilisateurs', {
        titre: 'Utilisateurs',
        utilisateurs: await utilisateurs.lister(req.utilisateur, filtres),
        filtres,
        roles: Utilisateur_1.ROLES,
    });
}
async function formulaireCreation(_req, res) {
    res.render('admin/utilisateur-form', {
        titre: 'Nouvel utilisateur',
        cible: null,
        valeurs: { role: 'etudiant' },
        erreurs: {},
        ...(await contexteFormulaire()),
    });
}
async function creer(req, res) {
    await (0, outils_2.traiterFormulaire)(res, async () => {
        const u = await utilisateurs.creer(req.utilisateur, champsFormulaire(req.body));
        return { message: `Compte de ${u.prenom} ${u.nom} créé.`, redirection: '/admin/utilisateurs' };
    }, async (erreurs, status) => {
        res.status(status).render('admin/utilisateur-form', {
            titre: 'Nouvel utilisateur',
            cible: null,
            valeurs: { ...req.body, motDePasse: '' },
            erreurs,
            ...(await contexteFormulaire()),
        });
    });
}
async function formulaireModification(req, res) {
    const cible = await utilisateurs.chargerAccessible(req.utilisateur, String(req.params.id));
    res.render('admin/utilisateur-form', {
        titre: `Modifier ${cible.prenom} ${cible.nom}`,
        cible,
        valeurs: {
            prenom: cible.prenom,
            nom: cible.nom,
            email: cible.email,
            role: cible.role,
            association: cible.association?._id?.toString() ?? '',
        },
        erreurs: {},
        ...(await contexteFormulaire()),
    });
}
async function modifier(req, res) {
    const id = String(req.params.id);
    const cible = await utilisateurs.chargerAccessible(req.utilisateur, id);
    await (0, outils_2.traiterFormulaire)(res, async () => {
        const u = await utilisateurs.modifier(req.utilisateur, id, champsFormulaire(req.body));
        return { message: `Compte de ${u.prenom} ${u.nom} mis à jour.`, redirection: '/admin/utilisateurs' };
    }, async (erreurs, status) => {
        res.status(status).render('admin/utilisateur-form', {
            titre: `Modifier ${cible.prenom} ${cible.nom}`,
            cible,
            valeurs: { ...req.body, motDePasse: '' },
            erreurs,
            ...(await contexteFormulaire()),
        });
    });
}
async function supprimer(req, res) {
    await (0, outils_2.traiterAction)(req, res, '/admin/utilisateurs', async () => {
        await utilisateurs.supprimer(req.utilisateur, String(req.params.id));
        return 'Compte supprimé (ainsi que ses inscriptions).';
    });
}
//# sourceMappingURL=utilisateurAdminController.js.map