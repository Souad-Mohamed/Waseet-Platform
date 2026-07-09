import { Router } from "express"
import US from "./notification.service"

import { Authentication } from "../../middleware/Authentication"


const notificationRouter = Router()

notificationRouter.patch("/send",Authentication() ,US.sendNotification)
notificationRouter.get("/",Authentication() ,US.getNotifications)
notificationRouter.patch("/mark-all-as-read",Authentication() ,US.markAllAsRead)
export default  notificationRouter