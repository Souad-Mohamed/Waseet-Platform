import { HydratedDocument, Model } from "mongoose";
import { DbRepository } from "./db.repository";
import AppError from "../../utils/classError";
import { IPaymentOrder } from "../models/paymentOrder.model";





export class PaymentRepository extends DbRepository<IPaymentOrder> {
    constructor(protected readonly model: Model<IPaymentOrder>) {
        super(model)
    }
   
}
