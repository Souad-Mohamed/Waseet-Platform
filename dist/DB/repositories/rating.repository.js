"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.RatingRepository = void 0;
const db_repository_1 = require("./db.repository");
class RatingRepository extends db_repository_1.DbRepository {
    model;
    constructor(model) {
        super(model);
        this.model = model;
    }
    async createWithSession(data, session) {
        return this.model.create([data], { session }).then(res => res[0]);
    }
}
exports.RatingRepository = RatingRepository;
