import { Router } from "express"
import PS from "./payment.service"
import { Authentication } from "../../middleware/Authentication"

const paymentRouter = Router()
paymentRouter.post("/initiate", Authentication(), PS.initiatePayment)
paymentRouter.post("/initiate-seeker", Authentication(), PS.seekerTopUp)
paymentRouter.post("/webhook", PS.paymobWebhook)



export default paymentRouter