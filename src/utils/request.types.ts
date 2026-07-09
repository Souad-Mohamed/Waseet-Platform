import { HydratedDocument } from "mongoose"
import { JwtPayload } from "jsonwebtoken"
import { IUser } from "../DB/models/user.model"

declare module "express-serve-static-core" {
    interface Request {
        user?: HydratedDocument<IUser>,
        decoded?: JwtPayload
    }
}
