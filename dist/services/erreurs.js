"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.requeteInvalide = exports.conflit = exports.interdit = exports.nonTrouve = exports.ErreurHttp = void 0;
/**
 * Erreur métier portant un code HTTP. Les services la lèvent ; le middleware d'erreurs
 * la traduit en JSON (API) ou en page / message flash (front et back-office).
 */
class ErreurHttp extends Error {
    status;
    details;
    constructor(status, message, details) {
        super(message);
        this.status = status;
        this.details = details;
        this.name = 'ErreurHttp';
    }
}
exports.ErreurHttp = ErreurHttp;
const nonTrouve = (quoi = 'Ressource') => new ErreurHttp(404, `${quoi} introuvable`);
exports.nonTrouve = nonTrouve;
const interdit = (message = "Vous n'avez pas les droits pour effectuer cette action") => new ErreurHttp(403, message);
exports.interdit = interdit;
const conflit = (message) => new ErreurHttp(409, message);
exports.conflit = conflit;
const requeteInvalide = (message, details) => new ErreurHttp(400, message, details);
exports.requeteInvalide = requeteInvalide;
//# sourceMappingURL=erreurs.js.map