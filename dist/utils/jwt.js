"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.signerJeton = signerJeton;
exports.verifierJeton = verifierJeton;
exports.extraireJeton = extraireJeton;
const jsonwebtoken_1 = __importDefault(require("jsonwebtoken"));
const env_1 = require("../config/env");
const erreurs_1 = require("../services/erreurs");
function signerJeton(utilisateur) {
    const charge = { sub: String(utilisateur._id), email: utilisateur.email, role: utilisateur.role };
    return jsonwebtoken_1.default.sign(charge, env_1.env.jwtSecret, {
        algorithm: 'HS256',
        expiresIn: env_1.env.jwtExpiration,
    });
}
/** Vérifie signature et expiration. Lève une ErreurHttp 401 (message sobre) si le jeton n'est pas valide. */
function verifierJeton(jeton) {
    try {
        // On impose l'algorithme attendu : refuse les jetons « alg: none » ou signés autrement.
        const charge = jsonwebtoken_1.default.verify(jeton, env_1.env.jwtSecret, { algorithms: ['HS256'] });
        if (typeof charge === 'string' || typeof charge.sub !== 'string')
            throw new Error('charge inattendue');
        return charge;
    }
    catch (err) {
        if (err instanceof jsonwebtoken_1.default.TokenExpiredError)
            throw new erreurs_1.ErreurHttp(401, 'Jeton expiré : reconnectez-vous');
        throw new erreurs_1.ErreurHttp(401, 'Jeton invalide');
    }
}
/** Extrait le jeton d'un en-tête « Authorization: Bearer <jeton> » (undefined si absent ou mal formé). */
function extraireJeton(entete) {
    const correspondance = entete?.match(/^Bearer\s+(\S+)$/i);
    return correspondance?.[1];
}
//# sourceMappingURL=jwt.js.map