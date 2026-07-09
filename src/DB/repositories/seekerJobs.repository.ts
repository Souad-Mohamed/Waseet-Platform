import { HydratedDocument, Model } from "mongoose";
import { DbRepository } from "./db.repository";
import AppError from "../../utils/classError";
import { IUser } from "../models/user.model";
import { ISeekerJobs } from "../models/seekerJobs.model";




export class seekerJobsRepository extends DbRepository<ISeekerJobs> {
    constructor(protected readonly model: Model<ISeekerJobs>) {
        super(model)
    }
    async createOneUser(data: Partial<ISeekerJobs>): Promise<HydratedDocument<ISeekerJobs>> {
        const user: HydratedDocument<ISeekerJobs> = await this.model.create(data)
        if (!user) {
            throw new AppError("fail to create", 400)
        }
        return user
    }
}