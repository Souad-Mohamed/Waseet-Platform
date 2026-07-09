import { HydratedDocument, Model } from "mongoose";
import { DbRepository } from "./db.repository";
import AppError from "../../utils/classError";
import { IUser } from "../models/user.model";
import { ISeeker } from "../models/seeker.model";


export class seekerRepository extends DbRepository<ISeeker> {
    constructor(protected readonly model: Model<ISeeker>) {
        super(model)
    }
    async createOneUser(data: Partial<ISeeker>): Promise<HydratedDocument<ISeeker>> {
        const user: HydratedDocument<ISeeker> = await this.model.create(data)
        if (!user) {
            throw new AppError("fail to create", 400)
        }
        return user
    }
}