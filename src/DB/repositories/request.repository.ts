import { HydratedDocument, Model } from "mongoose";
import { DbRepository } from "./db.repository";
import AppError from "../../utils/classError";
import { IRequest } from "../models/request.model";


export class requestRepository extends DbRepository<IRequest> {
    constructor(protected readonly model: Model<IRequest>) {
        super(model)
    }
    async createOneRequest(data: Partial<IRequest>): Promise<HydratedDocument<IRequest>> {
        const request: HydratedDocument<IRequest> = await this.model.create(data)
        if (!request) {
            throw new AppError("fail to create", 400)
        }
        return request
    }
}