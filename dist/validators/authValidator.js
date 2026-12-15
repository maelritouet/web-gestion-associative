"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.connexionRegles = exports.inscriptionRegles = void 0;
const express_validator_1 = require("express-validator");
const Utilisateur_1 = require("../models/Utilisateur");
const valider_1 = require("./valider");
/**
 * Règles de validation de l'API (express-validator), appliquées AVANT d'atteindre le contrôleur :
 * elles contrôlent le TYPE et le format des données reçues. Mongoose reste la dernière barrière
 * (contraintes métier, unicité) ; les deux couches se complètent.
 */
const texteObligatoire = (champ, libelle, max) => (0, express_validator_1.body)(champ)
    .isString()
    .withMessage(`${libelle} : texte attendu`)
    .bail()
    .trim()
    .notEmpty()
    .withMessage(`${libelle} est obligatoire`)
    .isLength({ max })
    .withMessage(`${libelle} ne doit pas dépasser ${max} caractères`);
const email = (champ, libelle) => (0, express_validator_1.body)(champ).isString().withMessage(`${libelle} : texte attendu`).bail().trim().isEmail().withMessage(`${libelle} invalide`);
const motDePasse = (0, express_validator_1.body)('motDePasse')
    .isString()
    .withMessage('Le mot de passe est obligatoire')
    .bail()
    .isLength({ min: Utilisateur_1.MOT_DE_PASSE_MIN })
    .withMessage(`Le mot de passe doit contenir au moins ${Utilisateur_1.MOT_DE_PASSE_MIN} caractères`)
    .matches(/(?=.*[A-Za-z])(?=.*\d)/)
    .withMessage('Le mot de passe doit contenir au moins une lettre et un chiffre');
/** POST /api/auth/inscription */
exports.inscriptionRegles = [
    texteObligatoire('prenom', 'Le prénom', 50),
    texteObligatoire('nom', 'Le nom', 50),
    email('email', 'Adresse email'),
    motDePasse,
    valider_1.valider,
];
/**
 * POST /api/auth/connexion
 * On exige des chaînes : un objet comme { "$gt": "" } est rejeté ici (injection NoSQL).
 */
exports.connexionRegles = [
    (0, express_validator_1.body)('email').isString().withMessage('Email obligatoire').bail().notEmpty().withMessage('Email obligatoire'),
    (0, express_validator_1.body)('motDePasse').isString().withMessage('Mot de passe obligatoire').bail().notEmpty().withMessage('Mot de passe obligatoire'),
    valider_1.valider,
];
//# sourceMappingURL=authValidator.js.map