import crypto from 'node:crypto';
import { Utilisateur, UtilisateurDoc, ROLES } from '../models/Utilisateur';
import { Association } from '../models/Association';
import { Acteur, estAdmin, peutAccederAuCompte } from './permissions';
import { conflit, interdit, nonTrouve, requeteInvalide, ErreurHttp } from './erreurs';
import { choisir, echapperRegex, estIdValide } from '../utils/outils';
import { supprimerToutesDeUtilisateur } from './inscriptionService';

const CHAMPS_PROFIL = ['prenom', 'nom', 'email', 'motDePasse'] as const;
const CHAMPS_ADMIN = [...CHAMPS_PROFIL, 'role', 'association'] as const;

/** Inscription publique : le rôle est TOUJOURS "etudiant", quoi qu'envoie le client. */
export async function inscrire(donnees: Record<string, unknown>): Promise<UtilisateurDoc> {
  return Utilisateur.create({ ...choisir(donnees, CHAMPS_PROFIL), role: 'etudiant', association: null });
}

/** Vérifie les identifiants. Message volontairement identique dans tous les cas d'échec. */
export async function authentifier(email: unknown, motDePasse: unknown): Promise<UtilisateurDoc> {
  // String(...) : un objet injecté ({ "$gt": "" }) devient une simple chaîne, jamais un opérateur Mongo.
  const utilisateur = await Utilisateur.findOne({ email: String(email ?? '').toLowerCase().trim() }).select('+motDePasse');
  if (!utilisateur || !(await utilisateur.verifierMotDePasse(String(motDePasse ?? '')))) {
    throw new ErreurHttp(401, 'Email ou mot de passe incorrect');
  }
  return utilisateur;
}

/* ------------------------------ Mot de passe oublié ------------------------------ */

const DUREE_JETON_MS = 60 * 60 * 1000; // 1 heure

/** On ne stocke que l'empreinte du jeton : une fuite de la base ne donne aucun lien utilisable. */
const empreinte = (jeton: string) => crypto.createHash('sha256').update(jeton).digest('hex');

/**
 * Étape 1 : crée un jeton aléatoire à usage unique, valable 1 heure.
 * Renvoie le jeton (à mettre dans le lien envoyé par email), ou null si l'email est inconnu.
 */
export async function creerJetonReinitialisation(email: unknown): Promise<{ jeton: string; email: string } | null> {
  const utilisateur = await Utilisateur.findOne({ email: String(email ?? '').toLowerCase().trim() });
  if (!utilisateur) return null;
  const jeton = crypto.randomBytes(32).toString('hex'); // 64 caractères, impossible à deviner
  utilisateur.set({ jetonReinitialisation: empreinte(jeton), jetonExpireLe: new Date(Date.now() + DUREE_JETON_MS) });
  await utilisateur.save();
  return { jeton, email: utilisateur.email };
}

/** Étape 2 : retrouve le compte qui possède ce jeton, s'il n'a pas expiré. */
export async function trouverParJeton(jeton: unknown): Promise<UtilisateurDoc> {
  const utilisateur = await Utilisateur.findOne({
    jetonReinitialisation: empreinte(String(jeton ?? '')),
    jetonExpireLe: { $gt: new Date() },
  });
  if (!utilisateur) throw requeteInvalide('Ce lien est invalide ou a expiré. Faites une nouvelle demande.');
  return utilisateur;
}

/** Étape 3 : enregistre le nouveau mot de passe (haché par le modèle) et efface le jeton : il ne resservira pas. */
export async function reinitialiserMotDePasse(jeton: unknown, motDePasse: unknown): Promise<UtilisateurDoc> {
  const utilisateur = await trouverParJeton(jeton);
  utilisateur.set({ motDePasse: String(motDePasse ?? ''), jetonReinitialisation: null, jetonExpireLe: null });
  await utilisateur.save(); // mot de passe trop faible => ValidationError, et le jeton reste valable pour réessayer
  return utilisateur;
}

