"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const offers_repository_1 = require("../../DB/repositories/offers.repository");
const offers_model_1 = __importDefault(require("../../DB/models/offers.model"));
const request_repository_1 = require("../../DB/repositories/request.repository");
const request_model_1 = __importDefault(require("../../DB/models/request.model"));
class RequestService {
    _offerModel = new offers_repository_1.offerRepository(offers_model_1.default);
    _requestModel = new request_repository_1.requestRepository(request_model_1.default);
    constructor() { }
    getCurrentJobs = async (req, res, next) => {
        const userId = req.decoded?.userId;
        const jobs = await this._requestModel
            .find({
            assignedTo: userId,
            status: { $in: ["in_progress"] },
        })
            .populate("clientId", "firstName lastName phone");
        return res.status(200).json({
            success: true,
            jobs,
        });
    };
    getSubmittedOffers = async (req, res, next) => {
        const userId = req.decoded?.userId;
        const offers = await this._offerModel
            .find({
            job_seeker_id: userId,
            status: "pending",
        })
            .populate("job_request_id", "title location status");
        return res.status(200).json({
            success: true,
            offers,
        });
    };
    getAcceptedOffers = async (req, res, next) => {
        const userId = req.decoded?.userId;
        const offers = await this._offerModel
            .find({
            job_seeker_id: userId,
            status: "accepted",
        })
            .populate("job_request_id", "title location status")
            .populate("client_id", "firstName lastName phone");
        return res.status(200).json({
            success: true,
            offers,
        });
    };
}
exports.default = new RequestService();
