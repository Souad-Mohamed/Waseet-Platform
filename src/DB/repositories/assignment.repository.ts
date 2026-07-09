import { HydratedDocument, Model } from "mongoose";
import { DbRepository } from "./db.repository";
import { IAssignment } from "../models/assignment.model";


export class assignmentRepository extends DbRepository<IAssignment> {
    constructor(protected readonly model: Model<IAssignment>) {
        super(model)
    }
}