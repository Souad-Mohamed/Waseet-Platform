import { NextFunction, Request, Response } from "express";
import subscriptionPlanModel from "../../DB/models/subscriptionPlan.model";
import { SubscriptionPlanRepository } from "../../DB/repositories/subscriptionPlan.repository";

class SubscriptionPlanService {
  private _planModel = new SubscriptionPlanRepository(subscriptionPlanModel);

  // ================= [Admin] Create Plan =================
  createPlan = async (req: Request, res: Response, next: NextFunction) => {
    try {
      const { name, price, credits, durationDays } = req.body;

      const existing = await this._planModel.findOne({ name });
      if (existing)
        return res.status(409).json({ success: false, message: "Plan already exists" });

      const plan = await this._planModel.create({ name, price, credits, durationDays });

      return res.status(201).json({ success: true, plan });
    } catch (error) {
      next(error);
    }
  };

  // ================= [Admin] Update Plan =================
  updatePlan = async (req: Request, res: Response, next: NextFunction) => {
    try {
      const { id } = req.params;

      const plan = await this._planModel.findOneAndUpdate(
        { _id: id },
        req.body,
        { new: true }
      );

      if (!plan)
        return res.status(404).json({ success: false, message: "Plan not found" });

      return res.status(200).json({ success: true, plan });
    } catch (error) {
      next(error);
    }
  };

  // ================= [Admin] Toggle Plan Active =================
  togglePlan = async (req: Request, res: Response, next: NextFunction) => {
    try {
      const { id } = req.params;

      const plan = await this._planModel.findOne({ _id: id });
      if (!plan)
        return res.status(404).json({ success: false, message: "Plan not found" });

      plan.isActive = !plan.isActive;
      await (plan as any).save();

      return res.status(200).json({
        success: true,
        message: `Plan is now ${plan.isActive ? "active" : "inactive"}`,
        plan,
      });
    } catch (error) {
      next(error);
    }
  };

  // ================= Get All Active Plans (Employer) =================
  getActivePlans = async (req: Request, res: Response, next: NextFunction) => {
    try {
      const plans = await this._planModel.find({ isActive: true });
      return res.status(200).json({ success: true, plans });
    } catch (error) {
      next(error);
    }
  };

  // ================= [Admin] Get All Plans =================
  getAllPlans = async (req: Request, res: Response, next: NextFunction) => {
    try {
      const plans = await this._planModel.find({});
      return res.status(200).json({ success: true, plans });
    } catch (error) {
      next(error);
    }
  };
}

export default new SubscriptionPlanService();
