"use strict";
var __createBinding = (this && this.__createBinding) || (Object.create ? (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    var desc = Object.getOwnPropertyDescriptor(m, k);
    if (!desc || ("get" in desc ? !m.__esModule : desc.writable || desc.configurable)) {
      desc = { enumerable: true, get: function() { return m[k]; } };
    }
    Object.defineProperty(o, k2, desc);
}) : (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    o[k2] = m[k];
}));
var __setModuleDefault = (this && this.__setModuleDefault) || (Object.create ? (function(o, v) {
    Object.defineProperty(o, "default", { enumerable: true, value: v });
}) : function(o, v) {
    o["default"] = v;
});
var __importStar = (this && this.__importStar) || (function () {
    var ownKeys = function(o) {
        ownKeys = Object.getOwnPropertyNames || function (o) {
            var ar = [];
            for (var k in o) if (Object.prototype.hasOwnProperty.call(o, k)) ar[ar.length] = k;
            return ar;
        };
        return ownKeys(o);
    };
    return function (mod) {
        if (mod && mod.__esModule) return mod;
        var result = {};
        if (mod != null) for (var k = ownKeys(mod), i = 0; i < k.length; i++) if (k[i] !== "default") __createBinding(result, mod, k[i]);
        __setModuleDefault(result, mod);
        return result;
    };
})();
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const mongoose_1 = require("mongoose");
const classError_1 = __importDefault(require("../../utils/classError"));
const seeker_repository_1 = require("../../DB/repositories/seeker.repository");
const rating_repository_1 = require("../../DB/repositories/rating.repository");
const user_repository_1 = require("../../DB/repositories/user.repository");
const employer_repository_1 = require("../../DB/repositories/employer.repository");
const request_repository_1 = require("../../DB/repositories/request.repository");
const seeker_model_1 = __importDefault(require("../../DB/models/seeker.model"));
const rating_model_1 = __importStar(require("../../DB/models/rating.model"));
const user_model_1 = __importDefault(require("../../DB/models/user.model"));
const employer_model_1 = __importDefault(require("../../DB/models/employer.model"));
const request_model_1 = __importStar(require("../../DB/models/request.model"));
class RatingService {
    _userModel = new user_repository_1.userRepository(user_model_1.default);
    _employerModel = new employer_repository_1.employerRepository(employer_model_1.default);
    _seekerModel = new seeker_repository_1.seekerRepository(seeker_model_1.default);
    _ratingModel = new rating_repository_1.RatingRepository(rating_model_1.default);
    _requestModel = new request_repository_1.requestRepository(request_model_1.default);
    createRating = async (req, res, next) => {
        try {
            const { requestId, seekerId, rating, comment } = req.body;
            const phone = req.decoded?.phone;
            if (!phone)
                throw new classError_1.default("Unauthorized", 401);
            const user = await this._userModel.findOne({ phone });
            if (!user)
                throw new classError_1.default("User not found", 404);
            const request = await this._requestModel.findOne({ _id: requestId });
            if (!request)
                throw new classError_1.default("Request not found", 404);
            let reviewerRole;
            if (request.clientID.toString() === user._id.toString()) {
                if (request.requestStatus !== request_model_1.RequestStatus.inProgress &&
                    request.requestStatus !== request_model_1.RequestStatus.completed) {
                    throw new classError_1.default("Request must be in progress or completed", 400);
                }
                reviewerRole = rating_model_1.ReviewerRole.client;
            }
            else {
                const employer = await this._employerModel.findOne({
                    userID: user._id,
                });
                if (!employer)
                    throw new classError_1.default("Not allowed", 403);
                const hasViewed = employer.phoneViews.some((v) => v.seekerId.toString() === seekerId.toString());
                if (!hasViewed) {
                    throw new classError_1.default("You must interact before rating", 403);
                }
                reviewerRole = rating_model_1.ReviewerRole.employer;
            }
            const existing = await this._ratingModel.findOne({
                requestID: requestId,
                reviewerID: user._id,
                reviewedID: seekerId,
                reviewerRole,
            });
            if (existing) {
                throw new classError_1.default("Already rated", 400);
            }
            const ratingDoc = await this._ratingModel.create({
                requestID: requestId,
                reviewerID: user._id,
                reviewedID: seekerId,
                reviewerRole,
                rating,
                comment,
            });
            await this._updateSeekerAverageRating(seekerId);
            res.status(201).json({
                success: true,
                data: ratingDoc,
            });
        }
        catch (err) {
            next(err);
        }
    };
    updateRating = async (req, res, next) => {
        try {
            const { ratingId } = req.params;
            const { rating, comment } = req.body;
            const phone = req.decoded?.phone;
            const user = await this._userModel.findOne({ phone });
            if (!user)
                throw new classError_1.default("Unauthorized", 401);
            const existing = await this._ratingModel.findOne({ _id: ratingId });
            if (!existing)
                throw new classError_1.default("Rating not found", 404);
            if (existing.reviewerID.toString() !== user._id.toString()) {
                throw new classError_1.default("Not allowed", 403);
            }
            const updated = await this._ratingModel.findOneAndUpdate({ _id: ratingId }, { rating, comment, isEdited: true }, { new: true });
            await this._updateSeekerAverageRating(existing.reviewedID);
            res.status(200).json({ success: true, data: updated });
        }
        catch (err) {
            next(err);
        }
    };
    deleteRating = async (req, res, next) => {
        try {
            const { ratingId } = req.params;
            const phone = req.decoded?.phone;
            const user = await this._userModel.findOne({ phone });
            if (!user)
                throw new classError_1.default("Unauthorized", 401);
            const rating = await this._ratingModel.findOne({ _id: ratingId });
            if (!rating)
                throw new classError_1.default("Rating not found", 404);
            if (rating.reviewerID.toString() !== user._id.toString() &&
                user.role !== "admin") {
                throw new classError_1.default("Not allowed", 403);
            }
            await this._ratingModel.deleteOne({ _id: ratingId });
            await this._updateSeekerAverageRating(rating.reviewedID);
            res.status(200).json({ success: true });
        }
        catch (err) {
            next(err);
        }
    };
    getSeekerRatings = async (req, res, next) => {
        try {
            const { seekerId } = req.params;
            const ratings = await this._ratingModel.aggregate([
                { $match: { reviewedID: new mongoose_1.Types.ObjectId(seekerId) } },
                {
                    $lookup: {
                        from: "users",
                        localField: "reviewerID",
                        foreignField: "_id",
                        as: "user",
                    },
                },
                { $unwind: "$user" },
                {
                    $project: {
                        rating: 1,
                        comment: 1,
                        reviewerRole: 1,
                        createdAt: 1,
                        isAnonymous: 1,
                        reviewerName: {
                            $cond: [
                                "$isAnonymous",
                                "Anonymous",
                                { $concat: ["$user.firstName", " ", "$user.lastName"] },
                            ],
                        },
                    },
                },
                { $sort: { createdAt: -1 } },
            ]);
            const breakdown = await this._ratingModel.aggregate([
                { $match: { reviewedID: new mongoose_1.Types.ObjectId(seekerId) } },
                {
                    $group: {
                        _id: "$rating",
                        count: { $sum: 1 },
                    },
                },
            ]);
            const seeker = await this._seekerModel.findOne({ _id: seekerId });
            res.status(200).json({
                success: true,
                data: {
                    average: seeker?.averageRating || 0,
                    totalCount: seeker?.ratingsCount || 0,
                    breakdown,
                    ratings,
                },
            });
        }
        catch (err) {
            next(err);
        }
    };
    async _updateSeekerAverageRating(seekerId, session) {
        const agg = await this._ratingModel.aggregate([
            { $match: { reviewedID: new mongoose_1.Types.ObjectId(seekerId) } },
            {
                $group: {
                    _id: null,
                    avg: { $avg: "$rating" },
                    count: { $sum: 1 },
                },
            },
        ]);
        const avg = agg.length ? Math.round(agg[0].avg * 10) / 10 : 0;
        const count = agg.length ? agg[0].count : 0;
        const options = session ? { session } : undefined;
        await this._seekerModel.findOneAndUpdate({ _id: seekerId }, {
            averageRating: avg,
            ratingsCount: count,
        }, options);
    }
}
exports.default = new RatingService();
