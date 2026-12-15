"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.limiteurAuth = void 0;
const express_rate_limit_1 = __importDefault(require("express-rate-limit"));
const env_1 = require("../config/env");
/** Limite les tentatives de connexion/inscription par IP (anti force brute). Désactivé en test. */
exports.limiteurAuth = (0, express_rate_limit_1.default)({
    windowMs: 15 * 60 * 1000,
    limit: 20,
    standardHeaders: 'draft-8',
    legacyHeaders: false,
    skip: () => env_1.env.isTest,
    message: { erreur: 'Trop de tentatives, réessayez dans quelques minutes.' },
});
//# sourceMappingURL=limiteur.js.map