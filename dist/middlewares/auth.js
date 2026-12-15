"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.exigerAdmin = exports.exigerBackOffice = void 0;
exports.authentifierJwt = authentifierJwt;
exports.chargerUtilisateur = chargerUtilisateur;
exports.exigerConnexion = exigerConnexion;
const Utilisateur_1 = require("../models/Utilisateur");
const Association_1 = require("../models/Association");
const permissions_1 = require("../services/permissions");
const erreurs_1 = require("../services/erreurs");
const jwt_1 = require("../utils/jwt");
const estApi = (req) => req.originalUrl.startsWith('/api');
/**
 * API REST (stateless) : identifie l'utilisateur grâce au jeton JWT de l'en-tête
 *   Authorization: Bearer <jeton>
 * Pas d'en-tête => visiteur anonyme (les routes publiques restent accessibles ; les routes protégées
 * sont refusées par exigerConnexion). En-tête présent mais jeton invalide ou expiré => 401.
 * Comme pour le site, l'utilisateur est rechargé depuis la base : un compte supprimé ou un rôle
 * modifié prend effet immédiatement, sans attendre l'expiration du jeton.
 */
async function authentifierJwt(req, _res, next) {
    req.utilisateur = null;
    const entete = req.headers.authorization;
    if (entete === undefined)
        return next();
    const jeton = (0, jwt_1.extraireJeton)(entete);
    if (!jeton)
        return next(new erreurs_1.ErreurHttp(401, 'Jeton invalide'));
    const charge = (0, jwt_1.verifierJeton)(jeton); // lève une 401 si signature/expiration invalide
    const utilisateur = await Utilisateur_1.Utilisateur.findById(charge.sub);
    if (!utilisateur)
        return next(new erreurs_1.ErreurHttp(401, 'Jeton invalide'));
    req.utilisateur = utilisateur;
    next();
}
/**
 * Site (pages EJS) : identifie l'utilisateur grâce à la session (cookie HttpOnly).
 * Recharge l'utilisateur depuis la base à chaque requête : un changement de rôle
 * ou une suppression de compte prend effet immédiatement, sans attendre la reconnexion.
 */
async function chargerUtilisateur(req, res, next) {
    req.utilisateur = null;
    const id = req.session.utilisateurId;
    if (id) {
        req.utilisateur = await Utilisateur_1.Utilisateur.findById(id);
        if (!req.utilisateur)
            delete req.session.utilisateurId; // compte supprimé entre-temps
    }
    // Nom de l'association gérée, pour l'afficher dans les en-têtes (responsables uniquement).
    const associationId = req.utilisateur?.association;
    res.locals.nomAssociation = associationId ? (await Association_1.Association.findById(associationId).select('nom'))?.nom : null;
    res.locals.utilisateur = req.utilisateur;
    res.locals.estAdmin = (0, permissions_1.estAdmin)(req.utilisateur);
    res.locals.accedeAuBackOffice = (0, permissions_1.accedeAuBackOffice)(req.utilisateur);
    next();
}
/** Bloque les visiteurs non connectés (redirection vers /connexion ou 401 JSON). */
function exigerConnexion(req, res, next) {
    if (req.utilisateur)
        return next();
    if (estApi(req))
        return next(new erreurs_1.ErreurHttp(401, 'Authentification requise'));
    if (req.method === 'GET')
        req.session.retour = req.originalUrl;
    req.session.flash = [...(req.session.flash ?? []), { type: 'info', message: 'Connectez-vous pour continuer.' }];
    res.redirect('/connexion');
}
/** Fabrique un garde-fou de rôle (à placer APRÈS exigerConnexion). */
function exiger(condition, message) {
    return (req, _res, next) => {
        next(condition(req) ? undefined : new erreurs_1.ErreurHttp(403, message));
    };
}
exports.exigerBackOffice = exiger((req) => (0, permissions_1.accedeAuBackOffice)(req.utilisateur), 'Le back-office est réservé aux responsables associatifs et aux administrateurs');
exports.exigerAdmin = exiger((req) => (0, permissions_1.estAdmin)(req.utilisateur), 'Action réservée aux administrateurs');
//# sourceMappingURL=auth.js.map