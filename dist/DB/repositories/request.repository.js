"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.requestRepository = void 0;
const db_repository_1 = require("./db.repository");
const classError_1 = __importDefault(require("../../utils/classError"));
class requestRepository extends db_repository_1.DbRepository {
    model;
    constructor(model) {
        super(model);
        this.model = model;
    }
    async createOneRequest(data) {
        const request = await this.model.create(data);
        if (!request) {
            throw new classError_1.default("fail to create", 400);
        }
        return request;
    }
}
exports.requestRepository = requestRepository;
