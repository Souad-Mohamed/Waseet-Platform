import { Router } from "express"
import US from "./settings.service"
import * as UV from "./settings.validation"
import { Validation } from "../../middleware/Validation"
import { Authentication } from "../../middleware/Authentication"


const settingsRouter = Router()

settingsRouter.get("/", Authentication(), US.getSettings)
settingsRouter.patch("/updateSettings", Authentication(), Validation(UV.updateSettingsSchema), US.updateSettings)

export default settingsRouter