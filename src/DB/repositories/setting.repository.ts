import { HydratedDocument, Model } from "mongoose";
import { DbRepository } from "./db.repository";
import AppError from "../../utils/classError";
import { IUserSettings } from "../models/userSeting.model";




export class SettingRepository extends DbRepository<IUserSettings> {
    constructor(protected readonly model: Model<IUserSettings>) {
        super(model)
    }
   
}
