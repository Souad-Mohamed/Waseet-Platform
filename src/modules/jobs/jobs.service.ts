import { Request, Response, NextFunction } from "express";
import { JobsRepository } from "../../DB/repositories/Jobs.repository";
import jobsModel from "../../DB/models/jobs.model";
import AppError from "../../utils/classError";

class JobsService {
  private _jobsModel = new JobsRepository(jobsModel);

  constructor() {}
  //*************** create job ***************
  createJob = async (req: Request, res: Response, next: NextFunction) => {
    try {
      const { jobName } = req.body;

      if (!jobName) {
        return next(new AppError("اسم الوظيفة مطلوب", 400));
      }

      // check if job already exists
      let job = await this._jobsModel.findOne({ jobName });

      if (job) {
        return next(new AppError("الوظيفة موجودة بالفعل", 409));
      }

      // create new job
      job = await this._jobsModel.create({ jobName });

      return res.status(201).json({
        success: true,
        message: "تم إنشاء الوظيفة بنجاح",
        job,
      });
    } catch (error) {
      next(error);
    }
  };
}
export default new JobsService();
