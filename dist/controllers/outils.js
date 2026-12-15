"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.traiterFormulaire = traiterFormulaire;
exports.traiterAction = traiterAction;
const outils_1 = require("../utils/outils");
const session_1 = require("../utils/session");
/** Erreurs à laisser au gestionnaire global (page d'erreur) : droits refusés et pannes serveur. */
const estGrave = (status) => status === 403 || status >= 500;
/**
 * Exécute une action de formulaire :
 * - succès  : message flash + redirection (pattern Post/Redirect/Get, évite la double soumission) ;
 * - erreur de validation (4xx) : on ré-affiche le formulaire avec les erreurs par champ ;
 * - erreur de droits ou serveur : remontée au gestionnaire d'erreurs global.
 */
async function traiterFormulaire(res, action, reafficher) {
    try {
        const { message, redirection } = await action();
        res.flash('succes', message);
        res.redirect(redirection);
    }
    catch (err) {
        const e = (0, outils_1.normaliserErreur)(err);
        if (estGrave(e.status) || e.status === 404)
            throw err;
        await reafficher(e.details ?? { general: e.message }, e.status);
    }
}
/**
 * Pour les actions sans formulaire (boutons) : le résultat ou l'erreur métier (complet, déjà inscrit…)
 * devient un message flash, puis on revient sur la page indiquée par le champ caché « retour » (s'il est interne).
 */
async function traiterAction(req, res, retour, action) {
    try {
        res.flash('succes', await action());
    }
    catch (err) {
        const e = (0, outils_1.normaliserErreur)(err);
        if (estGrave(e.status))
            throw err;
        res.flash('erreur', e.message);
    }
    res.redirect((0, session_1.cheminInterne)(req.body?.retour, retour));
}
//# sourceMappingURL=outils.js.map