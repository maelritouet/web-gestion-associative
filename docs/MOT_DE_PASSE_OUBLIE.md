# Mot de passe oublié

Un utilisateur qui a oublié son mot de passe demande un **lien secret**, valable **1 heure** et utilisable **une seule fois**, puis choisit un nouveau mot de passe. C'est le fonctionnement de la plupart des sites.

Le projet n'a pas de serveur d'emails. L'« email » s'affiche donc dans le **terminal où tourne le serveur** : c'est notre boîte mail de démonstration.

---

## 1. Ce que voit l'utilisateur

1. Page **Connexion** → lien **« Mot de passe oublié ? »**
2. Il tape son email → **« Recevoir le lien »**
3. Message : *« Si un compte existe avec cette adresse, un lien de réinitialisation vient de lui être envoyé. Il est valable 1 heure. »*
4. Il ouvre le lien reçu → page **« Nouveau mot de passe »**
5. Il enregistre → retour à la connexion : *« Mot de passe modifié. Vous pouvez maintenant vous connecter. »*

---

## 2. Comment ça marche, en 3 étapes

```
 ÉTAPE 1 : la demande                       ÉTAPE 2 : le lien                      ÉTAPE 3 : le nouveau mot de passe
 ───────────────────                        ─────────────────                      ─────────────────────────────────
 POST /mot-de-passe-oublie                  GET /reinitialiser/<jeton>             POST /reinitialiser/<jeton>
   email = etudiant@isen.example
        │                                          │                                       │
        ▼                                          ▼                                       ▼
 Le compte existe ?                         Un compte a-t-il ce jeton,              Même vérification du jeton,
  ├─ non → on ne fait rien                  et n'a-t-il pas expiré ?                puis :
  └─ oui → on crée un jeton aléatoire        ├─ non → « lien invalide ou             - nouveau mot de passe enregistré
           (64 caractères), on range son     │        expiré »                         (haché par bcrypt, comme d'habitude)
           EMPREINTE en base + l'heure       └─ oui → formulaire                     - jeton effacé → lien inutilisable
           limite (maintenant + 1 h),                 « nouveau mot de passe »
           et on « envoie » le lien
        │
        ▼
 Dans TOUS les cas, le même message
```

**Le jeton**, c'est le morceau secret à la fin du lien :
`http://localhost:3000/reinitialiser/c2323b10…f15f`

Il joue le rôle d'un mot de passe temporaire : seule la personne qui reçoit l'email le connaît.

---

## 3. Où est le code

| Fichier | Ce qu'on y a ajouté |
| --- | --- |
| [src/models/Utilisateur.ts](../src/models/Utilisateur.ts) | 2 champs : `jetonReinitialisation` (l'empreinte du jeton) et `jetonExpireLe` (l'heure limite). Cachés comme le mot de passe (`select: false`, retirés du JSON). |
| [src/services/utilisateurService.ts](../src/services/utilisateurService.ts) | Les 3 étapes : `creerJetonReinitialisation`, `trouverParJeton`, `reinitialiserMotDePasse`. |
| [src/controllers/public/authController.ts](../src/controllers/public/authController.ts) | 4 fonctions, une par route : afficher / traiter la demande, afficher / traiter le nouveau mot de passe. |
| [src/routes/publicRoutes.ts](../src/routes/publicRoutes.ts) | Les 4 routes (`GET`/`POST /mot-de-passe-oublie`, `GET`/`POST /reinitialiser/:jeton`). |
| [src/utils/email.ts](../src/utils/email.ts) | `envoyerEmail()` : affiche l'email dans le terminal (simulation). |
| [src/config/env.ts](../src/config/env.ts) | `urlSite` : l'adresse du site utilisée pour fabriquer le lien (variable `URL_SITE`, par défaut `http://localhost:3000`). |
| [views/public/mot-de-passe-oublie.ejs](../views/public/mot-de-passe-oublie.ejs), [views/public/reinitialiser.ejs](../views/public/reinitialiser.ejs) | Les 2 pages. |
| [views/public/connexion.ejs](../views/public/connexion.ejs) | Le lien « Mot de passe oublié ? ». |
| [tests/motDePasseOublie.test.ts](../tests/motDePasseOublie.test.ts) | 6 tests : parcours complet, usage unique, lien expiré ou inventé, mot de passe trop faible, même réponse pour un email inconnu, jeton absent du JSON. |

