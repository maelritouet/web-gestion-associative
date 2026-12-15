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
const auth = __importStar(require("../controllers/public/authController"));
const site = __importStar(require("../controllers/public/siteController"));
const inscriptions = __importStar(require("../controllers/public/inscriptionController"));
const auth_1 = require("../middlewares/auth");
const limiteur_1 = require("../middlewares/limiteur");
const securite_1 = require("../middlewares/securite");
/** Front public : consultation, compte, inscriptions aux événements. */
const router = (0, express_1.Router)();
router.use(securite_1.verifierCsrf);
router.get('/', site.accueil);
// Authentification
router.get('/inscription', auth.afficherInscription);
router.post('/inscription', limiteur_1.limiteurAuth, auth.inscrire);
router.get('/connexion', auth.afficherConnexion);
router.post('/connexion', limiteur_1.limiteurAuth, auth.connecter);
router.post('/deconnexion', auth.deconnecter);
router.get('/profil', auth_1.exigerConnexion, auth.afficherProfil);
router.post('/profil', auth_1.exigerConnexion, auth.modifierProfil);
// Consultation
router.get('/associations', site.listerAssociations);
router.get('/associations/:id', site.afficherAssociation);
router.get('/evenements', site.listerEvenements);
router.get('/evenements/:id', site.afficherEvenement);
// Inscriptions de l'utilisateur connecté
router.post('/evenements/:id/inscription', auth_1.exigerConnexion, inscriptions.inscrire);
router.get('/mes-inscriptions', auth_1.exigerConnexion, inscriptions.mesInscriptions);
router.post('/mes-inscriptions/:id/annuler', auth_1.exigerConnexion, inscriptions.annuler);
exports.default = router;
//# sourceMappingURL=publicRoutes.js.map