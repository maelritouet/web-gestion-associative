"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.PAR_PAGE = void 0;
exports.rechercherPublics = rechercherPublics;
exports.prochains = prochains;
exports.trouver = trouver;
exports.listerPourGestion = listerPourGestion;
exports.chargerGerable = chargerGerable;
exports.creer = creer;
exports.modifier = modifier;
exports.changerStatut = changerStatut;
exports.supprimer = supprimer;
const mongoose_1 = require("mongoose");
const Evenement_1 = require("../models/Evenement");
const Association_1 = require("../models/Association");
const Inscription_1 = require("../models/Inscription");
const permissions_1 = require("./permissions");
const erreurs_1 = require("./erreurs");
const outils_1 = require("../utils/outils");
exports.PAR_PAGE = 9;
const CHAMPS_MODIFIABLES = ['titre', 'description', 'date', 'lieu', 'capacite', 'categorie', 'association', 'statut'];
/** Construit le filtre Mongo commun à la liste publique et à la liste de gestion. */
function construireFiltre(filtres) {
    const filtre = {};
    if (filtres.q) {
        const motif = new RegExp((0, outils_1.echapperRegex)(filtres.q.slice(0, 100)), 'i');
        filtre.$or = [{ titre: motif }, { description: motif }, { lieu: motif }];
    }
    if (filtres.categorie && Evenement_1.CATEGORIES.includes(filtres.categorie)) {
        filtre.categorie = filtres.categorie;
    }
    if (filtres.association && (0, outils_1.estIdValide)(filtres.association)) {
        filtre.association = new mongoose_1.Types.ObjectId(filtres.association);
    }
    if (filtres.quand === 'passes')
        filtre.date = { $lt: new Date() };
    else if (filtres.quand !== 'tous')
        filtre.date = { $gte: new Date() };
    return filtre;
}
async function paginer(filtre, tri, pageDemandee) {
    const total = await Evenement_1.Evenement.countDocuments(filtre);
    const pages = Math.max(1, Math.ceil(total / exports.PAR_PAGE));
    const page = Math.min((0, outils_1.entierPositif)(pageDemandee, 1), pages);
    const evenements = await Evenement_1.Evenement.find(filtre)
        .populate('association', 'nom logo')
        .sort(tri)
        .skip((page - 1) * exports.PAR_PAGE)
        .limit(exports.PAR_PAGE);
    return { evenements, total, page, pages };
}
/** Recherche publique : uniquement les événements publiés d'associations actives. */
async function rechercherPublics(filtres) {
    const associationsActives = await Association_1.Association.find({ statut: 'active' }).distinct('_id');
    const filtre = construireFiltre(filtres);
    filtre.statut = 'publie';
    const demandee = filtre.association;
    filtre.association = demandee
        ? associationsActives.some((id) => id.equals(demandee)) ? demandee : null
        : { $in: associationsActives };
    return paginer(filtre, { date: filtres.quand === 'passes' ? -1 : 1 }, filtres.page);
}
/** Prochains événements publiés (page d'accueil). */
async function prochains(limite = 6) {
    const associationsActives = await Association_1.Association.find({ statut: 'active' }).distinct('_id');
    return Evenement_1.Evenement.find({ statut: 'publie', date: { $gte: new Date() }, association: { $in: associationsActives } })
        .populate('association', 'nom logo')
        .sort({ date: 1 })
        .limit(limite);
}
/**
 * Lecture d'un événement : visible de tous s'il est publié par une association active,
 * sinon seulement de ses gestionnaires (404 pour les autres, pour ne pas révéler qu'il existe).
 */
