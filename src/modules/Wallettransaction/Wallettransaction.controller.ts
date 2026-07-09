import { Router } from "express"
import WS from "./walletTransaction.service"
import { Authentication } from "../../middleware/Authentication"

const walletTransactionRouter = Router()

walletTransactionRouter.get("/", Authentication(), WS.getMyTransactions)
walletTransactionRouter.get("/summary", Authentication(), WS.getTransactionsSummary)
walletTransactionRouter.get("/:id", Authentication(), WS.getTransactionById)

export default walletTransactionRouter