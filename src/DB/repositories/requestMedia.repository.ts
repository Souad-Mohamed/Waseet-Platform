import { HydratedDocument, Model } from "mongoose";
import { DbRepository } from "./db.repository";
import AppError from "../../utils/classError";
import { IRequestMedia } from "../models/requestMedia.model";


export class requestMediaRepository extends DbRepository<IRequestMedia> {
    constructor(protected readonly model: Model<IRequestMedia>) {
        super(model)
    }
    async createOneRequestMedia(data: Partial<IRequestMedia>): Promise<HydratedDocument<IRequestMedia>> {
        const requestMedia: HydratedDocument<IRequestMedia> = await this.model.create(data)
        if (!requestMedia) {
            throw new AppError("fail to create", 400)
        }
        return requestMedia
    }
}