/* ------------------------------ Gestion des comptes ------------------------------ */

export async function lister(acteur: Acteur, filtres: { q?: string; role?: string } = {}) {
  if (!estAdmin(acteur)) throw interdit();
  const filtre: Record<string, unknown> = {};
  if (filtres.role && (ROLES as readonly string[]).includes(filtres.role)) filtre.role = filtres.role;
  if (filtres.q) {
    const motif = new RegExp(echapperRegex(filtres.q.slice(0, 100)), 'i');
    filtre.$or = [{ prenom: motif }, { nom: motif }, { email: motif }];
  }
  return Utilisateur.find(filtre).populate('association', 'nom').sort({ nom: 1, prenom: 1 }).limit(500);
}

export async function chargerAccessible(acteur: Acteur, id: string): Promise<UtilisateurDoc> {
  if (!estIdValide(id)) throw nonTrouve('Utilisateur');
  if (!peutAccederAuCompte(acteur, id)) throw interdit();
  const utilisateur = await Utilisateur.findById(id).populate('association', 'nom');
  if (!utilisateur) throw nonTrouve('Utilisateur');
  return utilisateur;
}

async function verifierAssociation(champs: Partial<Record<string, unknown>>): Promise<void> {
  // Un champ "association" vide (formulaire) signifie "aucune".
  if (champs.association === '' || champs.association === undefined) {
    if (champs.association === '') champs.association = null;
    return;
  }
  if (champs.association === null) return;
  if (!estIdValide(champs.association) || !(await Association.exists({ _id: champs.association }))) {
    throw requeteInvalide('Association invalide', { association: 'Association introuvable' });
  }
}

/** Empêche de retirer le dernier compte administrateur (sinon plus personne ne peut gérer le site). */
async function verifierDernierAdmin(utilisateur: UtilisateurDoc): Promise<void> {
  if (utilisateur.role !== 'admin') return;
  const autresAdmins = await Utilisateur.countDocuments({ role: 'admin', _id: { $ne: utilisateur._id } });
  if (autresAdmins === 0) throw conflit('Impossible : il doit rester au moins un administrateur');
}

export async function creer(acteur: Acteur, donnees: Record<string, unknown>): Promise<UtilisateurDoc> {
  if (!estAdmin(acteur)) throw interdit();
  const champs = choisir(donnees, CHAMPS_ADMIN);
  await verifierAssociation(champs);
  if (champs.role !== 'responsable') champs.association = null;
  return Utilisateur.create(champs);
}

export async function modifier(acteur: Acteur, id: string, donnees: Record<string, unknown>): Promise<UtilisateurDoc> {
  const utilisateur = await chargerAccessible(acteur, id);
  const admin = estAdmin(acteur);
  const champs = choisir(donnees, admin ? CHAMPS_ADMIN : CHAMPS_PROFIL);

  // Mot de passe vide dans un formulaire d'édition = "ne pas changer".
  if (champs.motDePasse === '' || champs.motDePasse === undefined) delete champs.motDePasse;

  if (admin) {
    await verifierAssociation(champs);
    const nouveauRole = (champs.role as string | undefined) ?? utilisateur.role;
    if (nouveauRole !== 'admin') await verifierDernierAdmin(utilisateur);
    if (nouveauRole !== 'responsable') champs.association = null;
  }

  utilisateur.set(champs);
  await utilisateur.save();
  return utilisateur;
}

/** Supprime un compte et ses inscriptions (en libérant les places). */
export async function supprimer(acteur: Acteur, id: string): Promise<void> {
  if (!estAdmin(acteur)) throw interdit();
  const utilisateur = await chargerAccessible(acteur, id);
  await verifierDernierAdmin(utilisateur);
  await supprimerToutesDeUtilisateur(utilisateur._id);
  await utilisateur.deleteOne();
}
