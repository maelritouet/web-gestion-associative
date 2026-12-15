import { Request, Response, NextFunction } from 'express';
import { Utilisateur } from '../models/Utilisateur';
import { Association } from '../models/Association';
import { accedeAuBackOffice, estAdmin } from '../services/permissions';
import { ErreurHttp } from '../services/erreurs';
import { extraireJeton, verifierJeton } from '../utils/jwt';

const estApi = (req: Request) => req.originalUrl.startsWith('/api');

/**
 * API REST (stateless) : identifie l'utilisateur grâce au jeton JWT de l'en-tête
 *   Authorization: Bearer <jeton>
 * Pas d'en-tête => visiteur anonyme (les routes publiques restent accessibles ; les routes protégées
 * sont refusées par exigerConnexion). En-tête présent mais jeton invalide ou expiré => 401.
 * Comme pour le site, l'utilisateur est rechargé depuis la base : un compte supprimé ou un rôle
 * modifié prend effet immédiatement, sans attendre l'expiration du jeton.
 */
export async function authentifierJwt(req: Request, _res: Response, next: NextFunction): Promise<void> {
  req.utilisateur = null;
  const entete = req.headers.authorization;
  if (entete === undefined) return next();

  const jeton = extraireJeton(entete);
  if (!jeton) return next(new ErreurHttp(401, 'Jeton invalide'));
  const charge = verifierJeton(jeton); // lève une 401 si signature/expiration invalide

  const utilisateur = await Utilisateur.findById(charge.sub);
  if (!utilisateur) return next(new ErreurHttp(401, 'Jeton invalide'));
  req.utilisateur = utilisateur;
  next();
}

/**
 * Site (pages EJS) : identifie l'utilisateur grâce à la session (cookie HttpOnly).
 * Recharge l'utilisateur depuis la base à chaque requête : un changement de rôle
 * ou une suppression de compte prend effet immédiatement, sans attendre la reconnexion.
 */
export async function chargerUtilisateur(req: Request, res: Response, next: NextFunction): Promise<void> {
  req.utilisateur = null;
  const id = req.session.utilisateurId;
  if (id) {
    req.utilisateur = await Utilisateur.findById(id);
    if (!req.utilisateur) delete req.session.utilisateurId; // compte supprimé entre-temps
  }
  // Nom de l'association gérée, pour l'afficher dans les en-têtes (responsables uniquement).
  const associationId = req.utilisateur?.association;
  res.locals.nomAssociation = associationId ? (await Association.findById(associationId).select('nom'))?.nom : null;
  res.locals.utilisateur = req.utilisateur;
  res.locals.estAdmin = estAdmin(req.utilisateur);
  res.locals.accedeAuBackOffice = accedeAuBackOffice(req.utilisateur);
  next();
}

/** Bloque les visiteurs non connectés (redirection vers /connexion ou 401 JSON). */
export function exigerConnexion(req: Request, res: Response, next: NextFunction): void {
  if (req.utilisateur) return next();
  if (estApi(req)) return next(new ErreurHttp(401, 'Authentification requise'));
  if (req.method === 'GET') req.session.retour = req.originalUrl;
  req.session.flash = [...(req.session.flash ?? []), { type: 'info', message: 'Connectez-vous pour continuer.' }];
  res.redirect('/connexion');
}

/** Fabrique un garde-fou de rôle (à placer APRÈS exigerConnexion). */
function exiger(condition: (req: Request) => boolean, message: string) {
  return (req: Request, _res: Response, next: NextFunction): void => {
    next(condition(req) ? undefined : new ErreurHttp(403, message));
  };
}

export const exigerBackOffice = exiger(
  (req) => accedeAuBackOffice(req.utilisateur),
  'Le back-office est réservé aux responsables associatifs et aux administrateurs'
);

export const exigerAdmin = exiger((req) => estAdmin(req.utilisateur), 'Action réservée aux administrateurs');
