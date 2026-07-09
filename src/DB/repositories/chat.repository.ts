import { Model } from "mongoose";
import { DbRepository } from "./db.repository";
import { IChat } from "../models/chat.model";


export class chatRepository extends DbRepository<IChat> {
    constructor(protected readonly model: Model<IChat>) {
        super(model)
    }
   
}