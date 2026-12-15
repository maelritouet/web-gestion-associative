"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.listerActives = listerActives;
exports.trouverPublique = trouverPublique;
exports.lire = lire;
exports.listerPourGestion = listerPourGestion;
exports.chargerModifiable = chargerModifiable;
exports.creer = creer;
exports.modifier = modifier;
exports.changerStatut = changerStatut;
exports.supprimer = supprimer;
const Association_1 = require("../models/Association");
const Evenement_1 = require("../models/Evenement");
const Utilisateur_1 = require("../models/Utilisateur");
const permissions_1 = require("./permissions");
const erreurs_1 = require("./erreurs");
const outils_1 = require("../utils/outils");
const CHAMPS = ['nom', 'description', 'contact', 'logo', 'statut'];
function listerActives(q) {
    const filtre = { statut: 'active' };
    if (q)
        filtre.nom = new RegExp((0, outils_1.echapperRegex)(q.slice(0, 100)), 'i');
    return Association_1.Association.find(filtre).sort({ nom: 1 });
}
/** Fiche publique : association active + ses événements publiés à venir. */
async function trouverPublique(id) {
    if (!(0, outils_1.estIdValide)(id))
        throw (0, erreurs_1.nonTrouve)('Association');
    const association = await Association_1.Association.findOne({ _id: id, statut: 'active' });
    if (!association)
        throw (0, erreurs_1.nonTrouve)('Association');
    const evenements = await Evenement_1.Evenement.find({ association: association._id, statut: 'publie', date: { $gte: new Date() } }).sort({
        date: 1,
    });
    return { association, evenements };
}
/** Lecture via l'API : une association inactive n'est visible que de ses gestionnaires. */
async function lire(acteur, id) {
    if (!(0, outils_1.estIdValide)(id))
        throw (0, erreurs_1.nonTrouve)('Association');
    const association = await Association_1.Association.findById(id);
    if (!association || (association.statut !== 'active' && !(0, permissions_1.peutGererAssociation)(acteur, association._id))) {
        throw (0, erreurs_1.nonTrouve)('Association');
    }
    return association;
}
/** Back-office : l'admin voit tout, un responsable uniquement son association. */
function listerPourGestion(acteur) {
    const filtre = (0, permissions_1.estAdmin)(acteur) ? {} : { _id: acteur.association };
    return Association_1.Association.find(filtre).sort({ nom: 1 });
}
async function chargerModifiable(acteur, id) {
    if (!(0, outils_1.estIdValide)(id))
        throw (0, erreurs_1.nonTrouve)('Association');
    const association = await Association_1.Association.findById(id);
    if (!association)
        throw (0, erreurs_1.nonTrouve)('Association');
    if (!(0, permissions_1.peutGererAssociation)(acteur, association._id))
        throw (0, erreurs_1.interdit)();
    return association;
}
async function creer(acteur, donnees) {
    if (!(0, permissions_1.estAdmin)(acteur))
        throw (0, erreurs_1.interdit)('Seul un administrateur peut créer une association');
    return Association_1.Association.create((0, outils_1.choisir)(donnees, CHAMPS));
}
async function modifier(acteur, id, donnees) {
    const association = await chargerModifiable(acteur, id);
    const champs = (0, outils_1.choisir)(donnees, CHAMPS);
    if (champs.statut !== undefined && champs.statut !== association.statut && !(0, permissions_1.estAdmin)(acteur)) {
        throw (0, erreurs_1.interdit)('Seul un administrateur peut activer ou désactiver une association');
    }
    association.set(champs);
    return association.save();
}
async function changerStatut(acteur, id, statut) {
    if (!(0, permissions_1.estAdmin)(acteur))
        throw (0, erreurs_1.interdit)('Seul un administrateur peut activer ou désactiver une association');
    if (!Association_1.STATUTS_ASSOCIATION.includes(statut))
        throw (0, erreurs_1.requeteInvalide)('Statut inconnu');
    const association = await chargerModifiable(acteur, id);
    association.statut = statut;
    return association.save();
}
/**
 * Suppression définitive : refusée si l'association a encore des événements ou des responsables,
 * pour ne jamais laisser de références orphelines. On privilégie la désactivation.
 */
async function supprimer(acteur, id) {
    if (!(0, permissions_1.estAdmin)(acteur))
        throw (0, erreurs_1.interdit)('Seul un administrateur peut supprimer une association');
    const association = await chargerModifiable(acteur, id);
    if (await Evenement_1.Evenement.exists({ association: association._id })) {
        throw (0, erreurs_1.conflit)("Impossible de supprimer une association qui a des événements : désactivez-la plutôt");
    }
    if (await Utilisateur_1.Utilisateur.exists({ association: association._id })) {
        throw (0, erreurs_1.conflit)('Impossible de supprimer une association qui a encore des responsables rattachés');
    }
    await association.deleteOne();
}
//# sourceMappingURL=associationService.js.map