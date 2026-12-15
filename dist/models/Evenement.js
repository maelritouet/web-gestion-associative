"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.Evenement = exports.STATUTS_EVENEMENT = exports.LIBELLES_CATEGORIES = exports.CATEGORIES = void 0;
const mongoose_1 = require("mongoose");
exports.CATEGORIES = ['soiree', 'sport', 'culture', 'conference', 'atelier', 'humanitaire', 'autre'];
exports.LIBELLES_CATEGORIES = {
    soiree: 'Soirée',
    sport: 'Sport',
    culture: 'Culture',
    conference: 'Conférence',
    atelier: 'Atelier',
    humanitaire: 'Humanitaire',
    autre: 'Autre',
};
exports.STATUTS_EVENEMENT = ['brouillon', 'publie'];
const evenementSchema = new mongoose_1.Schema({
    titre: {
        type: String,
        required: [true, 'Le titre est obligatoire'],
        trim: true,
        maxlength: [120, 'Le titre ne doit pas dépasser 120 caractères'],
    },
    description: {
        type: String,
        required: [true, 'La description est obligatoire'],
        trim: true,
        maxlength: [5000, 'La description ne doit pas dépasser 5000 caractères'],
    },
    date: { type: Date, required: [true, 'La date est obligatoire'] },
    lieu: {
        type: String,
        required: [true, 'Le lieu est obligatoire'],
        trim: true,
        maxlength: [150, 'Le lieu ne doit pas dépasser 150 caractères'],
    },
    capacite: {
        type: Number,
        required: [true, 'La capacité est obligatoire'],
        min: [1, 'La capacité doit être au moins de 1'],
        max: [100000, 'Capacité trop élevée'],
        validate: { validator: Number.isInteger, message: 'La capacité doit être un nombre entier' },
    },
    categorie: {
        type: String,
        required: [true, 'La catégorie est obligatoire'],
        enum: { values: exports.CATEGORIES, message: 'Catégorie inconnue' },
    },
    association: {
        type: mongoose_1.Schema.Types.ObjectId,
        ref: 'Association',
        required: [true, "L'association organisatrice est obligatoire"],
        index: true,
    },
    statut: {
        type: String,
        enum: { values: exports.STATUTS_EVENEMENT, message: 'Statut inconnu' },
        default: 'brouillon',
    },
    nbInscrits: { type: Number, default: 0, min: 0 },
}, { timestamps: true, toJSON: { virtuals: true, versionKey: false } });
/** Une capacité ne peut pas descendre sous le nombre d'inscrits déjà confirmés. */
evenementSchema.path('capacite').validate(function (capacite) {
    return capacite >= (this.nbInscrits ?? 0);
}, 'La capacité ne peut pas être inférieure au nombre de personnes déjà inscrites');
evenementSchema.virtual('placesRestantes').get(function () {
    return Math.max(0, this.capacite - this.nbInscrits);
});
evenementSchema.virtual('estPasse').get(function () {
    return this.date.getTime() < Date.now();
});
// Index pour la liste publique : filtre sur le statut puis tri chronologique.
evenementSchema.index({ statut: 1, date: 1 });
exports.Evenement = (0, mongoose_1.model)('Evenement', evenementSchema);
//# sourceMappingURL=Evenement.js.map