import { Router } from "express"
import US from "./request.service"
import { Authentication } from "../../middleware/Authentication"

const requestRouter = Router()

requestRouter.get("/", Authentication(), US.getAllRequests);
requestRouter.get("/details/:requestId", Authentication(), US.getRequestDetails);
requestRouter.get("/client-profile/:id", Authentication(), US.getClientProfileFromRequest);
requestRouter.post("/create", Authentication(), US.createRequest);
requestRouter.delete("/delete/:requestId", Authentication(), US.deleteRequest);
requestRouter.patch("/complete/:requestId", Authentication(), US.completeRequest);
requestRouter.get("/lastClientRequest", Authentication(), US.getLastClientRequest);

export default requestRouter