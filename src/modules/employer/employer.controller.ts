import { Router } from "express"
import CE from "./employer.service"
import { Authentication } from "../../middleware/Authentication"

const employerRouter = Router()

employerRouter.get("/profile", Authentication(),CE.getEmployerProfile)
employerRouter.post("/updateProfile", Authentication(),CE.updateEmployerProfile)
employerRouter.post("/seekerProfile/:id", Authentication(),CE.getSeekerProfile)

export default employerRouter