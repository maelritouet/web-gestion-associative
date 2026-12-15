import { NextFunction, Request, Response } from 'express';
import { validationResult } from 'express-validator';
import { ErreurHttp } from '../services/erreurs';

/**
 * Dernière étape d'une chaîne de règles express-validator : si au moins une règle échoue,
 * on répond 400 au même format que toutes les autres erreurs de l'API
 *   { erreur: "...", details: { champ: "message" } }
 * (une seule erreur par champ, la première).
 */
export function valider(req: Request, _res: Response, next: NextFunction): void {
  const resultat = validationResult(req);
  if (resultat.isEmpty()) return next();

  const details: Record<string, string> = {};
  for (const erreur of resultat.array({ onlyFirstError: true })) {
    if (erreur.type === 'field') details[erreur.path] = String(erreur.msg);
  }
  next(new ErreurHttp(400, 'Certaines données sont invalides', details));
}
