import { body } from 'express-validator';
import { MOT_DE_PASSE_MIN } from '../models/Utilisateur';
import { valider } from './valider';

/**
 * Règles de validation de l'API (express-validator), appliquées AVANT d'atteindre le contrôleur :
 * elles contrôlent le TYPE et le format des données reçues. Mongoose reste la dernière barrière
 * (contraintes métier, unicité) ; les deux couches se complètent.
 */

const texteObligatoire = (champ: string, libelle: string, max: number) =>
  body(champ)
    .isString()
    .withMessage(`${libelle} : texte attendu`)
    .bail()
    .trim()
    .notEmpty()
    .withMessage(`${libelle} est obligatoire`)
    .isLength({ max })
    .withMessage(`${libelle} ne doit pas dépasser ${max} caractères`);

const email = (champ: string, libelle: string) =>
  body(champ).isString().withMessage(`${libelle} : texte attendu`).bail().trim().isEmail().withMessage(`${libelle} invalide`);

const motDePasse = body('motDePasse')
  .isString()
  .withMessage('Le mot de passe est obligatoire')
  .bail()
  .isLength({ min: MOT_DE_PASSE_MIN })
  .withMessage(`Le mot de passe doit contenir au moins ${MOT_DE_PASSE_MIN} caractères`)
  .matches(/(?=.*[A-Za-z])(?=.*\d)/)
  .withMessage('Le mot de passe doit contenir au moins une lettre et un chiffre');

/** POST /api/auth/inscription */
export const inscriptionRegles = [
  texteObligatoire('prenom', 'Le prénom', 50),
  texteObligatoire('nom', 'Le nom', 50),
  email('email', 'Adresse email'),
  motDePasse,
  valider,
];

/**
 * POST /api/auth/connexion
 * On exige des chaînes : un objet comme { "$gt": "" } est rejeté ici (injection NoSQL).
 */
export const connexionRegles = [
  body('email').isString().withMessage('Email obligatoire').bail().notEmpty().withMessage('Email obligatoire'),
  body('motDePasse').isString().withMessage('Mot de passe obligatoire').bail().notEmpty().withMessage('Mot de passe obligatoire'),
  valider,
];
