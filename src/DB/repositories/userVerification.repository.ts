import { HydratedDocument, Model } from "mongoose";
import { DbRepository } from "./db.repository";
import AppError from "../../utils/classError";
import { IUserVerification } from "../models/userVerification.model";


export class userVerificationRepository extends DbRepository<IUserVerification> {
    constructor(protected readonly model: Model<IUserVerification>) {
        super(model)
    }
}