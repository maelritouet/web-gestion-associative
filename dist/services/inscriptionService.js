"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.inscrire = inscrire;
exports.annuler = annuler;
exports.supprimer = supprimer;
exports.chargerAutorisee = chargerAutorisee;
exports.mesInscriptions = mesInscriptions;
exports.inscriptionDe = inscriptionDe;
exports.listerInscrits = listerInscrits;
exports.listerPourApi = listerPourApi;
exports.supprimerToutesDeUtilisateur = supprimerToutesDeUtilisateur;
const Evenement_1 = require("../models/Evenement");
const Inscription_1 = require("../models/Inscription");
const permissions_1 = require("./permissions");
const erreurs_1 = require("./erreurs");
const outils_1 = require("../utils/outils");
/**
 * Réserve une place de façon atomique.
 * Le filtre $expr compare deux champs DU MÊME document au moment de l'écriture :
 * MongoDB garantit qu'aucune autre requête ne peut s'intercaler entre le test et l'incrément.
 * Résultat : impossible de dépasser la capacité, même avec 100 clics simultanés.
 */
async function reserverPlace(evenementId) {
    const resultat = await Evenement_1.Evenement.updateOne({ _id: evenementId, statut: 'publie', $expr: { $lt: ['$nbInscrits', '$capacite'] } }, { $inc: { nbInscrits: 1 } });
    return resultat.modifiedCount === 1;
}
async function libererPlace(evenementId) {
    // Garde-fou nbInscrits > 0 : le compteur ne peut jamais devenir négatif.
    await Evenement_1.Evenement.updateOne({ _id: evenementId, nbInscrits: { $gt: 0 } }, { $inc: { nbInscrits: -1 } });
}
/**
 * Inscrit un utilisateur à un événement.
 * Règles : événement publié, à venir, association active, pas de double inscription,
 * capacité maximale respectée.
 */
