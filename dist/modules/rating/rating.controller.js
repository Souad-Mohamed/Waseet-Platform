"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const rating_service_1 = __importDefault(require("./rating.service"));
const Authentication_1 = require("../../middleware/Authentication");
const rating_validation_1 = require("./rating.validation");
const Validation_1 = require("../../middleware/Validation");
const ratingRouter = (0, express_1.Router)();
ratingRouter.post("/", (0, Authentication_1.Authentication)(), (0, Validation_1.Validation)(rating_validation_1.createRatingSchema), rating_service_1.default.createRating);
ratingRouter.put("/:ratingId", (0, Authentication_1.Authentication)(), (0, Validation_1.Validation)(rating_validation_1.updateRatingSchema), rating_service_1.default.updateRating);
ratingRouter.delete("/:ratingId", (0, Authentication_1.Authentication)(), (0, Validation_1.Validation)(rating_validation_1.deleteRatingSchema), rating_service_1.default.deleteRating);
ratingRouter.get("/seeker/:seekerId", (0, Authentication_1.Authentication)(), (0, Validation_1.Validation)(rating_validation_1.getSeekerRatingsSchema), rating_service_1.default.getSeekerRatings);
exports.default = ratingRouter;
