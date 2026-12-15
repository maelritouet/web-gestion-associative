import jwt from 'jsonwebtoken';
import { env } from '../config/env';
import { ErreurHttp } from '../services/erreurs';
import type { Role } from '../models/Utilisateur';

/**
 * Jetons JWT de l'API REST (cours « Authentification, Autorisation & Sécurité basique ») :
 * un jeton signé (HS256) porte l'identité de l'utilisateur et est renvoyé dans l'en-tête
 *   Authorization: Bearer <jeton>
 * Le serveur reste stateless : aucune session n'est stockée côté API.
 */
export interface ChargeJeton {
  /** Identifiant de l'utilisateur (claim standard « sub »). */
  sub: string;
  email: string;
  role: Role;
}

interface UtilisateurSignable {
  _id: unknown;
  email: string;
  role: Role;
}

export function signerJeton(utilisateur: UtilisateurSignable): string {
  const charge: ChargeJeton = { sub: String(utilisateur._id), email: utilisateur.email, role: utilisateur.role };
  return jwt.sign(charge, env.jwtSecret, {
    algorithm: 'HS256',
    expiresIn: env.jwtExpiration as jwt.SignOptions['expiresIn'],
  });
}

/** Vérifie signature et expiration. Lève une ErreurHttp 401 (message sobre) si le jeton n'est pas valide. */
export function verifierJeton(jeton: string): ChargeJeton {
  try {
    // On impose l'algorithme attendu : refuse les jetons « alg: none » ou signés autrement.
    const charge = jwt.verify(jeton, env.jwtSecret, { algorithms: ['HS256'] });
    if (typeof charge === 'string' || typeof charge.sub !== 'string') throw new Error('charge inattendue');
    return charge as unknown as ChargeJeton;
  } catch (err) {
    if (err instanceof jwt.TokenExpiredError) throw new ErreurHttp(401, 'Jeton expiré : reconnectez-vous');
    throw new ErreurHttp(401, 'Jeton invalide');
  }
}

/** Extrait le jeton d'un en-tête « Authorization: Bearer <jeton> » (undefined si absent ou mal formé). */
export function extraireJeton(entete: string | undefined): string | undefined {
  const correspondance = entete?.match(/^Bearer\s+(\S+)$/i);
  return correspondance?.[1];
}
