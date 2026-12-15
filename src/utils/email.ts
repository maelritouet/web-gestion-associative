import { env } from '../config/env';

/**
 * Envoi d'email SIMULÉ : le projet n'a pas de serveur d'emails (SMTP),
 * alors le message s'affiche dans le terminal où tourne le serveur.
 *
 * Pour envoyer de vrais emails, il suffit de remplacer le corps de cette fonction
 * (par exemple avec la bibliothèque nodemailer) : le reste du code ne change pas.
 */
export function envoyerEmail(destinataire: string, sujet: string, contenu: string): void {
  if (env.isTest) return; // pas de bruit dans la sortie des tests
  console.log(
    ['', '========== EMAIL (simulation) ==========', `À : ${destinataire}`, `Sujet : ${sujet}`, '', contenu, '========================================', ''].join('\n')
  );
}
