import { body, ValidationChain } from 'express-validator';
import { CATEGORIES, STATUTS_EVENEMENT } from '../models/Evenement';
import { STATUTS_ASSOCIATION } from '../models/Association';
import { ROLES, MOT_DE_PASSE_MIN } from '../models/Utilisateur';
import { valider } from './valider';

/**
 * Règles de validation des ressources de l'API (création = champs obligatoires,
 * modification PATCH = mêmes règles mais champs facultatifs).
 * Elles vérifient le type et le format ; Mongoose applique ensuite les contraintes du modèle.
 */

/** Champ obligatoire à la création, facultatif à la modification. */
const champ = (nom: string, creation: boolean): ValidationChain => (creation ? body(nom) : body(nom).optional());

const texte = (nom: string, libelle: string, max: number, creation: boolean) =>
  champ(nom, creation)
    .isString()
    .withMessage(`${libelle} : texte attendu`)
    .bail()
    .trim()
    .notEmpty()
    .withMessage(`${libelle} est obligatoire`)
    .isLength({ max })
    .withMessage(`${libelle} ne doit pas dépasser ${max} caractères`);

/* ------------------------------ Événements ------------------------------ */

const reglesEvenement = (creation: boolean) => [
  texte('titre', 'Le titre', 120, creation),
  texte('description', 'La description', 5000, creation),
  texte('lieu', 'Le lieu', 150, creation),
  champ('date', creation).isISO8601().withMessage('La date doit être au format ISO 8601 (ex : 2027-03-12T20:00:00Z)'),
  champ('capacite', creation)
    .isInt({ min: 1, max: 100000 })
    .withMessage('La capacité doit être un entier compris entre 1 et 100000'),
  champ('categorie', creation).isIn(CATEGORIES).withMessage(`Catégorie inconnue (${CATEGORIES.join(', ')})`),
  // L'association est facultative même à la création : un responsable crée toujours pour la sienne.
  body('association').optional().isMongoId().withMessage('Identifiant d’association invalide'),
  body('statut').optional().isIn(STATUTS_EVENEMENT).withMessage(`Statut inconnu (${STATUTS_EVENEMENT.join(', ')})`),
  valider,
];

export const creerEvenementRegles = reglesEvenement(true);
export const modifierEvenementRegles = reglesEvenement(false);

/* ----------------------------- Associations ----------------------------- */

const reglesAssociation = (creation: boolean) => [
  texte('nom', 'Le nom', 80, creation),
  texte('description', 'La description', 2000, creation),
  champ('contact', creation).isObject().withMessage('Le contact doit être un objet { email, telephone, siteWeb }'),
  champ('contact.email', creation).isEmail().withMessage('Email de contact invalide'),
  body('contact.telephone')
    .optional({ values: 'falsy' })
    .matches(/^[+0-9 .()-]{6,20}$/)
    .withMessage('Numéro de téléphone invalide'),
  body('contact.siteWeb')
    .optional({ values: 'falsy' })
    .isURL({ protocols: ['http', 'https'], require_protocol: true })
    .withMessage('Le site web doit commencer par http:// ou https://'),
  body('logo')
    .optional({ values: 'null' })
    .isURL({ protocols: ['http', 'https'], require_protocol: true })
    .withMessage("L'URL du logo doit commencer par http:// ou https://"),
  body('statut').optional().isIn(STATUTS_ASSOCIATION).withMessage(`Statut inconnu (${STATUTS_ASSOCIATION.join(', ')})`),
  valider,
];

export const creerAssociationRegles = reglesAssociation(true);
export const modifierAssociationRegles = reglesAssociation(false);

/* ------------------------------ Utilisateurs ------------------------------ */

const reglesUtilisateur = (creation: boolean) => [
  texte('prenom', 'Le prénom', 50, creation),
  texte('nom', 'Le nom', 50, creation),
  champ('email', creation).isEmail().withMessage('Adresse email invalide'),
  // En modification, un mot de passe vide signifie « ne pas changer » (comme dans les formulaires).
  (creation ? body('motDePasse') : body('motDePasse').optional({ values: 'falsy' }))
    .isString()
    .withMessage('Le mot de passe est obligatoire')
    .bail()
    .isLength({ min: MOT_DE_PASSE_MIN })
    .withMessage(`Le mot de passe doit contenir au moins ${MOT_DE_PASSE_MIN} caractères`)
    .matches(/(?=.*[A-Za-z])(?=.*\d)/)
    .withMessage('Le mot de passe doit contenir au moins une lettre et un chiffre'),
  body('role').optional().isIn(ROLES).withMessage(`Rôle inconnu (${ROLES.join(', ')})`),
  body('association').optional({ values: 'falsy' }).isMongoId().withMessage('Identifiant d’association invalide'),
  valider,
];

export const creerUtilisateurRegles = reglesUtilisateur(true);
export const modifierUtilisateurRegles = reglesUtilisateur(false);

/* ------------------------------ Inscriptions ------------------------------ */

export const creerInscriptionRegles = [
  body('evenement')
    .isString()
    .withMessage('Le champ « evenement » est obligatoire')
    .bail()
    .isMongoId()
    .withMessage('Identifiant d’événement invalide'),
  valider,
];
