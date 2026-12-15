"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.tableauDeBord = tableauDeBord;
const Association_1 = require("../../models/Association");
const Evenement_1 = require("../../models/Evenement");
const Inscription_1 = require("../../models/Inscription");
const Utilisateur_1 = require("../../models/Utilisateur");
const permissions_1 = require("../../services/permissions");
async function tableauDeBord(req, res) {
    const acteur = req.utilisateur;
    const admin = (0, permissions_1.estAdmin)(acteur);
    const filtreEvenements = admin ? {} : { association: acteur.association };
    const idsEvenements = await Evenement_1.Evenement.find(filtreEvenements).distinct('_id');
    const [nbEvenements, nbPublies, nbInscriptions, nbAssociations, nbUtilisateurs, prochains] = await Promise.all([
        Evenement_1.Evenement.countDocuments(filtreEvenements),
        Evenement_1.Evenement.countDocuments({ ...filtreEvenements, statut: 'publie' }),
        Inscription_1.Inscription.countDocuments({ evenement: { $in: idsEvenements }, statut: 'confirmee' }),
        admin ? Association_1.Association.countDocuments() : Promise.resolve(null),
        admin ? Utilisateur_1.Utilisateur.countDocuments() : Promise.resolve(null),
        Evenement_1.Evenement.find({ ...filtreEvenements, date: { $gte: new Date() } })
            .populate('association', 'nom')
            .sort({ date: 1 })
            .limit(8),
    ]);
    res.render('admin/tableau-de-bord', {
        titre: 'Tableau de bord',
        stats: { nbEvenements, nbPublies, nbInscriptions, nbAssociations, nbUtilisateurs },
        prochains,
    });
}
//# sourceMappingURL=tableauDeBordController.js.map