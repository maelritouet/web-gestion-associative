"use strict";
var __createBinding = (this && this.__createBinding) || (Object.create ? (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    var desc = Object.getOwnPropertyDescriptor(m, k);
    if (!desc || ("get" in desc ? !m.__esModule : desc.writable || desc.configurable)) {
      desc = { enumerable: true, get: function() { return m[k]; } };
    }
    Object.defineProperty(o, k2, desc);
}) : (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    o[k2] = m[k];
}));
var __setModuleDefault = (this && this.__setModuleDefault) || (Object.create ? (function(o, v) {
    Object.defineProperty(o, "default", { enumerable: true, value: v });
}) : function(o, v) {
    o["default"] = v;
});
var __importStar = (this && this.__importStar) || (function () {
    var ownKeys = function(o) {
        ownKeys = Object.getOwnPropertyNames || function (o) {
            var ar = [];
            for (var k in o) if (Object.prototype.hasOwnProperty.call(o, k)) ar[ar.length] = k;
            return ar;
        };
        return ownKeys(o);
    };
    return function (mod) {
        if (mod && mod.__esModule) return mod;
        var result = {};
        if (mod != null) for (var k = ownKeys(mod), i = 0; i < k.length; i++) if (k[i] !== "default") __createBinding(result, mod, k[i]);
        __setModuleDefault(result, mod);
        return result;
    };
})();
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const auth = __importStar(require("../controllers/api/authApiController"));
const ressourcesApiController_1 = require("../controllers/api/ressourcesApiController");
const auth_1 = require("../middlewares/auth");
const erreurs_1 = require("../middlewares/erreurs");
const limiteur_1 = require("../middlewares/limiteur");
const authValidator_1 = require("../validators/authValidator");
const ressourcesValidator_1 = require("../validators/ressourcesValidator");
/**
 * API REST JSON (/api) : CRUD complet sur les 4 ressources.
 *
 * Authentification : jeton JWT dans l'en-tête « Authorization: Bearer <jeton> » (stateless, sans session).
 * Chaque route sensible enchaîne : authentification → rôle → validation du corps → contrôleur.
 * Les droits fins (« son » association, « son » compte) sont vérifiés dans les services.
 */
const router = (0, express_1.Router)();
router.use(auth_1.authentifierJwt);
router.get('/', ressourcesApiController_1.index);
// Authentification
router.post('/auth/inscription', limiteur_1.limiteurAuth, ...authValidator_1.inscriptionRegles, auth.inscrire);
router.post('/auth/connexion', limiteur_1.limiteurAuth, ...authValidator_1.connexionRegles, auth.connecter);
router.post('/auth/renouveler', auth_1.exigerConnexion, auth.renouveler);
router.get('/auth/moi', auth_1.exigerConnexion, auth.moi);
// Utilisateurs : administrateur, sauf lire / modifier son propre compte
router.get('/utilisateurs', auth_1.exigerConnexion, auth_1.exigerAdmin, ressourcesApiController_1.utilisateursApi.lister);
router.post('/utilisateurs', auth_1.exigerConnexion, auth_1.exigerAdmin, ...ressourcesValidator_1.creerUtilisateurRegles, ressourcesApiController_1.utilisateursApi.creer);
router.get('/utilisateurs/:id', auth_1.exigerConnexion, ressourcesApiController_1.utilisateursApi.lire);
router.patch('/utilisateurs/:id', auth_1.exigerConnexion, ...ressourcesValidator_1.modifierUtilisateurRegles, ressourcesApiController_1.utilisateursApi.modifier);
router.delete('/utilisateurs/:id', auth_1.exigerConnexion, auth_1.exigerAdmin, ressourcesApiController_1.utilisateursApi.supprimer);
// Associations : lecture publique ; création / suppression : admin ; modification : admin ou responsable concerné
router.get('/associations', ressourcesApiController_1.associationsApi.lister);
router.post('/associations', auth_1.exigerConnexion, auth_1.exigerAdmin, ...ressourcesValidator_1.creerAssociationRegles, ressourcesApiController_1.associationsApi.creer);
router.get('/associations/:id', ressourcesApiController_1.associationsApi.lire);
router.patch('/associations/:id', auth_1.exigerConnexion, auth_1.exigerBackOffice, ...ressourcesValidator_1.modifierAssociationRegles, ressourcesApiController_1.associationsApi.modifier);
router.delete('/associations/:id', auth_1.exigerConnexion, auth_1.exigerAdmin, ressourcesApiController_1.associationsApi.supprimer);
// Événements : lecture publique ; écriture : admin ou responsable de l'association organisatrice
router.get('/evenements', ressourcesApiController_1.evenementsApi.lister);
router.post('/evenements', auth_1.exigerConnexion, auth_1.exigerBackOffice, ...ressourcesValidator_1.creerEvenementRegles, ressourcesApiController_1.evenementsApi.creer);
router.get('/evenements/:id', ressourcesApiController_1.evenementsApi.lire);
router.patch('/evenements/:id', auth_1.exigerConnexion, auth_1.exigerBackOffice, ...ressourcesValidator_1.modifierEvenementRegles, ressourcesApiController_1.evenementsApi.modifier);
router.delete('/evenements/:id', auth_1.exigerConnexion, auth_1.exigerBackOffice, ressourcesApiController_1.evenementsApi.supprimer);
router.get('/evenements/:id/inscrits', auth_1.exigerConnexion, auth_1.exigerBackOffice, ressourcesApiController_1.evenementsApi.inscrits);
// Inscriptions : tout utilisateur connecté, pour ses propres inscriptions (gestionnaires : celles de leurs événements)
router.get('/inscriptions', auth_1.exigerConnexion, ressourcesApiController_1.inscriptionsApi.lister);
router.post('/inscriptions', auth_1.exigerConnexion, ...ressourcesValidator_1.creerInscriptionRegles, ressourcesApiController_1.inscriptionsApi.creer);
router.get('/inscriptions/:id', auth_1.exigerConnexion, ressourcesApiController_1.inscriptionsApi.lire);
router.patch('/inscriptions/:id', auth_1.exigerConnexion, ressourcesApiController_1.inscriptionsApi.modifier);
router.delete('/inscriptions/:id', auth_1.exigerConnexion, ressourcesApiController_1.inscriptionsApi.supprimer);
// Toute autre URL /api/... : 404 au format JSON
router.use(erreurs_1.routeIntrouvable);
exports.default = router;
//# sourceMappingURL=apiRoutes.js.map