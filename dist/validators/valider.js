"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.valider = valider;
const express_validator_1 = require("express-validator");
const erreurs_1 = require("../services/erreurs");
/**
 * Dernière étape d'une chaîne de règles express-validator : si au moins une règle échoue,
 * on répond 400 au même format que toutes les autres erreurs de l'API
 *   { erreur: "...", details: { champ: "message" } }
 * (une seule erreur par champ, la première).
 */
function valider(req, _res, next) {
    const resultat = (0, express_validator_1.validationResult)(req);
    if (resultat.isEmpty())
        return next();
    const details = {};
    for (const erreur of resultat.array({ onlyFirstError: true })) {
        if (erreur.type === 'field')
            details[erreur.path] = String(erreur.msg);
    }
    next(new erreurs_1.ErreurHttp(400, 'Certaines données sont invalides', details));
}
//# sourceMappingURL=valider.js.map