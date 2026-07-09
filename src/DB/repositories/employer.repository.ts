import { HydratedDocument, Model } from "mongoose";
import { DbRepository } from "./db.repository";
import AppError from "../../utils/classError";
import { IEmployer } from "../models/employer.model";


export class employerRepository extends DbRepository<IEmployer> {
    constructor(protected readonly model: Model<IEmployer>) {
        super(model)
    }
    async createOneUser(data: Partial<IEmployer>): Promise<HydratedDocument<IEmployer>> {
        const user: HydratedDocument<IEmployer> = await this.model.create(data)
        if (!user) {
            throw new AppError("fail to create", 400)
        }
        return user
    }
}