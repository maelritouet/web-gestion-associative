import { Types } from 'mongoose';
import { Evenement, EvenementDoc, CATEGORIES, STATUTS_EVENEMENT, StatutEvenement } from '../models/Evenement';
import { Association } from '../models/Association';
import { Inscription } from '../models/Inscription';
import { Acteur, accedeAuBackOffice, estAdmin, peutGererAssociation } from './permissions';
import { interdit, nonTrouve, requeteInvalide } from './erreurs';
import { choisir, echapperRegex, estIdValide, entierPositif } from '../utils/outils';

export const PAR_PAGE = 9;

export interface FiltresEvenements {
  q?: string;
  categorie?: string;
  association?: string;
  /** a-venir (défaut) | passes | tous */
  quand?: string;
  statut?: string;
  page?: unknown;
}

const CHAMPS_MODIFIABLES = ['titre', 'description', 'date', 'lieu', 'capacite', 'categorie', 'association', 'statut'] as const;

/** Construit le filtre Mongo commun à la liste publique et à la liste de gestion. */
function construireFiltre(filtres: FiltresEvenements): Record<string, unknown> {
  const filtre: Record<string, unknown> = {};

  if (filtres.q) {
    const motif = new RegExp(echapperRegex(filtres.q.slice(0, 100)), 'i');
    filtre.$or = [{ titre: motif }, { description: motif }, { lieu: motif }];
  }
  if (filtres.categorie && (CATEGORIES as readonly string[]).includes(filtres.categorie)) {
    filtre.categorie = filtres.categorie;
  }
  if (filtres.association && estIdValide(filtres.association)) {
    filtre.association = new Types.ObjectId(filtres.association);
  }
  if (filtres.quand === 'passes') filtre.date = { $lt: new Date() };
  else if (filtres.quand !== 'tous') filtre.date = { $gte: new Date() };

  return filtre;
}

async function paginer(filtre: Record<string, unknown>, tri: Record<string, 1 | -1>, pageDemandee: unknown) {
  const total = await Evenement.countDocuments(filtre);
  const pages = Math.max(1, Math.ceil(total / PAR_PAGE));
  const page = Math.min(entierPositif(pageDemandee, 1), pages);
  const evenements = await Evenement.find(filtre)
    .populate('association', 'nom logo')
    .sort(tri)
    .skip((page - 1) * PAR_PAGE)
    .limit(PAR_PAGE);
  return { evenements, total, page, pages };
}

/** Recherche publique : uniquement les événements publiés d'associations actives. */
export async function rechercherPublics(filtres: FiltresEvenements) {
  const associationsActives = await Association.find({ statut: 'active' }).distinct('_id');
  const filtre = construireFiltre(filtres);
  filtre.statut = 'publie';

  const demandee = filtre.association as Types.ObjectId | undefined;
  filtre.association = demandee
    ? associationsActives.some((id) => id.equals(demandee)) ? demandee : null
    : { $in: associationsActives };

  return paginer(filtre, { date: filtres.quand === 'passes' ? -1 : 1 }, filtres.page);
}

/** Prochains événements publiés (page d'accueil). */
export async function prochains(limite = 6) {
  const associationsActives = await Association.find({ statut: 'active' }).distinct('_id');
  return Evenement.find({ statut: 'publie', date: { $gte: new Date() }, association: { $in: associationsActives } })
    .populate('association', 'nom logo')
    .sort({ date: 1 })
    .limit(limite);
}

/**
 * Lecture d'un événement : visible de tous s'il est publié par une association active,
 * sinon seulement de ses gestionnaires (404 pour les autres, pour ne pas révéler qu'il existe).
 */
