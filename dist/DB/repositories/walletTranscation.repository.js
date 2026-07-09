"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.WalletTransactionRepository = void 0;
const db_repository_1 = require("./db.repository");
class WalletTransactionRepository extends db_repository_1.DbRepository {
    model;
    constructor(model) {
        super(model);
        this.model = model;
    }
    async createOne(data, session) {
        return this.model.create([data], { session });
    }
}
exports.WalletTransactionRepository = WalletTransactionRepository;
