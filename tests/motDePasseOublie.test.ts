import { describe, expect, it } from 'vitest';
import request from 'supertest';
import { Utilisateur } from '../src/models/Utilisateur';
import { creerJetonReinitialisation } from '../src/services/utilisateurService';
import { app, creerUtilisateur, extraireCsrf } from './helpers';

/** Envoie un formulaire HTML avec son jeton CSRF (lu sur la page `pageAvecFormulaire`). */
async function envoyerFormulaire(pageAvecFormulaire: string, action: string, champs: Record<string, string>) {
  const agent = request.agent(app);
  const csrf = extraireCsrf((await agent.get(pageAvecFormulaire)).text);
  return agent.post(action).type('form').send({ _csrf: csrf, ...champs });
}

describe('Mot de passe oublié', () => {
  it('la page de connexion propose le lien « Mot de passe oublié ? »', async () => {
    const page = await request(app).get('/connexion');
    expect(page.text).toContain('href="/mot-de-passe-oublie"');
    expect((await request(app).get('/mot-de-passe-oublie')).status).toBe(200);
  });

  it('même réponse que l’email existe ou non, et seul un compte existant reçoit un jeton', async () => {
    await creerUtilisateur('etudiant', 'etu@isen.fr');
    const connu = await envoyerFormulaire('/mot-de-passe-oublie', '/mot-de-passe-oublie', { email: 'etu@isen.fr' });
    const inconnu = await envoyerFormulaire('/mot-de-passe-oublie', '/mot-de-passe-oublie', { email: 'personne@isen.fr' });

    expect(connu.status).toBe(302);
    expect(inconnu.status).toBe(302);
    expect(connu.headers.location).toBe(inconnu.headers.location);

    const enBase = await Utilisateur.findOne({ email: 'etu@isen.fr' }).select('+jetonReinitialisation +jetonExpireLe');
    expect(enBase?.jetonReinitialisation).toMatch(/^[a-f0-9]{64}$/);
    expect(enBase?.jetonExpireLe?.getTime()).toBeGreaterThan(Date.now());
  });

  it('le lien permet de changer le mot de passe, une seule fois', async () => {
    await creerUtilisateur('etudiant', 'etu@isen.fr');
    const { jeton } = (await creerJetonReinitialisation('etu@isen.fr'))!;
    const lien = `/reinitialiser/${jeton}`;

    expect((await request(app).get(lien)).status).toBe(200);
    const res = await envoyerFormulaire(lien, lien, { motDePasse: 'Nouveau123' });
    expect(res.status).toBe(302);
    expect(res.headers.location).toBe('/connexion');

    // Le nouveau mot de passe fonctionne, l'ancien non
    const u = await Utilisateur.findOne({ email: 'etu@isen.fr' }).select('+motDePasse +jetonReinitialisation');
    expect(await u!.verifierMotDePasse('Nouveau123')).toBe(true);
    expect(await u!.verifierMotDePasse('Motdepasse1')).toBe(false);
    expect(u!.jetonReinitialisation).toBeNull();

    // Usage unique : le même lien est désormais refusé
    const reutilise = await request(app).get(lien);
    expect(reutilise.status).toBe(302);
    expect(reutilise.headers.location).toBe('/mot-de-passe-oublie');
  });

  it('refuse un mot de passe trop faible et garde le lien valable', async () => {
    await creerUtilisateur('etudiant', 'etu@isen.fr');
    const { jeton } = (await creerJetonReinitialisation('etu@isen.fr'))!;
    const lien = `/reinitialiser/${jeton}`;
    const res = await envoyerFormulaire(lien, lien, { motDePasse: 'court' });
    expect(res.status).toBe(400);
    expect(res.text).toContain('au moins 8 caractères');
    expect((await request(app).get(lien)).status).toBe(200);
  });

  it('refuse un lien inventé ou expiré', async () => {
    await creerUtilisateur('etudiant', 'etu@isen.fr');
    const { jeton } = (await creerJetonReinitialisation('etu@isen.fr'))!;
    await Utilisateur.updateOne({ email: 'etu@isen.fr' }, { jetonExpireLe: new Date(Date.now() - 1000) });

    for (const lien of [`/reinitialiser/${jeton}`, `/reinitialiser/${'a'.repeat(64)}`]) {
      const res = await request(app).get(lien);
      expect(res.status, lien).toBe(302);
      expect(res.headers.location).toBe('/mot-de-passe-oublie');
    }
  });

  it("n'expose jamais le jeton dans l'API", async () => {
    const u = await creerUtilisateur('etudiant', 'etu@isen.fr');
    await creerJetonReinitialisation('etu@isen.fr');
    const complet = await Utilisateur.findById(u._id).select('+jetonReinitialisation +jetonExpireLe');
    const json = JSON.stringify(complet);
    expect(json).not.toContain('jetonReinitialisation');
    expect(json).not.toContain('jetonExpireLe');
  });
});
