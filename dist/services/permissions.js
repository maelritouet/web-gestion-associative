"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.accedeAuBackOffice = exports.estAdmin = void 0;
exports.peutGererAssociation = peutGererAssociation;
exports.peutAccederAuCompte = peutAccederAuCompte;
exports.peutGererInscription = peutGererInscription;
const memeId = (a, b) => Boolean(a && b && String(a) === String(b));
const estAdmin = (acteur) => acteur?.role === 'admin';
exports.estAdmin = estAdmin;
const accedeAuBackOffice = (acteur) => acteur?.role === 'admin' || acteur?.role === 'responsable';
exports.accedeAuBackOffice = accedeAuBackOffice;
/**
 * Gérer une association et tout ce qui lui appartient (fiche, événements, liste des inscrits) :
 * l'admin, ou le responsable de CETTE association.
 */
function peutGererAssociation(acteur, associationId) {
    if (!acteur)
        return false;
    if (acteur.role === 'admin')
        return true;
    return acteur.role === 'responsable' && memeId(acteur.association, associationId);
}
/** Consulter / modifier un compte : soi-même ou un admin. */
function peutAccederAuCompte(acteur, utilisateurId) {
    if (!acteur)
        return false;
    return acteur.role === 'admin' || memeId(acteur._id, utilisateurId);
}
/**
 * Agir sur une inscription : son propriétaire, ou un gestionnaire de l'association
 * organisatrice de l'événement concerné.
 */
function peutGererInscription(acteur, inscription, associationOrganisatrice) {
    if (!acteur)
        return false;
    return memeId(acteur._id, inscription.utilisateur) || peutGererAssociation(acteur, associationOrganisatrice);
}
//# sourceMappingURL=permissions.js.map