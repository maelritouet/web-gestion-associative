# API REST

Base : `/api`. Corps et réponses en JSON. L'authentification est **stateless par jeton JWT** :
`POST /api/auth/connexion` (ou `/inscription`) renvoie un jeton `token` signé (algorithme HS256, valable `JWT_EXPIRATION`, `1h` par défaut), à renvoyer dans l'en-tête HTTP :

```
Authorization: Bearer <token>
```

Envoyer les corps avec l'en-tête `Content-Type: application/json`. Les entrées sont validées côté serveur avec `express-validator` avant d'atteindre les services.

## Codes de réponse

| Code | Sens |
|---|---|
| 200 / 201 / 204 | Succès / ressource créée / supprimée (pas de corps) |
| 400 | Données invalides : `{ "erreur": "...", "details": { "champ": "message" } }` |
| 401 | Non connecté |
| 403 | Connecté mais pas les droits |
| 404 | Introuvable (ou non visible pour vous, ex. un brouillon) |
| 409 | Conflit métier : déjà inscrit, complet, email déjà utilisé… |

## Authentification

| Méthode | Route | Corps | Réponse |
|---|---|---|---|
| POST | `/auth/inscription` | `{ prenom, nom, email, motDePasse }` | 201 + `{ type, expiration, token, utilisateur }` (rôle toujours `etudiant`) |
| POST | `/auth/connexion` | `{ email, motDePasse }` | 200 + `{ type, expiration, token, utilisateur }` |
| POST | `/auth/renouveler` | — (en-tête `Bearer <token>`) | 200 + nouveau `{ type, expiration, token, utilisateur }` |
| GET | `/auth/moi` | — | utilisateur connecté |

## Utilisateurs

| Méthode | Route | Droits |
|---|---|---|
| GET | `/utilisateurs?q=&role=` | admin |
| POST | `/utilisateurs` `{ prenom, nom, email, motDePasse, role, association }` | admin |
| GET | `/utilisateurs/:id` | admin ou soi-même |
| PATCH | `/utilisateurs/:id` | admin (tous champs) ou soi-même (`prenom, nom, email, motDePasse` uniquement) |
| DELETE | `/utilisateurs/:id` | admin (supprime aussi ses inscriptions) |

## Associations

| Méthode | Route | Droits |
|---|---|---|
| GET | `/associations?q=` | public (actives) ; `?gestion=1` : celles que vous gérez |
| POST | `/associations` `{ nom, description, contact: { email, telephone, siteWeb }, logo, statut }` | admin |
| GET | `/associations/:id` | public si active ; gestionnaire sinon |
| PATCH | `/associations/:id` | admin ; responsable de l'association (sauf `statut`) |
| DELETE | `/associations/:id` | admin, si aucun événement ni responsable (sinon 409) |

## Événements

| Méthode | Route | Droits |
|---|---|---|
| GET | `/evenements?q=&categorie=&association=&quand=a-venir\|passes\|tous&page=` | public (publiés) ; `?gestion=1&statut=` : ceux que vous gérez |
| POST | `/evenements` `{ titre, description, date, lieu, capacite, categorie, association, statut }` | admin ; responsable (association forcée à la sienne) |
| GET | `/evenements/:id` | public si publié ; gestionnaire sinon |
| PATCH | `/evenements/:id` | gestionnaire de l'association (changer d'association : admin) |
| DELETE | `/evenements/:id` | gestionnaire (supprime aussi les inscriptions) |
| GET | `/evenements/:id/inscrits` | gestionnaire |

Réponse de la liste : `{ "donnees": [...], "total": 12, "page": 1, "pages": 2 }`.
`nbInscrits` n'est jamais modifiable directement.

## Inscriptions

| Méthode | Route | Droits |
|---|---|---|
| GET | `/inscriptions?evenement=` | les siennes ; admin : toutes ; gestionnaire : celles de ses événements avec `?evenement=` |
| POST | `/inscriptions` `{ evenement }` | connecté (s'inscrit soi-même) |
| GET | `/inscriptions/:id` | propriétaire ou gestionnaire |
| PATCH | `/inscriptions/:id` `{ statut: "annulee" }` | propriétaire ou gestionnaire (annule et libère la place ; pour se réinscrire, refaire un `POST`) |
| DELETE | `/inscriptions/:id` | propriétaire ou gestionnaire (libère la place) |

## Exemple avec curl

```bash
# Connexion : récupère le jeton JWT
TOKEN=$(curl -s -H 'Content-Type: application/json' \
  -d '{"email":"etudiant@isen.example","motDePasse":"Motdepasse1"}' \
  http://localhost:3000/api/auth/connexion | node -e "let d='';process.stdin.on('data',c=>d+=c).on('end',()=>console.log(JSON.parse(d).token))")

# Événements sportifs à venir
curl 'http://localhost:3000/api/evenements?categorie=sport'

# S'inscrire avec le jeton Bearer
curl -H "Authorization: Bearer $TOKEN" -H 'Content-Type: application/json' \
  -d '{"evenement":"<id>"}' http://localhost:3000/api/inscriptions
```
