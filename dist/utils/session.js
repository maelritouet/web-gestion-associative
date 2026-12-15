"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.ouvrirSession = ouvrirSession;
exports.fermerSession = fermerSession;
exports.cheminInterne = cheminInterne;
/**
 * Connecte l'utilisateur en RÉGÉNÉRANT l'identifiant de session :
 * protège contre la fixation de session (un attaquant qui aurait imposé un id avant la connexion).
 */
function ouvrirSession(req, utilisateurId) {
    const retour = req.session.retour;
    return new Promise((resolve, reject) => {
        req.session.regenerate((err) => {
            if (err)
                return reject(err);
            req.session.utilisateurId = utilisateurId;
            req.session.save((e) => (e ? reject(e) : resolve(retour)));
        });
    });
}
function fermerSession(req) {
    return new Promise((resolve, reject) => {
        req.session.destroy((err) => (err ? reject(err) : resolve()));
    });
}
/** N'accepte qu'un chemin interne comme destination de redirection (évite les "open redirects"). */
function cheminInterne(cible, defaut = '/') {
    return typeof cible === 'string' && cible.startsWith('/') && !cible.startsWith('//') && !cible.includes('\\')
        ? cible
        : defaut;
}
//# sourceMappingURL=session.js.map