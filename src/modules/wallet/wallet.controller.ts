import { Router } from "express"
    import WS from "./wallet.service"
import { Authentication } from "../../middleware/Authentication"

const walletRouter = Router()

walletRouter.get("/", Authentication(),WS.getMyWallet);
walletRouter.get("/seeker", Authentication(),WS.getMyWalletSeeker)


export default walletRouter