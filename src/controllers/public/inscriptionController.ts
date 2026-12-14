import { Request, Response } from 'express';
import * as inscriptions from '../../services/inscriptionService';
import { traiterAction } from '../outils';

export async function inscrire(req: Request, res: Response): Promise<void> {
  const id = String(req.params.id);
  await traiterAction(req, res, `/evenements/${id}`, async () => {
    await inscriptions.inscrire(req.utilisateur!._id, id);
    return 'Inscription confirmée ! Retrouvez-la dans « Mes inscriptions ».';
  });
}

export async function annuler(req: Request, res: Response): Promise<void> {
  await traiterAction(req, res, '/mes-inscriptions', async () => {
    const inscription = await inscriptions.chargerAutorisee(req.utilisateur!, String(req.params.id));
    await inscriptions.annuler(inscription);
    return 'Inscription annulée, votre place a été libérée.';
  });
}

export async function mesInscriptions(req: Request, res: Response): Promise<void> {
  const liste = await inscriptions.mesInscriptions(req.utilisateur!._id);
  // Un événement supprimé laisse evenement = null après populate : on l'ignore.
  const valides = liste.filter((i) => i.evenement);
  const maintenant = Date.now();
  const estAVenir = (i: (typeof valides)[number]) =>
    (i.evenement as unknown as { date: Date }).date.getTime() >= maintenant;
  res.render('public/mes-inscriptions', {
    titre: 'Mes inscriptions',
    aVenir: valides.filter((i) => i.statut === 'confirmee' && estAVenir(i)),
    passees: valides.filter((i) => i.statut === 'confirmee' && !estAVenir(i)),
    annulees: valides.filter((i) => i.statut === 'annulee'),
  });
}
