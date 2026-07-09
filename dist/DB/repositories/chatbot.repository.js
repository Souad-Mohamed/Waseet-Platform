"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.chatbotRepository = void 0;
const db_repository_1 = require("./db.repository");
class chatbotRepository extends db_repository_1.DbRepository {
    model;
    constructor(model) {
        super(model);
        this.model = model;
    }
}
exports.chatbotRepository = chatbotRepository;
