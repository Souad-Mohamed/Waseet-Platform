import { HydratedDocument, Model } from "mongoose";
import { DbRepository } from "./db.repository";
import AppError from "../../utils/classError";
import { IOffer } from "../models/offers.model";


export class offerRepository extends DbRepository<IOffer> {
    constructor(protected readonly model: Model<IOffer>) {
        super(model)
    }
    async createOneOffer(data: Partial<IOffer>): Promise<HydratedDocument<IOffer>> {
        const offer: HydratedDocument<IOffer> = await this.model.create(data)
        if (!offer) {
            throw new AppError("fail to create", 400)
        }
        return offer
    }
}