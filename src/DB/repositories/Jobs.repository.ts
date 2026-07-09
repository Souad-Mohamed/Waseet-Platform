import { HydratedDocument, Model } from "mongoose";
import { DbRepository } from "./db.repository";
import AppError from "../../utils/classError";
import { IUser } from "../models/user.model";
import { ISeekerJobs } from "../models/seekerJobs.model";
import { IJobs } from "../models/jobs.model";




export class JobsRepository extends DbRepository<IJobs> {
    constructor(protected readonly model: Model<IJobs>) {
        super(model)
    }
    async createOneUser(data: Partial<IJobs>): Promise<HydratedDocument<IJobs>> {
        const user: HydratedDocument<IJobs> = await this.model.create(data)
        if (!user) {
            throw new AppError("fail to create", 400)
        }
        return user
    }
    async bulkWrite(ops: any[]) {
        return await this.model.bulkWrite(ops)
    }   
}
