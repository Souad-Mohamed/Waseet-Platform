"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.seekerJobsRepository = void 0;
const db_repository_1 = require("./db.repository");
const classError_1 = __importDefault(require("../../utils/classError"));
class seekerJobsRepository extends db_repository_1.DbRepository {
    model;
    constructor(model) {
        super(model);
        this.model = model;
    }
    async createOneUser(data) {
        const user = await this.model.create(data);
        if (!user) {
            throw new classError_1.default("fail to create", 400);
        }
        return user;
    }
}
exports.seekerJobsRepository = seekerJobsRepository;
