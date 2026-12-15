import { Request, Response } from 'express';
import { normaliserErreur } from '../utils/outils';
import { cheminInterne } from '../utils/session';

/** Erreurs à laisser au gestionnaire global (page d'erreur) : droits refusés et pannes serveur. */
const estGrave = (status: number) => status === 403 || status >= 500;

/**
 * Exécute une action de formulaire :
 * - succès  : message flash + redirection (pattern Post/Redirect/Get, évite la double soumission) ;
 * - erreur de validation (4xx) : on ré-affiche le formulaire avec les erreurs par champ ;
 * - erreur de droits ou serveur : remontée au gestionnaire d'erreurs global.
 */
export async function traiterFormulaire(
  res: Response,
  action: () => Promise<{ message: string; redirection: string }>,
  reafficher: (erreurs: Record<string, string>, status: number) => void | Promise<void>
): Promise<void> {
  try {
    const { message, redirection } = await action();
    res.flash('succes', message);
    res.redirect(redirection);
  } catch (err) {
    const e = normaliserErreur(err);
    if (estGrave(e.status) || e.status === 404) throw err;
    await reafficher(e.details ?? { general: e.message }, e.status);
  }
}

/**
 * Pour les actions sans formulaire (boutons) : le résultat ou l'erreur métier (complet, déjà inscrit…)
 * devient un message flash, puis on revient sur la page indiquée par le champ caché « retour » (s'il est interne).
 */
export async function traiterAction(req: Request, res: Response, retour: string, action: () => Promise<string>) {
  try {
    res.flash('succes', await action());
  } catch (err) {
    const e = normaliserErreur(err);
    if (estGrave(e.status)) throw err;
    res.flash('erreur', e.message);
  }
  res.redirect(cheminInterne(req.body?.retour, retour));
}