export async function trouver(acteur: Acteur | null | undefined, id: string): Promise<EvenementDoc> {
  if (!estIdValide(id)) throw nonTrouve('Événement');
  const evenement = await Evenement.findById(id).populate('association', 'nom logo statut contact');
  const association = evenement?.association as unknown as { _id: Types.ObjectId; statut: string } | null;
  if (!evenement || !association) throw nonTrouve('Événement');
  const estPublic = evenement.statut === 'publie' && association.statut === 'active';
  if (!estPublic && !peutGererAssociation(acteur, association._id)) throw nonTrouve('Événement');
  return evenement;
}

/** Liste pour le back-office : un responsable ne voit que les événements de son association. */
export async function listerPourGestion(acteur: Acteur, filtres: FiltresEvenements) {
  const filtre = construireFiltre({ ...filtres, quand: filtres.quand ?? 'tous' });
  if (filtres.statut && (STATUTS_EVENEMENT as readonly string[]).includes(filtres.statut)) {
    filtre.statut = filtres.statut;
  }
  if (!estAdmin(acteur)) filtre.association = acteur.association;
  return paginer(filtre, { date: -1 }, filtres.page);
}

/** Charge un événement et vérifie que l'acteur peut le gérer. */
export async function chargerGerable(acteur: Acteur, id: string): Promise<EvenementDoc> {
  if (!estIdValide(id)) throw nonTrouve('Événement');
  const evenement = await Evenement.findById(id);
  if (!evenement) throw nonTrouve('Événement');
  if (!peutGererAssociation(acteur, evenement.association)) throw interdit();
  return evenement;
}

/**
 * Vérifie l'association cible si elle est fournie. Si elle est absente ou mal formée,
 * on laisse la validation Mongoose la signaler AVEC les autres erreurs du formulaire.
 */
async function verifierAssociationCible(acteur: Acteur, associationId: unknown): Promise<void> {
  if (!estIdValide(associationId)) return;
  if (!(await Association.exists({ _id: associationId }))) {
    throw requeteInvalide('Association introuvable', { association: 'Association introuvable' });
  }
  if (!peutGererAssociation(acteur, associationId)) {
    throw interdit('Vous ne pouvez gérer que les événements de votre association');
  }
}

export async function creer(acteur: Acteur, donnees: Record<string, unknown>): Promise<EvenementDoc> {
  if (!accedeAuBackOffice(acteur)) throw interdit();
  const champs = choisir(donnees, CHAMPS_MODIFIABLES);
  // Un responsable crée toujours pour SON association, quoi qu'envoie le formulaire.
  if (!estAdmin(acteur)) {
    if (champs.association !== undefined && String(champs.association) !== String(acteur.association)) {
      throw interdit('Vous ne pouvez gérer que les événements de votre association');
    }
    champs.association = String(acteur.association);
  }
  if (champs.association === '') delete champs.association;
  await verifierAssociationCible(acteur, champs.association);
  return Evenement.create(champs);
}

export async function modifier(acteur: Acteur, id: string, donnees: Record<string, unknown>): Promise<EvenementDoc> {
  const evenement = await chargerGerable(acteur, id);
  const champs = choisir(donnees, CHAMPS_MODIFIABLES);

  if (champs.association !== undefined && String(champs.association) !== String(evenement.association)) {
    if (!estAdmin(acteur)) throw interdit("Seul un administrateur peut changer l'association organisatrice");
    await verifierAssociationCible(acteur, champs.association);
  }
  evenement.set(champs);
  return evenement.save();
}

export async function changerStatut(acteur: Acteur, id: string, statut: StatutEvenement): Promise<EvenementDoc> {
  if (!(STATUTS_EVENEMENT as readonly string[]).includes(statut)) throw requeteInvalide('Statut inconnu');
  const evenement = await chargerGerable(acteur, id);
  evenement.statut = statut;
  return evenement.save();
}

/** Supprime l'événement ET ses inscriptions (suppression en cascade). */
export async function supprimer(acteur: Acteur, id: string): Promise<void> {
  const evenement = await chargerGerable(acteur, id);
  await Inscription.deleteMany({ evenement: evenement._id });
  await evenement.deleteOne();
}
