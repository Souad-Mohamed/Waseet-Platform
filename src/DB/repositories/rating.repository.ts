import { Model, ClientSession } from "mongoose";
import { DbRepository } from "./db.repository";
import { IRating } from "../models/rating.model";

export class RatingRepository extends DbRepository<IRating> {
  constructor(protected readonly model: Model<IRating>) {
    super(model);
  }

  // 🔥 NEW SAFE METHOD (بدون override create)
  async createWithSession(
    data: Partial<IRating>,
    session?: ClientSession
  ) {
    return this.model.create([data], { session }).then(res => res[0]);
  }
}