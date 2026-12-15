"use strict";
var __createBinding = (this && this.__createBinding) || (Object.create ? (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    var desc = Object.getOwnPropertyDescriptor(m, k);
    if (!desc || ("get" in desc ? !m.__esModule : desc.writable || desc.configurable)) {
      desc = { enumerable: true, get: function() { return m[k]; } };
    }
    Object.defineProperty(o, k2, desc);
}) : (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    o[k2] = m[k];
}));
var __setModuleDefault = (this && this.__setModuleDefault) || (Object.create ? (function(o, v) {
    Object.defineProperty(o, "default", { enumerable: true, value: v });
}) : function(o, v) {
    o["default"] = v;
});
var __importStar = (this && this.__importStar) || (function () {
    var ownKeys = function(o) {
        ownKeys = Object.getOwnPropertyNames || function (o) {
            var ar = [];
            for (var k in o) if (Object.prototype.hasOwnProperty.call(o, k)) ar[ar.length] = k;
            return ar;
        };
        return ownKeys(o);
    };
    return function (mod) {
        if (mod && mod.__esModule) return mod;
        var result = {};
        if (mod != null) for (var k = ownKeys(mod), i = 0; i < k.length; i++) if (k[i] !== "default") __createBinding(result, mod, k[i]);
        __setModuleDefault(result, mod);
        return result;
    };
})();
Object.defineProperty(exports, "__esModule", { value: true });
exports.afficherInscription = afficherInscription;
exports.inscrire = inscrire;
exports.afficherConnexion = afficherConnexion;
exports.connecter = connecter;
exports.deconnecter = deconnecter;
exports.afficherProfil = afficherProfil;
exports.modifierProfil = modifierProfil;
const utilisateurs = __importStar(require("../../services/utilisateurService"));
const outils_1 = require("../../utils/outils");
const session_1 = require("../../utils/session");
const erreurs_1 = require("../../services/erreurs");
const valeursSansMotDePasse = (req) => (0, outils_1.choisir)(req.body ?? {}, ['prenom', 'nom', 'email']);
function afficherInscription(req, res) {
    if (req.utilisateur)
        return res.redirect('/');
    res.render('public/inscription', { titre: 'Créer un compte', valeurs: {}, erreurs: {} });
}
async function inscrire(req, res) {
    try {
        const utilisateur = await utilisateurs.inscrire(req.body ?? {});
        await (0, session_1.ouvrirSession)(req, String(utilisateur._id));
        res.flash('succes', `Bienvenue ${utilisateur.prenom} ! Votre compte a été créé.`);
        res.redirect('/evenements');
    }
    catch (err) {
        const e = (0, outils_1.normaliserErreur)(err);
        if (e.status >= 500)
            throw err;
        res.status(e.status).render('public/inscription', {
            titre: 'Créer un compte',
            valeurs: valeursSansMotDePasse(req),
            erreurs: e.details ?? { general: e.message },
        });
    }
}
function afficherConnexion(req, res) {
    if (req.utilisateur)
        return res.redirect('/');
    res.render('public/connexion', { titre: 'Connexion', valeurs: {}, erreurs: {} });
}
async function connecter(req, res) {
    const valeurs = { email: req.body?.email ?? '' };
    try {
        const utilisateur = await utilisateurs.authentifier(req.body?.email, req.body?.motDePasse);
        const retour = await (0, session_1.ouvrirSession)(req, String(utilisateur._id));
        res.flash('succes', `Bonjour ${utilisateur.prenom} !`);
        res.redirect((0, session_1.cheminInterne)(retour, utilisateur.role === 'etudiant' ? '/' : '/admin'));
    }
    catch (err) {
        if (!(err instanceof erreurs_1.ErreurHttp) || err.status !== 401)
            throw err;
        res.status(401).render('public/connexion', { titre: 'Connexion', valeurs, erreurs: { general: err.message } });
    }
}
async function deconnecter(req, res) {
    await (0, session_1.fermerSession)(req);
    res.clearCookie('vie-asso.sid');
    res.redirect('/');
}
function afficherProfil(req, res) {
    const u = req.utilisateur;
    res.render('public/profil', {
        titre: 'Mon profil',
        valeurs: { prenom: u.prenom, nom: u.nom, email: u.email },
        erreurs: {},
    });
}
async function modifierProfil(req, res) {
    try {
        const donnees = (0, outils_1.choisir)(req.body ?? {}, ['prenom', 'nom', 'email', 'motDePasse']);
        await utilisateurs.modifier(req.utilisateur, String(req.utilisateur._id), donnees);
        res.flash('succes', 'Profil mis à jour.');
        res.redirect('/profil');
    }
    catch (err) {
        const e = (0, outils_1.normaliserErreur)(err);
        if (e.status >= 500)
            throw err;
        res.status(e.status).render('public/profil', {
            titre: 'Mon profil',
            valeurs: valeursSansMotDePasse(req),
            erreurs: e.details ?? { general: e.message },
        });
    }
}
//# sourceMappingURL=authController.js.map