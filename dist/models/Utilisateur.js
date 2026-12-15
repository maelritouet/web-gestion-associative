"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.Utilisateur = exports.MOT_DE_PASSE_MIN = exports.ROLES = void 0;
const mongoose_1 = require("mongoose");
const bcryptjs_1 = __importDefault(require("bcryptjs"));
exports.ROLES = ['etudiant', 'responsable', 'admin'];
exports.MOT_DE_PASSE_MIN = 8;
const utilisateurSchema = new mongoose_1.Schema({
    prenom: { type: String, required: [true, 'Le prénom est obligatoire'], trim: true, maxlength: 50 },
    nom: { type: String, required: [true, 'Le nom est obligatoire'], trim: true, maxlength: 50 },
    email: {
        type: String,
        required: [true, "L'email est obligatoire"],
        unique: true,
        lowercase: true,
        trim: true,
        match: [/^[^\s@]+@[^\s@]+\.[^\s@]+$/, 'Adresse email invalide'],
    },
    // select: false => jamais renvoyé par défaut (ni dans l'API, ni dans les vues)
    // La validation s'exécute AVANT le hook de hachage : minlength porte sur le mot de passe en clair.
    motDePasse: {
        type: String,
        required: [true, 'Le mot de passe est obligatoire'],
        minlength: [exports.MOT_DE_PASSE_MIN, `Le mot de passe doit contenir au moins ${exports.MOT_DE_PASSE_MIN} caractères`],
        match: [/(?=.*[A-Za-z])(?=.*\d)/, 'Le mot de passe doit contenir au moins une lettre et un chiffre'],
        select: false,
    },
    role: { type: String, enum: { values: exports.ROLES, message: 'Rôle inconnu' }, default: 'etudiant' },
    association: { type: mongoose_1.Schema.Types.ObjectId, ref: 'Association', default: null },
}, { timestamps: true });
/** Validation croisée : l'association dépend du rôle. */
utilisateurSchema.path('association').validate(function (valeur) {
    return this.role === 'responsable' ? Boolean(valeur) : !valeur;
}, 'Un responsable doit être rattaché à une association (et seulement un responsable)');
/** Hachage du mot de passe avant enregistrement (uniquement s'il a changé). */
utilisateurSchema.pre('save', async function () {
    if (!this.isModified('motDePasse'))
        return;
    this.motDePasse = await bcryptjs_1.default.hash(this.motDePasse, 10);
});
utilisateurSchema.method('verifierMotDePasse', function (candidat) {
    return bcryptjs_1.default.compare(candidat, this.motDePasse);
});
utilisateurSchema.virtual('nomComplet').get(function () {
    return `${this.prenom} ${this.nom}`;
});
/** Sérialisation JSON (API) : on masque toujours le hash et la clé interne __v. */
utilisateurSchema.set('toJSON', {
    virtuals: true,
    transform(_doc, ret) {
        const { motDePasse: _hash, __v: _version, ...publicables } = ret;
        return publicables;
    },
});
exports.Utilisateur = (0, mongoose_1.model)('Utilisateur', utilisateurSchema);
//# sourceMappingURL=Utilisateur.js.map