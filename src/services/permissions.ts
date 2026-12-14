import { Types } from 'mongoose';
import type { Role } from '../models/Utilisateur';

/**
 * Règles de droits centralisées, utilisées par l'API ET par le back-office.
 * Fonctions pures (pas d'accès base) => faciles à tester unitairement.
 *
 *  - admin       : peut tout gérer ;
 *  - responsable : ne gère QUE les données de son association ;
 *  - etudiant    : ne gère que ses propres inscriptions / son profil.
 */
type Id = Types.ObjectId | string | null | undefined;

export interface Acteur {
  _id: Types.ObjectId | string;
  role: Role;
  association?: Id;
}

const memeId = (a: Id, b: Id): boolean => Boolean(a && b && String(a) === String(b));

export const estAdmin = (acteur?: Acteur | null): boolean => acteur?.role === 'admin';

export const accedeAuBackOffice = (acteur?: Acteur | null): boolean =>
  acteur?.role === 'admin' || acteur?.role === 'responsable';

/**
 * Gérer une association et tout ce qui lui appartient (fiche, événements, liste des inscrits) :
 * l'admin, ou le responsable de CETTE association.
 */
export function peutGererAssociation(acteur: Acteur | null | undefined, associationId: Id): boolean {
  if (!acteur) return false;
  if (acteur.role === 'admin') return true;
  return acteur.role === 'responsable' && memeId(acteur.association, associationId);
}

/** Consulter / modifier un compte : soi-même ou un admin. */
export function peutAccederAuCompte(acteur: Acteur | null | undefined, utilisateurId: Id): boolean {
  if (!acteur) return false;
  return acteur.role === 'admin' || memeId(acteur._id, utilisateurId);
}

/**
 * Agir sur une inscription : son propriétaire, ou un gestionnaire de l'association
 * organisatrice de l'événement concerné.
 */
export function peutGererInscription(
  acteur: Acteur | null | undefined,
  inscription: { utilisateur: Id },
  associationOrganisatrice: Id
): boolean {
  if (!acteur) return false;
  return memeId(acteur._id, inscription.utilisateur) || peutGererAssociation(acteur, associationOrganisatrice);
}
