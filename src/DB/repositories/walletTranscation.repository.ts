import { Model } from "mongoose";
import { DbRepository } from "./db.repository";
import { IWalletTransaction } from "../models/walletTransaction.model";

export class WalletTransactionRepository extends DbRepository<IWalletTransaction> {
    constructor(protected readonly model: Model<IWalletTransaction>) {
        super(model)
    }
    async createOne(data: any, session?: any) {
  return this.model.create([data], { session });
}
   
}