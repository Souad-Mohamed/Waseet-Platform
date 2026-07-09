import { Model } from "mongoose";
import { DbRepository } from "./db.repository";
import { IMessageMedia } from "../models/messageMedia.model";


export class MessageMediaRepository extends DbRepository<IMessageMedia> {
    constructor(protected readonly model: Model<IMessageMedia>) {
        super(model)
    }
}