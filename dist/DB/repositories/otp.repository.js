"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.otpRepository = void 0;
const db_repository_1 = require("./db.repository");
class otpRepository extends db_repository_1.DbRepository {
    model;
    constructor(model) {
        super(model);
        this.model = model;
    }
}
exports.otpRepository = otpRepository;
