# Vie associative ISEN

Application web pour la vie associative et les événements de l'école. C'est le projet fil rouge
du cours de Développement Web (2026-2027), écrit en TypeScript avec Node.js, Express, MongoDB et Mongoose.

Elle se compose de trois parties :

- le site public, où l'on parcourt les associations et les événements, on filtre, on réserve sa place, on l'annule et on retrouve ses inscriptions ;
- le back-office (`/admin`), où l'on gère associations, événements, inscrits et comptes selon son rôle ;
- une API REST (`/api`) qui expose en JSON le CRUD des utilisateurs, associations, événements et inscriptions.

## Équipe

Mael, Thibault et Shahan.

## Démarrage rapide

Prérequis : **Node.js 20+**.

```bash
npm install
npm run demo        # MongoDB en mémoire + données de démo, rien d'autre à installer
```

Ouvrir ensuite <http://localhost:3000>. Les comptes de démo ont tous le mot de passe `Motdepasse1` :

| Email | Rôle |
|---|---|
| `admin@isen.example` | Administrateur |
| `bde@isen.example` | Responsable du BDE |
| `sport@isen.example` | Responsable du Bureau des sports |
| `etudiant@isen.example` | Étudiant |

> Au premier lancement, `npm run demo` et `npm test` téléchargent un binaire MongoDB (~120 Mo).
> Si la distribution Linux n'est pas détectée, ajouter `MONGOMS_DISTRO=ubuntu-24.04` dans `.env`.

### Avec un vrai serveur MongoDB

```bash
cp .env.example .env   # puis renseigner MONGODB_URI et SESSION_SECRET
npm run seed           # remet la base à zéro avec les données de démo (efface tout ce qui existe)
npm run dev            # serveur avec rechargement automatique
```

