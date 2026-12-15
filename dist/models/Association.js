"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.Association = exports.STATUTS_ASSOCIATION = void 0;
const mongoose_1 = require("mongoose");
exports.STATUTS_ASSOCIATION = ['active', 'inactive'];
const associationSchema = new mongoose_1.Schema({
    nom: {
        type: String,
        required: [true, 'Le nom est obligatoire'],
        unique: true,
        trim: true,
        maxlength: [80, 'Le nom ne doit pas dépasser 80 caractères'],
    },
    description: {
        type: String,
        required: [true, 'La description est obligatoire'],
        trim: true,
        maxlength: [2000, 'La description ne doit pas dépasser 2000 caractères'],
    },
    contact: {
        email: {
            type: String,
            required: [true, "L'email de contact est obligatoire"],
            lowercase: true,
            trim: true,
            match: [/^[^\s@]+@[^\s@]+\.[^\s@]+$/, 'Email de contact invalide'],
        },
        telephone: {
            type: String,
            trim: true,
            match: [/^$|^[+0-9 .()-]{6,20}$/, 'Numéro de téléphone invalide'],
        },
        siteWeb: {
            type: String,
            trim: true,
            match: [/^$|^https?:\/\/\S+$/, 'Le site web doit commencer par http:// ou https://'],
        },
    },
    logo: {
        type: String,
        default: null,
        trim: true,
        match: [/^https?:\/\/\S+$/, "L'URL du logo doit commencer par http:// ou https://"],
    },
    statut: {
        type: String,
        enum: { values: exports.STATUTS_ASSOCIATION, message: 'Statut inconnu' },
        default: 'active',
    },
}, { timestamps: true, toJSON: { virtuals: true, versionKey: false } });
/** Relation inverse (non stockée) : les événements organisés par l'association. */
associationSchema.virtual('evenements', {
    ref: 'Evenement',
    localField: '_id',
    foreignField: 'association',
});
exports.Association = (0, mongoose_1.model)('Association', associationSchema);
//# sourceMappingURL=Association.js.map