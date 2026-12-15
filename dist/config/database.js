"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.connecterBase = connecterBase;
exports.deconnecterBase = deconnecterBase;
const mongoose_1 = __importDefault(require("mongoose"));
/** Ouvre la connexion Mongoose et s'assure que les index (unicité, etc.) existent. */
async function connecterBase(uri) {
    const connexion = await mongoose_1.default.connect(uri);
    // Les index uniques portent des règles métier (ex : pas de double inscription) :
    // on attend leur création avant d'accepter des requêtes.
    await Promise.all(Object.values(mongoose_1.default.models).map((modele) => modele.syncIndexes()));
    return connexion;
}
async function deconnecterBase() {
    await mongoose_1.default.disconnect();
}
//# sourceMappingURL=database.js.map