Production : `npm run build && npm start` (avec `NODE_ENV=production`, un `SESSION_SECRET` et un `JWT_SECRET` d'au moins 32 caractères).

## Scripts

| Commande | Rôle |
|---|---|
| `npm run dev` | Serveur de développement (tsx watch) |
| `npm run demo` | Serveur + MongoDB en mémoire + données de démo |
| `npm run seed` | Remplit la base `MONGODB_URI` avec les données de démo |
| `npm test` | Lance les 59 tests (Vitest + Supertest, MongoDB en mémoire) |
| `npm run typecheck` | Vérification TypeScript |
| `npm run lint` | Vérification ESLint (`src/` et `tests/`) |
| `npm run build` / `npm start` | Compilation dans `dist/` puis exécution |

## Architecture

Le code suit le modèle MVC, avec une couche de services en plus. Les règles métier et les droits sont
écrits une seule fois dans les services, que les contrôleurs de l'API (JSON) et des pages (EJS) appellent tous les deux.

```
src/
├── app.ts                 Assemblage Express (sécurité, sessions, routeurs), sans démarrer le serveur
├── server.ts              Connexion MongoDB + écoute HTTP
├── config/                Variables d'environnement, connexion à la base
├── models/                Schémas Mongoose : Utilisateur, Association, Evenement, Inscription
├── services/              Règles métier et droits (permissions, inscriptionService, …)
├── controllers/
│   ├── public/            Pages du site public
│   ├── admin/             Pages du back-office
│   └── api/               API REST JSON
├── routes/                publicRoutes, adminRoutes, apiRoutes (front et back-office séparés)
├── validators/            Règles express-validator pour l'API REST
├── middlewares/           Auth (session site + JWT API) et rôles, CSRF/flash, erreurs, limitation
├── utils/                 Outils (sessions, fichiers, formats)
└── scripts/               seed, démo
views/                     Gabarits EJS : partials/, public/, admin/
public/                    CSS, JS (amélioration progressive)
tests/                     Tests Vitest
docs/                      Cahier des charges, modèle de données, API, feuille de route, journal
```

Chemin d'une requête : `route → middlewares (connexion, rôle, CSRF) → contrôleur → service (droits + règles) → modèle Mongoose`.

## Règles métier principales

- Pas de double inscription (index unique `utilisateur + evenement`).
- Capacité jamais dépassée, même avec des requêtes simultanées (réservation atomique, voir [docs/MODELE_DONNEES.md](docs/MODELE_DONNEES.md)).
- Inscription seulement à un événement publié, à venir, d'une association active ; l'annulation libère la place.
- Un responsable ne gère que les données de son association ; l'administrateur gère tout.

## Sécurité

| Risque | Protection |
|---|---|
| Vol de mots de passe | Hachage bcrypt, champ jamais renvoyé (`select: false` + `toJSON`) |
| Énumération des comptes | Même message si l'email est inconnu ou le mot de passe faux |
| Force brute | 20 tentatives / 15 min / IP sur connexion et inscription |
| Vol / fixation de session | Cookie `HttpOnly`, `SameSite=Lax`, `Secure` en production ; session régénérée à la connexion ; JWT HS256 expirant en 1 h (`POST /api/auth/renouveler`) |
| CSRF | Jeton synchronisé sur tous les formulaires ; API REST stateless protégée par en-tête `Authorization: Bearer` |
| XSS | Échappement EJS systématique, CSP stricte (pas de script inline) |
| Élévation de privilèges | Liste blanche des champs modifiables ; rôle forcé à `etudiant` à l'inscription ; droits vérifiés dans les services |
| Injection NoSQL / ReDoS | Paramètres convertis en chaînes, identifiants validés, recherches échappées |
| Lien malveillant en logo | Le logo doit être une URL `http(s)://` (pas de `javascript:`) |
| Redirection ouverte | Redirections limitées aux chemins internes |

## Tests

```bash
npm test
```

Les 59 tests sont répartis en 5 fichiers : les droits (fonctions pures), la validation des modèles, les règles
d'inscription (avec un cas de 25 inscriptions simultanées pour 5 places), l'API (JWT, validation, CRUD et droits pour chaque rôle),
et les pages HTML du site et du back-office (CSRF, redirections, formulaires du back-office).

## Documentation

- [Cahier des charges](docs/CAHIER_DES_CHARGES.md)
- [Modèle de données et relations](docs/MODELE_DONNEES.md)
- [Référence de l'API](docs/API.md)
- [Feuille de route](docs/FEUILLE_DE_ROUTE.md)
- [Journal de suivi](docs/JOURNAL.md)

1. Thibault (toi) — Logique métier, Front public & Design
Dossiers / fichiers :
Services cœur : src/services/inscriptionService.ts, src/services/evenementService.ts, src/services/permissions.ts, src/services/erreurs.ts
Front public : src/controllers/public/, src/routes/publicRoutes.ts
Vues & CSS/JS : views/public/, views/partials/ (head.ejs, foot.ejs, ticket.ejs, flash.ejs, pagination.ejs), public/css/style.css, public/js/app.js
Tests : tests/inscriptions.test.ts, tests/permissions.test.ts, partie front de tests/site.test.ts
Branche GitHub : thibault/front-public-metier
Ce que tu expliques à l'oral : architecture MVC + couche services/, réservation atomique anti-dépassement de capacité (nbInscrits + $expr), recherche/filtres/pagination, parcours étudiant (inscription, annulation, réinscription) et design « ticket » responsive + accessibilité.
2. Mael — Base de données, Sécurité, Validation & API REST (/api)
Dossiers / fichiers :
Modèles & config : src/config/, src/models/ (Utilisateur, Association, Evenement, Inscription), src/scripts/
Sécurité & JWT : src/utils/jwt.ts, src/middlewares/ (auth.ts, securite.ts, limiteur.ts, erreurs.ts)
Validation & API : src/validators/, src/controllers/api/, src/routes/apiRoutes.ts
Doc & tests : docs/API.md, docs/MODELE_DONNEES.md, tests/api.test.ts, tests/modeles.test.ts
Branche GitHub : mael/api-jwt-securite
Ce que Mael explique à l'oral : schéma Mongoose et relations (ref, populate, index unique partiel), hachage bcrypt, authentification JWT stateless (Bearer <token>) sur l'API vs session/CSRF sur le site, express-validator et gestion centralisée des erreurs.
3. Shahan — Back-office (/admin), Gestion des droits & Qualité
Dossiers / fichiers :
Services gestion : src/services/associationService.ts, src/services/utilisateurService.ts
Back-office : src/controllers/admin/, src/controllers/outils.ts, src/routes/adminRoutes.ts
Vues admin : views/admin/, views/partials/ (admin-head.ejs, admin-foot.ejs, champ.ejs), views/erreur.ejs
Qualité & suivi : eslint.config.mjs, .prettierrc, README.md, docs/CAHIER_DES_CHARGES.md, docs/FEUILLE_DE_ROUTE.md, docs/JOURNAL.md, partie back-office de tests/site.test.ts
Branche GitHub : shahan/backoffice-qualite
Ce que Shahan explique à l'oral : séparation front / back-office, gestion des droits (admin global vs responsable limité à son association), garde-fous métier (dernier admin, suppression d'association bloquée si liée), ESLint/Prettier et suivi de projet.
