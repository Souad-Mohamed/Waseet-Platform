import { Router } from "express"
import OS from "./offer.service"

import { Authentication } from "../../middleware/Authentication"


const offerRouter = Router()

offerRouter.get("/", Authentication(), OS.getAllOffers);
offerRouter.get("/seekerOffers", Authentication(), OS.getOffersBySeeker);
offerRouter.post("/:requestId", Authentication(), OS.createOffer);
offerRouter.get("/:offerId", Authentication(), OS.getOfferDetails);
offerRouter.post("/accept/:offerId", Authentication(), OS.acceptOffer);
offerRouter.post("/reject/:offerId", Authentication(), OS.rejectOffer);


export default offerRouter