Le chemin d'une requête reste le même que partout ailleurs : **route → middlewares (CSRF, limite de tentatives) → contrôleur → service → modèle**.

---

## 4. Le montrer en démo

1. `npm run demo`, puis ouvrir `http://localhost:3000/connexion`
2. Cliquer sur **« Mot de passe oublié ? »** et taper `etudiant@isen.example`
3. Regarder le **terminal** : l'email apparaît, avec le lien
4. Ouvrir le lien (Ctrl + clic dans le terminal), puis choisir par exemple `Nouveau123`
5. Se connecter avec `etudiant@isen.example` / `Nouveau123` → « Bonjour Emma ! »

Bonus : rouvrir le même lien. Il est refusé, car il a déjà servi.

> Après cette démo, le mot de passe d'Emma n'est plus `Motdepasse1`. Relancer `npm run demo` remet les données de départ.

---

## 5. Les choix de sécurité, en une phrase chacun

| Choix | Pourquoi |
| --- | --- |
| **Même message**, que l'email existe ou non | Sinon, n'importe qui pourrait tester des emails pour savoir qui a un compte (même idée que le message de connexion). |
| **Jeton aléatoire** de 64 caractères (`crypto.randomBytes`) | Impossible à deviner, contrairement à un code à 4 chiffres. |
| On stocke l'**empreinte** du jeton (SHA-256), pas le jeton | Si la base fuit, les liens qu'elle contient sont inutilisables (même idée que le hachage des mots de passe). |
| **Expiration** au bout d'1 heure | Un vieil email retrouvé plus tard ne sert plus à rien. |
| **Usage unique** : le jeton est effacé après usage | Le lien ne peut pas resservir. |
| L'adresse du lien vient de la **configuration** (`URL_SITE`), pas de la requête | Sinon un attaquant pourrait truquer l'en-tête `Host` pour que l'email contienne un lien vers **son** site, et voler le jeton. |
| **Limite de tentatives** et **jeton CSRF** sur les 2 formulaires | Les mêmes protections que la connexion et l'inscription. |
| Le nouveau mot de passe suit les **mêmes règles** que d'habitude | C'est le modèle qui valide (8 caractères, une lettre et un chiffre) puis hache avec bcrypt : rien n'a été recodé. |

Pourquoi SHA-256 pour le jeton et pas bcrypt comme pour les mots de passe ? bcrypt est lent exprès, pour freiner ceux qui essaient des millions de mots de passe *humains*, donc faciles à deviner. Le jeton est déjà aléatoire et très long : impossible à deviner, donc une empreinte rapide suffit. En plus, elle permet de **retrouver le compte directement** par une recherche en base.

---

## 6. Limites (à dire honnêtement si on nous les demande)

- **Pas de vrai email** : il faudrait un serveur d'envoi (SMTP) et la bibliothèque `nodemailer`. Seul le contenu de `envoyerEmail()` changerait.
- **Les sessions déjà ouvertes restent ouvertes** après le changement de mot de passe. De même, un jeton d'API déjà délivré reste valable jusqu'à son expiration (1 h).
- **Uniquement sur le site**, pas dans l'API REST.
- Plan B qui existait déjà : un **administrateur** peut donner un nouveau mot de passe depuis *Back-office → Utilisateurs → Modifier*.

---

## 7. Questions probables du prof

**« Pourquoi ne pas simplement renvoyer le mot de passe par email ? »**
On ne le connaît pas : il est haché avec bcrypt, et un hachage ne se « déchiffre » pas. Et envoyer un mot de passe en clair par email serait une mauvaise pratique.

**« Et si quelqu'un fait une demande pour l'email d'un autre ? »**
Le lien part dans la boîte de la vraie personne, pas chez l'attaquant. Il ne voit que le message neutre, et le mot de passe ne change pas tant que personne n'ouvre le lien.

**« Que se passe-t-il si on fait deux demandes ? »**
La deuxième remplace le jeton : seul le dernier lien reçu fonctionne.

**« Que se passe-t-il si le nouveau mot de passe est refusé ? »**
Le formulaire réaffiche l'erreur, et le lien reste valable pour réessayer, car le jeton n'est effacé qu'en cas de succès.
