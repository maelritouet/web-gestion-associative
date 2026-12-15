"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.demarrer = demarrer;
const mongoose_1 = __importDefault(require("mongoose"));
const connect_mongo_1 = __importDefault(require("connect-mongo"));
const env_1 = require("./config/env");
const database_1 = require("./config/database");
const app_1 = require("./app");
/** Démarre le serveur : connexion MongoDB, sessions persistées en base, écoute HTTP. */
async function demarrer(uri = env_1.env.mongoUri, port = env_1.env.port) {
    await (0, database_1.connecterBase)(uri);
    console.log(`MongoDB connecté (${mongoose_1.default.connection.name})`);
    const sessionStore = connect_mongo_1.default.create({
        client: mongoose_1.default.connection.getClient(),
        collectionName: 'sessions',
        ttl: 60 * 60 * 24 * 7,
    });
    const app = (0, app_1.creerApp)({ sessionStore });
    const serveur = app.listen(port, () => console.log(`Serveur démarré sur http://localhost:${port}`));
    const arreter = async () => {
        serveur.close();
        await mongoose_1.default.disconnect();
        process.exit(0);
    };
    process.on('SIGINT', arreter);
    process.on('SIGTERM', arreter);
    return serveur;
}
if (require.main === module) {
    demarrer().catch((err) => {
        console.error('Impossible de démarrer le serveur :', err.message);
        process.exit(1);
    });
}
//# sourceMappingURL=server.js.map