import { HydratedDocument, Model } from "mongoose";
import { DbRepository } from "./db.repository";
import AppError from "../../utils/classError";
import { ISubscriptionPlan } from "../models/subscriptionPlan.model";




export class SubscriptionPlanRepository extends DbRepository<ISubscriptionPlan> {
    constructor(protected readonly model: Model<ISubscriptionPlan>) {
        super(model)
    }
   
}
