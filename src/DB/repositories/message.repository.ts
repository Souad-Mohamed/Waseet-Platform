import { Model } from "mongoose";
import { DbRepository } from "./db.repository";
import { IMessage } from "../models/message.model";


export class MessageRepository extends DbRepository<IMessage> {
    constructor(protected readonly model: Model<IMessage>) {
        super(model)
    }
}