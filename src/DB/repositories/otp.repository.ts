import { Model } from "mongoose";
import { DbRepository } from "./db.repository";
import { IUser } from "../models/user.model";
import { IOTP } from "../models/otp.model";


export class otpRepository extends DbRepository<IOTP> {
    constructor(protected readonly model: Model<IOTP>) {
        super(model)
    }

}