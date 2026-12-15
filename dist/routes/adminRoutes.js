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
const tableauDeBordController_1 = require("../controllers/admin/tableauDeBordController");
const associations = __importStar(require("../controllers/admin/associationAdminController"));
const evenements = __importStar(require("../controllers/admin/evenementAdminController"));
const utilisateurs = __importStar(require("../controllers/admin/utilisateurAdminController"));
const auth_1 = require("../middlewares/auth");
const securite_1 = require("../middlewares/securite");
/**
 * Back-office (/admin). Toutes les routes exigent d'être connecté avec le rôle
 * responsable ou admin ; les droits fins (« son » association) sont vérifiés dans les services.
 */
const router = (0, express_1.Router)();
router.use(auth_1.exigerConnexion, auth_1.exigerBackOffice);
router.use(securite_1.verifierCsrf);
router.get('/', tableauDeBordController_1.tableauDeBord);
// Associations (création / statut / suppression réservés à l'admin)
router.get('/associations', associations.lister);
router.get('/associations/nouvelle', auth_1.exigerAdmin, associations.formulaireCreation);
router.post('/associations', auth_1.exigerAdmin, associations.creer);
router.get('/associations/:id/modifier', associations.formulaireModification);
router.post('/associations/:id', associations.modifier);
router.post('/associations/:id/statut', auth_1.exigerAdmin, associations.changerStatut);
router.post('/associations/:id/supprimer', auth_1.exigerAdmin, associations.supprimer);
// Événements
router.get('/evenements', evenements.lister);
router.get('/evenements/nouveau', evenements.formulaireCreation);
router.post('/evenements', evenements.creer);
router.get('/evenements/:id/modifier', evenements.formulaireModification);
router.post('/evenements/:id', evenements.modifier);
router.post('/evenements/:id/statut', evenements.changerStatut);
router.post('/evenements/:id/supprimer', evenements.supprimer);
router.get('/evenements/:id/inscrits', evenements.inscrits);
router.post('/inscriptions/:id/:action', evenements.actionInscription);
// Utilisateurs (admin uniquement)
router.get('/utilisateurs', auth_1.exigerAdmin, utilisateurs.lister);
router.get('/utilisateurs/nouveau', auth_1.exigerAdmin, utilisateurs.formulaireCreation);
router.post('/utilisateurs', auth_1.exigerAdmin, utilisateurs.creer);
router.get('/utilisateurs/:id/modifier', auth_1.exigerAdmin, utilisateurs.formulaireModification);
router.post('/utilisateurs/:id', auth_1.exigerAdmin, utilisateurs.modifier);
router.post('/utilisateurs/:id/supprimer', auth_1.exigerAdmin, utilisateurs.supprimer);
exports.default = router;
//# sourceMappingURL=adminRoutes.js.map