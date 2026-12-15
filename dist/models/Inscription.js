"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.Inscription = exports.STATUTS_INSCRIPTION = void 0;
const mongoose_1 = require("mongoose");
exports.STATUTS_INSCRIPTION = ['confirmee', 'annulee'];
/**
 * Table de liaison N–N entre Utilisateur et Evenement.
 * Une annulation conserve le document (statut "annulee") pour garder l'historique ;
 * une réinscription crée simplement une nouvelle inscription.
 */
const inscriptionSchema = new mongoose_1.Schema({
    utilisateur: { type: mongoose_1.Schema.Types.ObjectId, ref: 'Utilisateur', required: true },
    evenement: { type: mongoose_1.Schema.Types.ObjectId, ref: 'Evenement', required: true, index: true },
    dateInscription: { type: Date, default: Date.now },
    statut: {
        type: String,
        enum: { values: exports.STATUTS_INSCRIPTION, message: 'Statut inconnu' },
        default: 'confirmee',
    },
}, { timestamps: true, toJSON: { versionKey: false } });
// Règle métier garantie par la base : un utilisateur = au plus UNE inscription CONFIRMÉE par événement,
// même si deux requêtes arrivent exactement en même temps (les annulées ne comptent pas).
inscriptionSchema.index({ utilisateur: 1, evenement: 1 }, { unique: true, partialFilterExpression: { statut: 'confirmee' } });
exports.Inscription = (0, mongoose_1.model)('Inscription', inscriptionSchema);
//# sourceMappingURL=Inscription.js.map