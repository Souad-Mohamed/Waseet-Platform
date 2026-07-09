"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const offer_service_1 = __importDefault(require("./offer.service"));
const Authentication_1 = require("../../middleware/Authentication");
const offerRouter = (0, express_1.Router)();
offerRouter.get("/", (0, Authentication_1.Authentication)(), offer_service_1.default.getAllOffers);
offerRouter.get("/seekerOffers", (0, Authentication_1.Authentication)(), offer_service_1.default.getOffersBySeeker);
offerRouter.post("/:requestId", (0, Authentication_1.Authentication)(), offer_service_1.default.createOffer);
offerRouter.get("/:offerId", (0, Authentication_1.Authentication)(), offer_service_1.default.getOfferDetails);
offerRouter.post("/accept/:offerId", (0, Authentication_1.Authentication)(), offer_service_1.default.acceptOffer);
offerRouter.post("/reject/:offerId", (0, Authentication_1.Authentication)(), offer_service_1.default.rejectOffer);
exports.default = offerRouter;
