import { HydratedDocument, Model } from "mongoose";
import { DbRepository } from "./db.repository";
import AppError from "../../utils/classError";
import { IUser } from "../models/user.model";
import { IChatbotSession } from "../models/chatbot.model";


export class chatbotRepository extends DbRepository<IChatbotSession> {
    constructor(protected readonly model: Model<IChatbotSession>) {
        super(model)
    }
   
}