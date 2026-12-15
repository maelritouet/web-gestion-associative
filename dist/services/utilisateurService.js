"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.inscrire = inscrire;
exports.authentifier = authentifier;
exports.lister = lister;
exports.chargerAccessible = chargerAccessible;
exports.creer = creer;
exports.modifier = modifier;
exports.supprimer = supprimer;
const Utilisateur_1 = require("../models/Utilisateur");
const Association_1 = require("../models/Association");
const permissions_1 = require("./permissions");
const erreurs_1 = require("./erreurs");
const outils_1 = require("../utils/outils");
const inscriptionService_1 = require("./inscriptionService");
const CHAMPS_PROFIL = ['prenom', 'nom', 'email', 'motDePasse'];
const CHAMPS_ADMIN = [...CHAMPS_PROFIL, 'role', 'association'];
/** Inscription publique : le rôle est TOUJOURS "etudiant", quoi qu'envoie le client. */
async function inscrire(donnees) {
    return Utilisateur_1.Utilisateur.create({ ...(0, outils_1.choisir)(donnees, CHAMPS_PROFIL), role: 'etudiant', association: null });
}
/** Vérifie les identifiants. Message volontairement identique dans tous les cas d'échec. */
async function authentifier(email, motDePasse) {
    // String(...) : un objet injecté ({ "$gt": "" }) devient une simple chaîne, jamais un opérateur Mongo.
    const utilisateur = await Utilisateur_1.Utilisateur.findOne({ email: String(email ?? '').toLowerCase().trim() }).select('+motDePasse');
    if (!utilisateur || !(await utilisateur.verifierMotDePasse(String(motDePasse ?? '')))) {
        throw new erreurs_1.ErreurHttp(401, 'Email ou mot de passe incorrect');
    }
    return utilisateur;
}
async function lister(acteur, filtres = {}) {
    if (!(0, permissions_1.estAdmin)(acteur))
        throw (0, erreurs_1.interdit)();
    const filtre = {};
    if (filtres.role && Utilisateur_1.ROLES.includes(filtres.role))
        filtre.role = filtres.role;
    if (filtres.q) {
        const motif = new RegExp((0, outils_1.echapperRegex)(filtres.q.slice(0, 100)), 'i');
        filtre.$or = [{ prenom: motif }, { nom: motif }, { email: motif }];
    }
    return Utilisateur_1.Utilisateur.find(filtre).populate('association', 'nom').sort({ nom: 1, prenom: 1 }).limit(500);
}
async function chargerAccessible(acteur, id) {
    if (!(0, outils_1.estIdValide)(id))
        throw (0, erreurs_1.nonTrouve)('Utilisateur');
    if (!(0, permissions_1.peutAccederAuCompte)(acteur, id))
        throw (0, erreurs_1.interdit)();
    const utilisateur = await Utilisateur_1.Utilisateur.findById(id).populate('association', 'nom');
    if (!utilisateur)
        throw (0, erreurs_1.nonTrouve)('Utilisateur');
    return utilisateur;
}
async function verifierAssociation(champs) {
    // Un champ "association" vide (formulaire) signifie "aucune".
    if (champs.association === '' || champs.association === undefined) {
        if (champs.association === '')
            champs.association = null;
        return;
    }
    if (champs.association === null)
        return;
    if (!(0, outils_1.estIdValide)(champs.association) || !(await Association_1.Association.exists({ _id: champs.association }))) {
        throw (0, erreurs_1.requeteInvalide)('Association invalide', { association: 'Association introuvable' });
    }
}
/** Empêche de retirer le dernier compte administrateur (sinon plus personne ne peut gérer le site). */
async function verifierDernierAdmin(utilisateur) {
    if (utilisateur.role !== 'admin')
        return;
    const autresAdmins = await Utilisateur_1.Utilisateur.countDocuments({ role: 'admin', _id: { $ne: utilisateur._id } });
    if (autresAdmins === 0)
        throw (0, erreurs_1.conflit)('Impossible : il doit rester au moins un administrateur');
}
async function creer(acteur, donnees) {
    if (!(0, permissions_1.estAdmin)(acteur))
        throw (0, erreurs_1.interdit)();
    const champs = (0, outils_1.choisir)(donnees, CHAMPS_ADMIN);
    await verifierAssociation(champs);
    if (champs.role !== 'responsable')
        champs.association = null;
    return Utilisateur_1.Utilisateur.create(champs);
}
async function modifier(acteur, id, donnees) {
    const utilisateur = await chargerAccessible(acteur, id);
    const admin = (0, permissions_1.estAdmin)(acteur);
    const champs = (0, outils_1.choisir)(donnees, admin ? CHAMPS_ADMIN : CHAMPS_PROFIL);
    // Mot de passe vide dans un formulaire d'édition = "ne pas changer".
    if (champs.motDePasse === '' || champs.motDePasse === undefined)
        delete champs.motDePasse;
    if (admin) {
        await verifierAssociation(champs);
        const nouveauRole = champs.role ?? utilisateur.role;
        if (nouveauRole !== 'admin')
            await verifierDernierAdmin(utilisateur);
        if (nouveauRole !== 'responsable')
            champs.association = null;
    }
    utilisateur.set(champs);
    await utilisateur.save();
    return utilisateur;
}
/** Supprime un compte et ses inscriptions (en libérant les places). */
async function supprimer(acteur, id) {
    if (!(0, permissions_1.estAdmin)(acteur))
        throw (0, erreurs_1.interdit)();
    const utilisateur = await chargerAccessible(acteur, id);
    await verifierDernierAdmin(utilisateur);
    await (0, inscriptionService_1.supprimerToutesDeUtilisateur)(utilisateur._id);
    await utilisateur.deleteOne();
}
//# sourceMappingURL=utilisateurService.js.map