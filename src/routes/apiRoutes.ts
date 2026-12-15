import { Router } from 'express';
import * as auth from '../controllers/api/authApiController';
import {
  associationsApi,
  evenementsApi,
  index,
  inscriptionsApi,
  utilisateursApi,
} from '../controllers/api/ressourcesApiController';
import { authentifierJwt, exigerAdmin, exigerBackOffice, exigerConnexion } from '../middlewares/auth';
import { routeIntrouvable } from '../middlewares/erreurs';
import { limiteurAuth } from '../middlewares/limiteur';
import { connexionRegles, inscriptionRegles } from '../validators/authValidator';
import {
  creerAssociationRegles,
  creerEvenementRegles,
  creerInscriptionRegles,
  creerUtilisateurRegles,
  modifierAssociationRegles,
  modifierEvenementRegles,
  modifierUtilisateurRegles,
} from '../validators/ressourcesValidator';

/**
 * API REST JSON (/api) : CRUD complet sur les 4 ressources.
 *
 * Authentification : jeton JWT dans l'en-tête « Authorization: Bearer <jeton> » (stateless, sans session).
 * Chaque route sensible enchaîne : authentification → rôle → validation du corps → contrôleur.
 * Les droits fins (« son » association, « son » compte) sont vérifiés dans les services.
 */
const router = Router();

router.use(authentifierJwt);

router.get('/', index);

// Authentification
router.post('/auth/inscription', limiteurAuth, ...inscriptionRegles, auth.inscrire);
router.post('/auth/connexion', limiteurAuth, ...connexionRegles, auth.connecter);
router.post('/auth/renouveler', exigerConnexion, auth.renouveler);
router.get('/auth/moi', exigerConnexion, auth.moi);

// Utilisateurs : administrateur, sauf lire / modifier son propre compte
router.get('/utilisateurs', exigerConnexion, exigerAdmin, utilisateursApi.lister);
router.post('/utilisateurs', exigerConnexion, exigerAdmin, ...creerUtilisateurRegles, utilisateursApi.creer);
router.get('/utilisateurs/:id', exigerConnexion, utilisateursApi.lire);
router.patch('/utilisateurs/:id', exigerConnexion, ...modifierUtilisateurRegles, utilisateursApi.modifier);
router.delete('/utilisateurs/:id', exigerConnexion, exigerAdmin, utilisateursApi.supprimer);

// Associations : lecture publique ; création / suppression : admin ; modification : admin ou responsable concerné
router.get('/associations', associationsApi.lister);
router.post('/associations', exigerConnexion, exigerAdmin, ...creerAssociationRegles, associationsApi.creer);
router.get('/associations/:id', associationsApi.lire);
router.patch('/associations/:id', exigerConnexion, exigerBackOffice, ...modifierAssociationRegles, associationsApi.modifier);
router.delete('/associations/:id', exigerConnexion, exigerAdmin, associationsApi.supprimer);

// Événements : lecture publique ; écriture : admin ou responsable de l'association organisatrice
router.get('/evenements', evenementsApi.lister);
router.post('/evenements', exigerConnexion, exigerBackOffice, ...creerEvenementRegles, evenementsApi.creer);
router.get('/evenements/:id', evenementsApi.lire);
router.patch('/evenements/:id', exigerConnexion, exigerBackOffice, ...modifierEvenementRegles, evenementsApi.modifier);
router.delete('/evenements/:id', exigerConnexion, exigerBackOffice, evenementsApi.supprimer);
router.get('/evenements/:id/inscrits', exigerConnexion, exigerBackOffice, evenementsApi.inscrits);

// Inscriptions : tout utilisateur connecté, pour ses propres inscriptions (gestionnaires : celles de leurs événements)
router.get('/inscriptions', exigerConnexion, inscriptionsApi.lister);
router.post('/inscriptions', exigerConnexion, ...creerInscriptionRegles, inscriptionsApi.creer);
router.get('/inscriptions/:id', exigerConnexion, inscriptionsApi.lire);
router.patch('/inscriptions/:id', exigerConnexion, inscriptionsApi.modifier);
router.delete('/inscriptions/:id', exigerConnexion, inscriptionsApi.supprimer);

// Toute autre URL /api/... : 404 au format JSON
router.use(routeIntrouvable);

export default router;
