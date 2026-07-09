import { Router } from "express"
import SP from "./subscriptionPlan.service"
import { Authentication } from "../../middleware/Authentication"

const subscriptionPlanRouter = Router()

subscriptionPlanRouter.get("/", Authentication(), SP.getAllPlans);
subscriptionPlanRouter.post("/create", Authentication(), SP.createPlan);
subscriptionPlanRouter.put("/:id", Authentication(), SP.updatePlan);
subscriptionPlanRouter.patch("/:id", Authentication(), SP.togglePlan);
subscriptionPlanRouter.get("/active", Authentication(), SP.getActivePlans);

export default subscriptionPlanRouter