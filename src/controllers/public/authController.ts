import { Request, Response } from 'express';
import * as utilisateurs from '../../services/utilisateurService';
import { normaliserErreur, choisir } from '../../utils/outils';
import { ouvrirSession, fermerSession, cheminInterne } from '../../utils/session';
import { ErreurHttp } from '../../services/erreurs';
import { env } from '../../config/env';
import { envoyerEmail } from '../../utils/email';

const valeursSansMotDePasse = (req: Request) => choisir(req.body ?? {}, ['prenom', 'nom', 'email']);

export function afficherInscription(req: Request, res: Response): void {
  if (req.utilisateur) return res.redirect('/');
  res.render('public/inscription', { titre: 'Créer un compte', valeurs: {}, erreurs: {} });
}

export async function inscrire(req: Request, res: Response): Promise<void> {
  try {
    const utilisateur = await utilisateurs.inscrire(req.body ?? {});
    await ouvrirSession(req, String(utilisateur._id));
    res.flash('succes', `Bienvenue ${utilisateur.prenom} ! Votre compte a été créé.`);
    res.redirect('/evenements');
  } catch (err) {
    const e = normaliserErreur(err);
    if (e.status >= 500) throw err;
    res.status(e.status).render('public/inscription', {
      titre: 'Créer un compte',
      valeurs: valeursSansMotDePasse(req),
      erreurs: e.details ?? { general: e.message },
    });
  }
}

export function afficherConnexion(req: Request, res: Response): void {
  if (req.utilisateur) return res.redirect('/');
  res.render('public/connexion', { titre: 'Connexion', valeurs: {}, erreurs: {} });
}

export async function connecter(req: Request, res: Response): Promise<void> {
  const valeurs = { email: req.body?.email ?? '' };
  try {
    const utilisateur = await utilisateurs.authentifier(req.body?.email, req.body?.motDePasse);
    const retour = await ouvrirSession(req, String(utilisateur._id));
    res.flash('succes', `Bonjour ${utilisateur.prenom} !`);
    res.redirect(cheminInterne(retour, utilisateur.role === 'etudiant' ? '/' : '/admin'));
  } catch (err) {
    if (!(err instanceof ErreurHttp) || err.status !== 401) throw err;
    res.status(401).render('public/connexion', { titre: 'Connexion', valeurs, erreurs: { general: err.message } });
  }
}

export async function deconnecter(req: Request, res: Response): Promise<void> {
  await fermerSession(req);
  res.clearCookie('vie-asso.sid');
  res.redirect('/');
}

export function afficherProfil(req: Request, res: Response): void {
  const u = req.utilisateur!;
  res.render('public/profil', {
    titre: 'Mon profil',
    valeurs: { prenom: u.prenom, nom: u.nom, email: u.email },
    erreurs: {},
  });
}

export async function modifierProfil(req: Request, res: Response): Promise<void> {
  try {
    const donnees = choisir(req.body ?? {}, ['prenom', 'nom', 'email', 'motDePasse']);
    await utilisateurs.modifier(req.utilisateur!, String(req.utilisateur!._id), donnees);
    res.flash('succes', 'Profil mis à jour.');
    res.redirect('/profil');
  } catch (err) {
    const e = normaliserErreur(err);
    if (e.status >= 500) throw err;
    res.status(e.status).render('public/profil', {
      titre: 'Mon profil',
      valeurs: valeursSansMotDePasse(req),
      erreurs: e.details ?? { general: e.message },
    });
  }
}

/* ------------------------------ Mot de passe oublié ------------------------------ */

// Même message que l'email existe ou non : la page ne révèle pas qui a un compte.
const MESSAGE_DEMANDE_ENVOYEE =
  'Si un compte existe avec cette adresse, un lien de réinitialisation vient de lui être envoyé. Il est valable 1 heure.';

/** GET /mot-de-passe-oublie : formulaire « votre email ». */
export function afficherMotDePasseOublie(req: Request, res: Response): void {
  if (req.utilisateur) return res.redirect('/profil');
  res.render('public/mot-de-passe-oublie', { titre: 'Mot de passe oublié', valeurs: {}, erreurs: {} });
}

/** POST /mot-de-passe-oublie : crée le jeton et « envoie » le lien par email. */
export async function demanderReinitialisation(req: Request, res: Response): Promise<void> {
  const resultat = await utilisateurs.creerJetonReinitialisation(req.body?.email);
  if (resultat) {
    const lien = `${env.urlSite}/reinitialiser/${resultat.jeton}`;
    envoyerEmail(
      resultat.email,
      'Réinitialisation de votre mot de passe',
      `Pour choisir un nouveau mot de passe, ouvrez ce lien (valable 1 heure) :\n${lien}\n\nSi vous n'êtes pas à l'origine de cette demande, ignorez ce message.`
    );
  }
  res.flash('info', MESSAGE_DEMANDE_ENVOYEE);
  res.redirect('/connexion');
}

/** GET /reinitialiser/:jeton : formulaire « nouveau mot de passe », si le lien est encore valable. */
export async function afficherReinitialisation(req: Request, res: Response): Promise<void> {
  const jeton = String(req.params.jeton);
  try {
    await utilisateurs.trouverParJeton(jeton);
  } catch (err) {
    if (!(err instanceof ErreurHttp)) throw err;
    res.flash('erreur', err.message);
    return res.redirect('/mot-de-passe-oublie');
  }
  res.render('public/reinitialiser', { titre: 'Nouveau mot de passe', jeton, erreurs: {} });
}

/** POST /reinitialiser/:jeton : enregistre le nouveau mot de passe. */
export async function reinitialiser(req: Request, res: Response): Promise<void> {
  const jeton = String(req.params.jeton);
  try {
    await utilisateurs.reinitialiserMotDePasse(jeton, req.body?.motDePasse);
  } catch (err) {
    const e = normaliserErreur(err);
    if (e.status >= 500) throw err;
    // Mot de passe refusé (trop court…) : on ré-affiche le formulaire avec l'erreur.
    if (e.details) return res.status(e.status).render('public/reinitialiser', { titre: 'Nouveau mot de passe', jeton, erreurs: e.details });
    // Lien invalide ou expiré : retour à la demande de lien.
    res.flash('erreur', e.message);
    return res.redirect('/mot-de-passe-oublie');
  }
  res.flash('succes', 'Mot de passe modifié. Vous pouvez maintenant vous connecter.');
  res.redirect('/connexion');
}
