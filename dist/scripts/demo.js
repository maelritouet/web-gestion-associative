"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const mongodb_memory_server_1 = require("mongodb-memory-server");
const server_1 = require("../server");
const donneesDemo_1 = require("./donneesDemo");
const env_1 = require("../config/env");
/**
 * npm run demo : lance l'application SANS installer MongoDB.
 * Une base MongoDB temporaire (en mémoire) est créée, remplie, puis détruite à l'arrêt.
 */
async function main() {
    console.log('Démarrage d’une base MongoDB en mémoire (premier lancement : téléchargement ~120 Mo)…');
    const mongo = await mongodb_memory_server_1.MongoMemoryServer.create();
    await (0, server_1.demarrer)(mongo.getUri('vie-associative-demo'), env_1.env.port);
    await (0, donneesDemo_1.remplirBase)();
    console.log(`\nDonnées de démonstration chargées. Mot de passe de tous les comptes : ${donneesDemo_1.MOT_DE_PASSE_DEMO}`);
    console.log('  admin@isen.example      administrateur');
    console.log('  bde@isen.example        responsable du BDE');
    console.log('  sport@isen.example      responsable du Bureau des sports');
    console.log('  etudiant@isen.example   étudiant\n');
    process.on('exit', () => void mongo.stop());
}
main().catch((err) => {
    console.error(err);
    process.exit(1);
});
//# sourceMappingURL=demo.js.map