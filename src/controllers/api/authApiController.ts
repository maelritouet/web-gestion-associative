import { Request, Response } from 'express';
import * as utilisateurs from '../../services/utilisateurService';
import { signerJeton } from '../../utils/jwt';
import { env } from '../../config/env';

/**
 * Authentification de l'API par JWT. L'API est stateless : « se déconnecter » consiste
 * simplement, pour le client, à oublier son jeton (il expire de toute façon au bout de JWT_EXPIRATION).
 */
const reponseAvecJeton = (utilisateur: Parameters<typeof signerJeton>[0] & object) => ({
  type: 'Bearer',
  expiration: env.jwtExpiration,
  token: signerJeton(utilisateur),
});

/** POST /api/auth/inscription */
export async function inscrire(req: Request, res: Response): Promise<void> {
  const utilisateur = await utilisateurs.inscrire(req.body ?? {});
  res.status(201).json({ ...reponseAvecJeton(utilisateur), utilisateur });
}

/** POST /api/auth/connexion */
export async function connecter(req: Request, res: Response): Promise<void> {
  const utilisateur = await utilisateurs.authentifier(req.body?.email, req.body?.motDePasse);
  res.json({ ...reponseAvecJeton(utilisateur), utilisateur });
}

/** POST /api/auth/renouveler : échange un jeton encore valide contre un nouveau (durée remise à zéro). */
export function renouveler(req: Request, res: Response): void {
  res.json({ ...reponseAvecJeton(req.utilisateur!), utilisateur: req.utilisateur });
}

/** GET /api/auth/moi */
export function moi(req: Request, res: Response): void {
  res.json(req.utilisateur);
}