async function inscrire(utilisateurId, evenementId) {
    if (!(0, outils_1.estIdValide)(evenementId))
        throw (0, erreurs_1.nonTrouve)('Événement');
    const evenement = await Evenement_1.Evenement.findById(evenementId).populate('association', 'statut');
    if (!evenement || evenement.statut !== 'publie')
        throw (0, erreurs_1.nonTrouve)('Événement');
    if (evenement.association?.statut !== 'active') {
        throw (0, erreurs_1.requeteInvalide)("L'association organisatrice n'est plus active : inscriptions fermées");
    }
    if (evenement.date.getTime() < Date.now())
        throw (0, erreurs_1.requeteInvalide)('Cet événement est déjà passé : inscriptions fermées');
    const dejaInscrit = () => (0, erreurs_1.conflit)('Vous êtes déjà inscrit(e) à cet événement');
    if (await Inscription_1.Inscription.exists({ utilisateur: utilisateurId, evenement: evenement._id, statut: 'confirmee' })) {
        throw dejaInscrit();
    }
    if (!(await reserverPlace(evenement._id)))
        throw (0, erreurs_1.conflit)('Cet événement est complet');
    try {
        return await Inscription_1.Inscription.create({ utilisateur: utilisateurId, evenement: evenement._id });
    }
    catch (err) {
        // La place a été réservée mais l'inscription a échoué : on la rend.
        await libererPlace(evenement._id);
        // Code 11000 = index unique : deux requêtes simultanées du même utilisateur.
        if (err.code === 11000)
            throw dejaInscrit();
        throw err;
    }
}
/** Annule une inscription confirmée (elle reste en base pour l'historique) et libère la place. */
async function annuler(inscription) {
    const annulee = await Inscription_1.Inscription.findOneAndUpdate({ _id: inscription._id, statut: 'confirmee' }, { statut: 'annulee' }, { returnDocument: 'after' });
    if (!annulee)
        throw (0, erreurs_1.conflit)('Cette inscription est déjà annulée');
    await libererPlace(annulee.evenement);
    return annulee;
}
/** Supprime définitivement une inscription (libère la place si elle était confirmée). */
async function supprimer(inscription) {
    const supprimee = await Inscription_1.Inscription.findOneAndDelete({ _id: inscription._id });
    if (supprimee?.statut === 'confirmee')
        await libererPlace(supprimee.evenement);
}
/** Charge une inscription et vérifie que l'acteur a le droit d'agir dessus. */
async function chargerAutorisee(acteur, inscriptionId) {
    if (!(0, outils_1.estIdValide)(inscriptionId))
        throw (0, erreurs_1.nonTrouve)('Inscription');
    const inscription = await Inscription_1.Inscription.findById(inscriptionId);
    if (!inscription)
        throw (0, erreurs_1.nonTrouve)('Inscription');
    const evenement = await Evenement_1.Evenement.findById(inscription.evenement).select('association');
    if (!(0, permissions_1.peutGererInscription)(acteur, inscription, evenement?.association))
        throw (0, erreurs_1.interdit)();
    return inscription;
}
/** Inscriptions de l'utilisateur, avec l'événement et son association. */
function mesInscriptions(utilisateurId) {
    return Inscription_1.Inscription.find({ utilisateur: utilisateurId })
        .populate({ path: 'evenement', populate: { path: 'association', select: 'nom' } })
        .sort({ dateInscription: -1 });
}
/** Inscription confirmée de l'utilisateur pour un événement (pour afficher le bon bouton). */
function inscriptionDe(utilisateurId, evenementId) {
    return Inscription_1.Inscription.findOne({ utilisateur: utilisateurId, evenement: evenementId, statut: 'confirmee' });
}
/** Liste des inscrits d'un événement (back-office / API), réservée aux gestionnaires. */
async function listerInscrits(acteur, evenementId) {
    if (!(0, outils_1.estIdValide)(evenementId))
        throw (0, erreurs_1.nonTrouve)('Événement');
    const evenement = await Evenement_1.Evenement.findById(evenementId).populate('association', 'nom');
    if (!evenement)
        throw (0, erreurs_1.nonTrouve)('Événement');
    if (!(0, permissions_1.peutGererAssociation)(acteur, evenement.association._id))
        throw (0, erreurs_1.interdit)();
    const inscriptions = await Inscription_1.Inscription.find({ evenement: evenement._id })
        .populate('utilisateur', 'prenom nom email')
        .sort({ statut: 1, dateInscription: 1 });
    return { evenement, inscriptions };
}
/** Liste pour l'API : un admin voit tout, un gestionnaire les inscrits de ses événements, les autres les leurs. */
async function listerPourApi(acteur, evenementId) {
    const requete = {};
    if (evenementId) {
        if (!(0, outils_1.estIdValide)(evenementId))
            throw (0, erreurs_1.requeteInvalide)('Identifiant d’événement invalide');
        requete.evenement = evenementId;
        const evenement = await Evenement_1.Evenement.findById(evenementId).select('association');
        if (!evenement || !(0, permissions_1.peutGererAssociation)(acteur, evenement.association))
            requete.utilisateur = acteur._id;
    }
    else if (!(0, permissions_1.estAdmin)(acteur)) {
        requete.utilisateur = acteur._id;
    }
    return Inscription_1.Inscription.find(requete)
        .populate('utilisateur', 'prenom nom email')
        .populate('evenement', 'titre date lieu')
        .sort({ dateInscription: -1 })
        .limit(500);
}
/** Supprime toutes les inscriptions d'un utilisateur en libérant les places occupées. */
async function supprimerToutesDeUtilisateur(utilisateurId) {
    const confirmees = await Inscription_1.Inscription.find({ utilisateur: utilisateurId, statut: 'confirmee' }).select('evenement');
    for (const inscription of confirmees)
        await libererPlace(inscription.evenement);
    await Inscription_1.Inscription.deleteMany({ utilisateur: utilisateurId });
}
//# sourceMappingURL=inscriptionService.js.map