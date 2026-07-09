import { Router } from "express";
import  RS from "./rating.service";
import { Authentication } from "../../middleware/Authentication";
import { createRatingSchema, deleteRatingSchema, getSeekerRatingsSchema, updateRatingSchema } from "./rating.validation";
import { Validation } from "../../middleware/Validation";

const ratingRouter = Router();


ratingRouter.post("/", Authentication(),Validation(createRatingSchema), RS.createRating);
ratingRouter.put("/:ratingId", Authentication(),Validation(updateRatingSchema), RS.updateRating);
ratingRouter.delete("/:ratingId", Authentication(),Validation(deleteRatingSchema), RS.deleteRating);
ratingRouter.get("/seeker/:seekerId", Authentication(),Validation(getSeekerRatingsSchema), RS.getSeekerRatings);


export default ratingRouter;