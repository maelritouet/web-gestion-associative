import { Types } from 'mongoose';
import { Evenement } from '../models/Evenement';
import { Inscription, InscriptionDoc } from '../models/Inscription';
import { Acteur, peutGererAssociation, peutGererInscription, estAdmin } from './permissions';
import { conflit, interdit, nonTrouve, requeteInvalide } from './erreurs';
import { estIdValide } from '../utils/outils';

type Id = Types.ObjectId | string;

/**
 * Réserve une place de façon atomique.
 * Le filtre $expr compare deux champs DU MÊME document au moment de l'écriture :
 * MongoDB garantit qu'aucune autre requête ne peut s'intercaler entre le test et l'incrément.
 * Résultat : impossible de dépasser la capacité, même avec 100 clics simultanés.
 */
async function reserverPlace(evenementId: Id): Promise<boolean> {
  const resultat = await Evenement.updateOne(
    { _id: evenementId, statut: 'publie', $expr: { $lt: ['$nbInscrits', '$capacite'] } },
    { $inc: { nbInscrits: 1 } }
  );
  return resultat.modifiedCount === 1;
}

async function libererPlace(evenementId: Id): Promise<void> {
  // Garde-fou nbInscrits > 0 : le compteur ne peut jamais devenir négatif.
  await Evenement.updateOne({ _id: evenementId, nbInscrits: { $gt: 0 } }, { $inc: { nbInscrits: -1 } });
}

/**
 * Inscrit un utilisateur à un événement.
 * Règles : événement publié, à venir, association active, pas de double inscription,
 * capacité maximale respectée.
 */
export async function inscrire(utilisateurId: Id, evenementId: string): Promise<InscriptionDoc> {
  if (!estIdValide(evenementId)) throw nonTrouve('Événement');
  const evenement = await Evenement.findById(evenementId).populate('association', 'statut');
  if (!evenement || evenement.statut !== 'publie') throw nonTrouve('Événement');
  if ((evenement.association as unknown as { statut?: string } | null)?.statut !== 'active') {
    throw requeteInvalide("L'association organisatrice n'est plus active : inscriptions fermées");
  }
  if (evenement.date.getTime() < Date.now()) throw requeteInvalide('Cet événement est déjà passé : inscriptions fermées');

  const dejaInscrit = () => conflit('Vous êtes déjà inscrit(e) à cet événement');
  if (await Inscription.exists({ utilisateur: utilisateurId, evenement: evenement._id, statut: 'confirmee' })) {
    throw dejaInscrit();
  }
  if (!(await reserverPlace(evenement._id))) throw conflit('Cet événement est complet');

  try {
    return await Inscription.create({ utilisateur: utilisateurId, evenement: evenement._id });
  } catch (err) {
    // La place a été réservée mais l'inscription a échoué : on la rend.
    await libererPlace(evenement._id);
    // Code 11000 = index unique : deux requêtes simultanées du même utilisateur.
    if ((err as { code?: number }).code === 11000) throw dejaInscrit();
    throw err;
  }
}

/** Annule une inscription confirmée (elle reste en base pour l'historique) et libère la place. */
export async function annuler(inscription: InscriptionDoc): Promise<InscriptionDoc> {
  const annulee = await Inscription.findOneAndUpdate(
    { _id: inscription._id, statut: 'confirmee' },
    { statut: 'annulee' },
    { returnDocument: 'after' }
  );
  if (!annulee) throw conflit('Cette inscription est déjà annulée');
  await libererPlace(annulee.evenement);
  return annulee;
}

/** Supprime définitivement une inscription (libère la place si elle était confirmée). */
export async function supprimer(inscription: InscriptionDoc): Promise<void> {
  const supprimee = await Inscription.findOneAndDelete({ _id: inscription._id });
  if (supprimee?.statut === 'confirmee') await libererPlace(supprimee.evenement);
}

/** Charge une inscription et vérifie que l'acteur a le droit d'agir dessus. */
export async function chargerAutorisee(acteur: Acteur, inscriptionId: string): Promise<InscriptionDoc> {
  if (!estIdValide(inscriptionId)) throw nonTrouve('Inscription');
  const inscription = await Inscription.findById(inscriptionId);
  if (!inscription) throw nonTrouve('Inscription');
  const evenement = await Evenement.findById(inscription.evenement).select('association');
  if (!peutGererInscription(acteur, inscription, evenement?.association)) throw interdit();
  return inscription;
}

/** Inscriptions de l'utilisateur, avec l'événement et son association. */
export function mesInscriptions(utilisateurId: Id) {
  return Inscription.find({ utilisateur: utilisateurId })
    .populate({ path: 'evenement', populate: { path: 'association', select: 'nom' } })
    .sort({ dateInscription: -1 });
}

/** Inscription confirmée de l'utilisateur pour un événement (pour afficher le bon bouton). */
export function inscriptionDe(utilisateurId: Id, evenementId: Id) {
  return Inscription.findOne({ utilisateur: utilisateurId, evenement: evenementId, statut: 'confirmee' });
}

/** Liste des inscrits d'un événement (back-office / API), réservée aux gestionnaires. */
export async function listerInscrits(acteur: Acteur, evenementId: string) {
  if (!estIdValide(evenementId)) throw nonTrouve('Événement');
  const evenement = await Evenement.findById(evenementId).populate('association', 'nom');
  if (!evenement) throw nonTrouve('Événement');
  if (!peutGererAssociation(acteur, evenement.association._id)) throw interdit();

  const inscriptions = await Inscription.find({ evenement: evenement._id })
    .populate('utilisateur', 'prenom nom email')
    .sort({ statut: 1, dateInscription: 1 });
  return { evenement, inscriptions };
}

/** Liste pour l'API : un admin voit tout, un gestionnaire les inscrits de ses événements, les autres les leurs. */
export async function listerPourApi(acteur: Acteur, evenementId?: string) {
  const requete: Record<string, unknown> = {};
  if (evenementId) {
    if (!estIdValide(evenementId)) throw requeteInvalide('Identifiant d’événement invalide');
    requete.evenement = evenementId;
    const evenement = await Evenement.findById(evenementId).select('association');
    if (!evenement || !peutGererAssociation(acteur, evenement.association)) requete.utilisateur = acteur._id;
  } else if (!estAdmin(acteur)) {
    requete.utilisateur = acteur._id;
  }

  return Inscription.find(requete)
    .populate('utilisateur', 'prenom nom email')
    .populate('evenement', 'titre date lieu')
    .sort({ dateInscription: -1 })
    .limit(500);
}

/** Supprime toutes les inscriptions d'un utilisateur en libérant les places occupées. */
export async function supprimerToutesDeUtilisateur(utilisateurId: Id): Promise<void> {
  const confirmees = await Inscription.find({ utilisateur: utilisateurId, statut: 'confirmee' }).select('evenement');
  for (const inscription of confirmees) await libererPlace(inscription.evenement);
  await Inscription.deleteMany({ utilisateur: utilisateurId });
}
