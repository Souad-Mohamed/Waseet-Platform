"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const subscriptionPlan_model_1 = __importDefault(require("../../DB/models/subscriptionPlan.model"));
const subscriptionPlan_repository_1 = require("../../DB/repositories/subscriptionPlan.repository");
class SubscriptionPlanService {
    _planModel = new subscriptionPlan_repository_1.SubscriptionPlanRepository(subscriptionPlan_model_1.default);
    createPlan = async (req, res, next) => {
        try {
            const { name, price, credits, durationDays } = req.body;
            const existing = await this._planModel.findOne({ name });
            if (existing)
                return res.status(409).json({ success: false, message: "Plan already exists" });
            const plan = await this._planModel.create({ name, price, credits, durationDays });
            return res.status(201).json({ success: true, plan });
        }
        catch (error) {
            next(error);
        }
    };
    updatePlan = async (req, res, next) => {
        try {
            const { id } = req.params;
            const plan = await this._planModel.findOneAndUpdate({ _id: id }, req.body, { new: true });
            if (!plan)
                return res.status(404).json({ success: false, message: "Plan not found" });
            return res.status(200).json({ success: true, plan });
        }
        catch (error) {
            next(error);
        }
    };
    togglePlan = async (req, res, next) => {
        try {
            const { id } = req.params;
            const plan = await this._planModel.findOne({ _id: id });
            if (!plan)
                return res.status(404).json({ success: false, message: "Plan not found" });
            plan.isActive = !plan.isActive;
            await plan.save();
            return res.status(200).json({
                success: true,
                message: `Plan is now ${plan.isActive ? "active" : "inactive"}`,
                plan,
            });
        }
        catch (error) {
            next(error);
        }
    };
    getActivePlans = async (req, res, next) => {
        try {
            const plans = await this._planModel.find({ isActive: true });
            return res.status(200).json({ success: true, plans });
        }
        catch (error) {
            next(error);
        }
    };
    getAllPlans = async (req, res, next) => {
        try {
            const plans = await this._planModel.find({});
            return res.status(200).json({ success: true, plans });
        }
        catch (error) {
            next(error);
        }
    };
}
exports.default = new SubscriptionPlanService();
