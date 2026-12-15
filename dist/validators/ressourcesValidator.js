"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.creerInscriptionRegles = exports.modifierUtilisateurRegles = exports.creerUtilisateurRegles = exports.modifierAssociationRegles = exports.creerAssociationRegles = exports.modifierEvenementRegles = exports.creerEvenementRegles = void 0;
const express_validator_1 = require("express-validator");
const Evenement_1 = require("../models/Evenement");
const Association_1 = require("../models/Association");
const Utilisateur_1 = require("../models/Utilisateur");
const valider_1 = require("./valider");
/**
 * Règles de validation des ressources de l'API (création = champs obligatoires,
 * modification PATCH = mêmes règles mais champs facultatifs).
 * Elles vérifient le type et le format ; Mongoose applique ensuite les contraintes du modèle.
 */
/** Champ obligatoire à la création, facultatif à la modification. */
const champ = (nom, creation) => (creation ? (0, express_validator_1.body)(nom) : (0, express_validator_1.body)(nom).optional());
const texte = (nom, libelle, max, creation) => champ(nom, creation)
    .isString()
    .withMessage(`${libelle} : texte attendu`)
    .bail()
    .trim()
    .notEmpty()
    .withMessage(`${libelle} est obligatoire`)
    .isLength({ max })
    .withMessage(`${libelle} ne doit pas dépasser ${max} caractères`);
/* ------------------------------ Événements ------------------------------ */
const reglesEvenement = (creation) => [
    texte('titre', 'Le titre', 120, creation),
    texte('description', 'La description', 5000, creation),
    texte('lieu', 'Le lieu', 150, creation),
    champ('date', creation).isISO8601().withMessage('La date doit être au format ISO 8601 (ex : 2027-03-12T20:00:00Z)'),
    champ('capacite', creation)
        .isInt({ min: 1, max: 100000 })
        .withMessage('La capacité doit être un entier compris entre 1 et 100000'),
    champ('categorie', creation).isIn(Evenement_1.CATEGORIES).withMessage(`Catégorie inconnue (${Evenement_1.CATEGORIES.join(', ')})`),
    // L'association est facultative même à la création : un responsable crée toujours pour la sienne.
    (0, express_validator_1.body)('association').optional().isMongoId().withMessage('Identifiant d’association invalide'),
    (0, express_validator_1.body)('statut').optional().isIn(Evenement_1.STATUTS_EVENEMENT).withMessage(`Statut inconnu (${Evenement_1.STATUTS_EVENEMENT.join(', ')})`),
    valider_1.valider,
];
exports.creerEvenementRegles = reglesEvenement(true);
exports.modifierEvenementRegles = reglesEvenement(false);
/* ----------------------------- Associations ----------------------------- */
const reglesAssociation = (creation) => [
    texte('nom', 'Le nom', 80, creation),
    texte('description', 'La description', 2000, creation),
    champ('contact', creation).isObject().withMessage('Le contact doit être un objet { email, telephone, siteWeb }'),
    champ('contact.email', creation).isEmail().withMessage('Email de contact invalide'),
    (0, express_validator_1.body)('contact.telephone')
        .optional({ values: 'falsy' })
        .matches(/^[+0-9 .()-]{6,20}$/)
        .withMessage('Numéro de téléphone invalide'),
    (0, express_validator_1.body)('contact.siteWeb')
        .optional({ values: 'falsy' })
        .isURL({ protocols: ['http', 'https'], require_protocol: true })
        .withMessage('Le site web doit commencer par http:// ou https://'),
    (0, express_validator_1.body)('logo')
        .optional({ values: 'null' })
        .isURL({ protocols: ['http', 'https'], require_protocol: true })
        .withMessage("L'URL du logo doit commencer par http:// ou https://"),
    (0, express_validator_1.body)('statut').optional().isIn(Association_1.STATUTS_ASSOCIATION).withMessage(`Statut inconnu (${Association_1.STATUTS_ASSOCIATION.join(', ')})`),
    valider_1.valider,
];
exports.creerAssociationRegles = reglesAssociation(true);
exports.modifierAssociationRegles = reglesAssociation(false);
/* ------------------------------ Utilisateurs ------------------------------ */
const reglesUtilisateur = (creation) => [
    texte('prenom', 'Le prénom', 50, creation),
    texte('nom', 'Le nom', 50, creation),
    champ('email', creation).isEmail().withMessage('Adresse email invalide'),
    // En modification, un mot de passe vide signifie « ne pas changer » (comme dans les formulaires).
    (creation ? (0, express_validator_1.body)('motDePasse') : (0, express_validator_1.body)('motDePasse').optional({ values: 'falsy' }))
        .isString()
        .withMessage('Le mot de passe est obligatoire')
        .bail()
        .isLength({ min: Utilisateur_1.MOT_DE_PASSE_MIN })
        .withMessage(`Le mot de passe doit contenir au moins ${Utilisateur_1.MOT_DE_PASSE_MIN} caractères`)
        .matches(/(?=.*[A-Za-z])(?=.*\d)/)
        .withMessage('Le mot de passe doit contenir au moins une lettre et un chiffre'),
    (0, express_validator_1.body)('role').optional().isIn(Utilisateur_1.ROLES).withMessage(`Rôle inconnu (${Utilisateur_1.ROLES.join(', ')})`),
    (0, express_validator_1.body)('association').optional({ values: 'falsy' }).isMongoId().withMessage('Identifiant d’association invalide'),
    valider_1.valider,
];
exports.creerUtilisateurRegles = reglesUtilisateur(true);
exports.modifierUtilisateurRegles = reglesUtilisateur(false);
/* ------------------------------ Inscriptions ------------------------------ */
exports.creerInscriptionRegles = [
    (0, express_validator_1.body)('evenement')
        .isString()
        .withMessage('Le champ « evenement » est obligatoire')
        .bail()
        .isMongoId()
        .withMessage('Identifiant d’événement invalide'),
    valider_1.valider,
];
//# sourceMappingURL=ressourcesValidator.js.map