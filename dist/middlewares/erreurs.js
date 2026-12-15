"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.routeIntrouvable = routeIntrouvable;
exports.gestionnaireErreurs = gestionnaireErreurs;
const erreurs_1 = require("../services/erreurs");
const outils_1 = require("../utils/outils");
const env_1 = require("../config/env");
/** 404 pour toute route non déclarée. */
function routeIntrouvable(_req, _res, next) {
    next(new erreurs_1.ErreurHttp(404, 'Page introuvable'));
}
/**
 * Gestionnaire d'erreurs unique (Express 5 y transmet aussi les erreurs des fonctions async).
 * - /api/*  : réponse JSON { erreur, details }
 * - sinon   : page d'erreur HTML
 */
function gestionnaireErreurs(err, req, res, _next) {
    let erreur;
    if (err?.type === 'entity.parse.failed') {
        erreur = new erreurs_1.ErreurHttp(400, 'Corps JSON mal formé');
    }
    else {
        erreur = (0, outils_1.normaliserErreur)(err);
    }
    if (erreur.status >= 500 && !env_1.env.isTest)
        console.error(err);
    res.status(erreur.status);
    if (req.originalUrl.startsWith('/api')) {
        res.json({ erreur: erreur.message, ...(erreur.details ? { details: erreur.details } : {}) });
        return;
    }
    res.render('erreur', { titre: `Erreur ${erreur.status}`, status: erreur.status, message: erreur.message });
}
//# sourceMappingURL=erreurs.js.map