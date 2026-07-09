import { Router } from "express";
import CB from "./jobs.service";
import { Authentication } from "../../middleware/Authentication";

const jobsRouter = Router();

jobsRouter.post("/jobs", CB.createJob);

export default jobsRouter;
