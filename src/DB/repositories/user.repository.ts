import { HydratedDocument, Model } from "mongoose";
import { DbRepository } from "./db.repository";
import AppError from "../../utils/classError";
import { IUser } from "../models/user.model";


export class userRepository extends DbRepository<IUser> {
    constructor(protected readonly model: Model<IUser>) {
        super(model)
    }
    async createOneUser(data: Partial<IUser>): Promise<HydratedDocument<IUser>> {
        const user: HydratedDocument<IUser> = await this.model.create(data)
        if (!user) {
            throw new AppError("fail to create", 400)
        }
        return user
    }
}