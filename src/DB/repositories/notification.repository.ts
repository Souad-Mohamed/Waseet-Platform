import { Model } from "mongoose";
import { DbRepository } from "./db.repository";
import { INotification } from "../models/notification.model ";



export class notificationRepository extends DbRepository<INotification> {
    constructor(protected readonly model: Model<INotification>) {
        super(model)
    }
   
}