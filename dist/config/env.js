"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.env = void 0;
require("dotenv/config");
/** Configuration centralisée, lue une seule fois depuis les variables d'environnement. */
const nodeEnv = process.env.NODE_ENV ?? 'development';
const sessionSecret = process.env.SESSION_SECRET ?? '';
const jwtSecret = process.env.JWT_SECRET ?? '';
if (nodeEnv === 'production') {
    // Jamais de secret par défaut en production : on refuse de démarrer.
    if (sessionSecret.length < 32)
        throw new Error('SESSION_SECRET doit contenir au moins 32 caractères en production');
    if (jwtSecret.length < 32)
        throw new Error('JWT_SECRET doit contenir au moins 32 caractères en production');
}
exports.env = {
    nodeEnv,
    isProd: nodeEnv === 'production',
    isTest: nodeEnv === 'test',
    port: Number(process.env.PORT ?? 3000),
    mongoUri: process.env.MONGODB_URI ?? 'mongodb://127.0.0.1:27017/vie-associative',
    /** Signe le cookie de session du site (pages EJS). */
    sessionSecret: sessionSecret || 'secret-de-developpement-a-ne-pas-utiliser-en-production',
    /** Signe les jetons JWT de l'API REST. */
    jwtSecret: jwtSecret || 'jwt-de-developpement-a-ne-pas-utiliser-en-production',
    /** Durée de validité d'un jeton (bonne pratique du cours : la limiter, ex. 1 h). */
    jwtExpiration: process.env.JWT_EXPIRATION ?? '1h',
};
//# sourceMappingURL=env.js.map