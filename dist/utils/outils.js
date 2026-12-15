"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.estIdValide = void 0;
exports.echapperRegex = echapperRegex;
exports.choisir = choisir;
exports.texte = texte;
exports.entierPositif = entierPositif;
exports.normaliserErreur = normaliserErreur;
exports.formaterDate = formaterDate;
exports.versInputDate = versInputDate;
const mongoose_1 = __importDefault(require("mongoose"));
const erreurs_1 = require("../services/erreurs");
/** Échappe une saisie utilisateur avant de l'utiliser dans une RegExp (évite ReDoS / injection de regex). */
function echapperRegex(texte) {
    return texte.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}
/**
 * Liste blanche de champs : protège contre l'assignation de masse
 * (ex : un étudiant qui enverrait { role: "admin" } dans son formulaire de profil).
 */
// Les valeurs restent non typées (any) : c'est Mongoose qui les convertit et les valide ensuite.
// eslint-disable-next-line @typescript-eslint/no-explicit-any
function choisir(source, champs) {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const resultat = {};
    for (const champ of champs) {
        if (Object.prototype.hasOwnProperty.call(source, champ)) {
            resultat[champ] = source[champ];
        }
    }
    return resultat;
}
const estIdValide = (id) => typeof id === 'string' && mongoose_1.default.isValidObjectId(id) && /^[a-f0-9]{24}$/i.test(id);
exports.estIdValide = estIdValide;
/** Lit une chaîne simple depuis req.query / req.body (ignore les tableaux et objets injectés). */
function texte(valeur) {
    return typeof valeur === 'string' ? valeur.trim() : undefined;
}
function entierPositif(valeur, defaut, max = Number.MAX_SAFE_INTEGER) {
    const n = Number.parseInt(String(valeur ?? ''), 10);
    return Number.isFinite(n) && n > 0 ? Math.min(n, max) : defaut;
}
/** Convertit n'importe quelle erreur (Mongoose, Mongo, métier) en ErreurHttp homogène. */
function normaliserErreur(err) {
    if (err instanceof erreurs_1.ErreurHttp)
        return err;
    if (err instanceof mongoose_1.default.Error.ValidationError) {
        const details = {};
        for (const [champ, e] of Object.entries(err.errors)) {
            details[champ] =
                e instanceof mongoose_1.default.Error.CastError ? `Valeur invalide pour « ${champ} »` : e.message;
        }
        return new erreurs_1.ErreurHttp(400, 'Certaines données sont invalides', details);
    }
    if (err instanceof mongoose_1.default.Error.CastError) {
        return new erreurs_1.ErreurHttp(400, `Valeur invalide pour « ${err.path} »`);
    }
    const code = err?.code;
    if (code === 11000) {
        const champ = Object.keys(err.keyPattern ?? {})[0] ?? 'valeur';
        const message = champ === 'email'
            ? 'Cette adresse email est déjà utilisée'
            : champ === 'nom'
                ? 'Ce nom est déjà utilisé'
                : 'Cet élément existe déjà';
        return new erreurs_1.ErreurHttp(409, message, { [champ]: message });
    }
    return new erreurs_1.ErreurHttp(500, 'Erreur interne du serveur');
}
/** Formate une date en français pour les vues. */
function formaterDate(date, avecHeure = true) {
    const d = new Date(date);
    return d.toLocaleDateString('fr-FR', {
        weekday: avecHeure ? 'long' : undefined,
        day: 'numeric',
        month: 'long',
        year: 'numeric',
        ...(avecHeure ? { hour: '2-digit', minute: '2-digit' } : {}),
    });
}
/** Valeur pour un <input type="datetime-local"> (heure locale du serveur). */
function versInputDate(date) {
    if (!date)
        return '';
    const d = new Date(date);
    if (Number.isNaN(d.getTime()))
        return '';
    const p = (n) => String(n).padStart(2, '0');
    return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}T${p(d.getHours())}:${p(d.getMinutes())}`;
}
//# sourceMappingURL=outils.js.map