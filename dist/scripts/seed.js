"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const env_1 = require("../config/env");
const database_1 = require("../config/database");
const donneesDemo_1 = require("./donneesDemo");
/** npm run seed : (ré)initialise la base MONGODB_URI avec les données de démonstration. */
async function main() {
    await (0, database_1.connecterBase)(env_1.env.mongoUri);
    console.log(`Remplissage de ${env_1.env.mongoUri} …`);
    await (0, donneesDemo_1.remplirBase)();
    console.log('Base initialisée. Comptes (mot de passe « %s ») :', donneesDemo_1.MOT_DE_PASSE_DEMO);
    console.log('  admin@isen.example (admin), bde@isen.example / sport@isen.example (responsables), etudiant@isen.example');
    await (0, database_1.deconnecterBase)();
}
main().catch(async (err) => {
    console.error(err);
    await (0, database_1.deconnecterBase)();
    process.exit(1);
});
//# sourceMappingURL=seed.js.map