async function trouver(acteur, id) {
    if (!(0, outils_1.estIdValide)(id))
        throw (0, erreurs_1.nonTrouve)('Événement');
    const evenement = await Evenement_1.Evenement.findById(id).populate('association', 'nom logo statut contact');
    const association = evenement?.association;
    if (!evenement || !association)
        throw (0, erreurs_1.nonTrouve)('Événement');
    const estPublic = evenement.statut === 'publie' && association.statut === 'active';
    if (!estPublic && !(0, permissions_1.peutGererAssociation)(acteur, association._id))
        throw (0, erreurs_1.nonTrouve)('Événement');
    return evenement;
}
/** Liste pour le back-office : un responsable ne voit que les événements de son association. */
async function listerPourGestion(acteur, filtres) {
    const filtre = construireFiltre({ ...filtres, quand: filtres.quand ?? 'tous' });
    if (filtres.statut && Evenement_1.STATUTS_EVENEMENT.includes(filtres.statut)) {
        filtre.statut = filtres.statut;
    }
    if (!(0, permissions_1.estAdmin)(acteur))
        filtre.association = acteur.association;
    return paginer(filtre, { date: -1 }, filtres.page);
}
/** Charge un événement et vérifie que l'acteur peut le gérer. */
async function chargerGerable(acteur, id) {
    if (!(0, outils_1.estIdValide)(id))
        throw (0, erreurs_1.nonTrouve)('Événement');
    const evenement = await Evenement_1.Evenement.findById(id);
    if (!evenement)
        throw (0, erreurs_1.nonTrouve)('Événement');
    if (!(0, permissions_1.peutGererAssociation)(acteur, evenement.association))
        throw (0, erreurs_1.interdit)();
    return evenement;
}
/**
 * Vérifie l'association cible si elle est fournie. Si elle est absente ou mal formée,
 * on laisse la validation Mongoose la signaler AVEC les autres erreurs du formulaire.
 */
async function verifierAssociationCible(acteur, associationId) {
    if (!(0, outils_1.estIdValide)(associationId))
        return;
    if (!(await Association_1.Association.exists({ _id: associationId }))) {
        throw (0, erreurs_1.requeteInvalide)('Association introuvable', { association: 'Association introuvable' });
    }
    if (!(0, permissions_1.peutGererAssociation)(acteur, associationId)) {
        throw (0, erreurs_1.interdit)('Vous ne pouvez gérer que les événements de votre association');
    }
}
async function creer(acteur, donnees) {
    if (!(0, permissions_1.accedeAuBackOffice)(acteur))
        throw (0, erreurs_1.interdit)();
    const champs = (0, outils_1.choisir)(donnees, CHAMPS_MODIFIABLES);
    // Un responsable crée toujours pour SON association, quoi qu'envoie le formulaire.
    if (!(0, permissions_1.estAdmin)(acteur)) {
        if (champs.association !== undefined && String(champs.association) !== String(acteur.association)) {
            throw (0, erreurs_1.interdit)('Vous ne pouvez gérer que les événements de votre association');
        }
        champs.association = String(acteur.association);
    }
    if (champs.association === '')
        delete champs.association;
    await verifierAssociationCible(acteur, champs.association);
    return Evenement_1.Evenement.create(champs);
}
async function modifier(acteur, id, donnees) {
    const evenement = await chargerGerable(acteur, id);
    const champs = (0, outils_1.choisir)(donnees, CHAMPS_MODIFIABLES);
    if (champs.association !== undefined && String(champs.association) !== String(evenement.association)) {
        if (!(0, permissions_1.estAdmin)(acteur))
            throw (0, erreurs_1.interdit)("Seul un administrateur peut changer l'association organisatrice");
        await verifierAssociationCible(acteur, champs.association);
    }
    evenement.set(champs);
    return evenement.save();
}
async function changerStatut(acteur, id, statut) {
    if (!Evenement_1.STATUTS_EVENEMENT.includes(statut))
        throw (0, erreurs_1.requeteInvalide)('Statut inconnu');
    const evenement = await chargerGerable(acteur, id);
    evenement.statut = statut;
    return evenement.save();
}
/** Supprime l'événement ET ses inscriptions (suppression en cascade). */
async function supprimer(acteur, id) {
    const evenement = await chargerGerable(acteur, id);
    await Inscription_1.Inscription.deleteMany({ evenement: evenement._id });
    await evenement.deleteOne();
}
//# sourceMappingURL=evenementService.js.map