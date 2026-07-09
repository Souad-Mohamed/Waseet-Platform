import { HydratedDocument, Model } from "mongoose";
import { DbRepository } from "./db.repository";
import AppError from "../../utils/classError";
import { IWallet } from "../models/wallet.model";





export class WalletRepository extends DbRepository<IWallet> {
    constructor(protected readonly model: Model<IWallet>) {
        super(model)
    }
   
}
