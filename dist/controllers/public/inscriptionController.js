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
exports.inscrire = inscrire;
exports.annuler = annuler;
exports.mesInscriptions = mesInscriptions;
const inscriptions = __importStar(require("../../services/inscriptionService"));
const outils_1 = require("../outils");
async function inscrire(req, res) {
    const id = String(req.params.id);
    await (0, outils_1.traiterAction)(req, res, `/evenements/${id}`, async () => {
        await inscriptions.inscrire(req.utilisateur._id, id);
        return 'Inscription confirmée ! Retrouvez-la dans « Mes inscriptions ».';
    });
}
async function annuler(req, res) {
    await (0, outils_1.traiterAction)(req, res, '/mes-inscriptions', async () => {
        const inscription = await inscriptions.chargerAutorisee(req.utilisateur, String(req.params.id));
        await inscriptions.annuler(inscription);
        return 'Inscription annulée, votre place a été libérée.';
    });
}
async function mesInscriptions(req, res) {
    const liste = await inscriptions.mesInscriptions(req.utilisateur._id);
    // Un événement supprimé laisse evenement = null après populate : on l'ignore.
    const valides = liste.filter((i) => i.evenement);
    const maintenant = Date.now();
    const estAVenir = (i) => i.evenement.date.getTime() >= maintenant;
    const aVenir = valides.filter((i) => i.statut === 'confirmee' && estAVenir(i));
    const passees = valides.filter((i) => i.statut === 'confirmee' && !estAVenir(i));
    // Du plus proche au plus lointain pour les événements à venir, du plus récent au plus ancien pour les passés.
    const dateEvenement = (i) => i.evenement.date.getTime();
    aVenir.sort((a, b) => dateEvenement(a) - dateEvenement(b));
    passees.sort((a, b) => dateEvenement(b) - dateEvenement(a));
    res.render('public/mes-inscriptions', {
        titre: 'Mes inscriptions',
        aVenir,
        passees,
        annulees: valides.filter((i) => i.statut === 'annulee'),
    });
}
//# sourceMappingURL=inscriptionController.js.map