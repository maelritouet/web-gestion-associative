import { Request, Response } from 'express';
import * as associations from '../../services/associationService';
import { texte } from '../../utils/outils';
import { traiterAction, traiterFormulaire } from '../outils';
import type { AssociationDoc, StatutAssociation } from '../../models/Association';

/** Convertit les champs à plat du formulaire HTML en objet attendu par le modèle. */
function donneesFormulaire(body: Record<string, unknown>) {
  return {
    nom: texte(body.nom),
    description: texte(body.description),
    contact: {
      email: texte(body.contactEmail),
      telephone: texte(body.contactTelephone) ?? '',
      siteWeb: texte(body.contactSiteWeb) ?? '',
    },
    logo: texte(body.logo) || null, // champ vide = pas de logo
    ...(body.statut !== undefined ? { statut: texte(body.statut) } : {}),
  };
}

function valeursDepuis(association: AssociationDoc) {
  return {
    nom: association.nom,
    description: association.description,
    contactEmail: association.contact?.email,
    contactTelephone: association.contact?.telephone,
    contactSiteWeb: association.contact?.siteWeb,
    logo: association.logo,
    statut: association.statut,
  };
}

export async function lister(req: Request, res: Response): Promise<void> {
  res.render('admin/associations', {
    titre: 'Associations',
    associations: await associations.listerPourGestion(req.utilisateur!),
  });
}

export function formulaireCreation(_req: Request, res: Response): void {
  res.render('admin/association-form', { titre: 'Nouvelle association', association: null, valeurs: { statut: 'active' }, erreurs: {} });
}

export async function creer(req: Request, res: Response): Promise<void> {
  await traiterFormulaire(
    res,
    async () => {
      const association = await associations.creer(req.utilisateur!, donneesFormulaire(req.body));
      return { message: `Association « ${association.nom} » créée.`, redirection: '/admin/associations' };
    },
    (erreurs, status) => {
      res.status(status).render('admin/association-form', { titre: 'Nouvelle association', association: null, valeurs: req.body, erreurs });
    }
  );
}

export async function formulaireModification(req: Request, res: Response): Promise<void> {
  const association = await associations.chargerModifiable(req.utilisateur!, String(req.params.id));
  res.render('admin/association-form', {
    titre: `Modifier ${association.nom}`,
    association,
    valeurs: valeursDepuis(association),
    erreurs: {},
  });
}

export async function modifier(req: Request, res: Response): Promise<void> {
  const id = String(req.params.id);
  const association = await associations.chargerModifiable(req.utilisateur!, id);
  await traiterFormulaire(
    res,
    async () => {
      const modifiee = await associations.modifier(req.utilisateur!, id, donneesFormulaire(req.body));
      return { message: `Association « ${modifiee.nom} » mise à jour.`, redirection: '/admin/associations' };
    },
    (erreurs, status) => {
      res.status(status).render('admin/association-form', { titre: `Modifier ${association.nom}`, association, valeurs: req.body, erreurs });
    }
  );
}

export async function changerStatut(req: Request, res: Response): Promise<void> {
  const statut = texte(req.body.statut) as StatutAssociation;
  await traiterAction(req, res, '/admin/associations', async () => {
    const association = await associations.changerStatut(req.utilisateur!, String(req.params.id), statut);
    return `Association « ${association.nom} » ${statut === 'active' ? 'activée' : 'désactivée'}.`;
  });
}

export async function supprimer(req: Request, res: Response): Promise<void> {
  await traiterAction(req, res, '/admin/associations', async () => {
    await associations.supprimer(req.utilisateur!, String(req.params.id));
    return 'Association supprimée.';
  });
}
