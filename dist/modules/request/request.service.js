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
const offers_repository_1 = require("../../DB/repositories/offers.repository");
const offers_model_1 = __importDefault(require("../../DB/models/offers.model"));
const request_repository_1 = require("../../DB/repositories/request.repository");
const request_model_1 = __importStar(require("../../DB/models/request.model"));
const requestMedia_repository_1 = require("../../DB/repositories/requestMedia.repository");
const requestMedia_model_1 = __importDefault(require("../../DB/models/requestMedia.model"));
const gateway_1 = require("../Gateway/gateway");
const seekerJobs_repository_1 = require("../../DB/repositories/seekerJobs.repository");
const seekerJobs_model_1 = __importDefault(require("../../DB/models/seekerJobs.model"));
const user_repository_1 = require("../../DB/repositories/user.repository");
const user_model_1 = __importDefault(require("../../DB/models/user.model"));
const walletTranscation_repository_1 = require("../../DB/repositories/walletTranscation.repository");
const walletTransaction_model_1 = __importDefault(require("../../DB/models/walletTransaction.model"));
const seeker_model_1 = __importDefault(require("../../DB/models/seeker.model"));
const seeker_repository_1 = require("../../DB/repositories/seeker.repository");
const offer_service_1 = __importDefault(require("../offer/offer.service"));
const rating_repository_1 = require("../../DB/repositories/rating.repository");
const rating_model_1 = __importDefault(require("../../DB/models/rating.model"));
const chat_repository_1 = require("../../DB/repositories/chat.repository");
const chat_model_1 = __importDefault(require("../../DB/models/chat.model"));
class RequestService {
    _chatModel = new chat_repository_1.chatRepository(chat_model_1.default);
    _offerModel = new offers_repository_1.offerRepository(offers_model_1.default);
    _requestModel = new request_repository_1.requestRepository(request_model_1.default);
    _requestMediaModel = new requestMedia_repository_1.requestMediaRepository(requestMedia_model_1.default);
    _seekerJobsModel = new seekerJobs_repository_1.seekerJobsRepository(seekerJobs_model_1.default);
    _userModel = new user_repository_1.userRepository(user_model_1.default);
    _walletTxModel = new walletTranscation_repository_1.WalletTransactionRepository(walletTransaction_model_1.default);
    _seekerModel = new seeker_repository_1.seekerRepository(seeker_model_1.default);
    _ratingModel = new rating_repository_1.RatingRepository(rating_model_1.default);
    constructor() { }
    getAllRequests = async (req, res, next) => {
        try {
            const userphone = req.decoded?.phone;
            if (!userphone) {
                return res.status(401).json({
                    success: false,
                    message: "Unauthorized",
                });
            }
            const user = await this._userModel.findOne({ phone: userphone });
            const seekerJobs = await this._seekerJobsModel.find({
                userId: user?._id,
            });
            const jobIds = seekerJobs.map((sj) => sj.jobId);
            if (!jobIds.length) {
                return res.status(200).json({
                    success: true,
                    count: 0,
                    data: [],
                });
            }
            const requests = await this._requestModel
                .find({
                jobID: { $in: jobIds },
                requestStatus: {
                    $in: [request_model_1.RequestStatus.pending, request_model_1.RequestStatus.underReview, request_model_1.RequestStatus.inProgress],
                },
            })
                .populate("clientID", "firstName lastName");
            return res.status(200).json({
                success: true,
                count: requests.length,
                data: requests,
            });
        }
        catch (err) {
            console.error("Error fetching available requests:", err);
            return res.status(500).json({
                success: false,
                message: "Server Error",
            });
        }
    };
    getRequestDetails = async (req, res, next) => {
        try {
            const requestId = req.params.id;
            const request = await this._requestModel
                .findOne({ _id: requestId })
                .populate("clientID", "firstName lastName");
            if (!request) {
                return res
                    .status(404)
                    .json({ success: false, message: "Request not found" });
            }
            const media = await this._requestMediaModel.find({
                requestID: requestId,
            });
            return res.status(200).json({
                success: true,
                data: {
                    request,
                    media,
                },
            });
        }
        catch (err) {
            console.error("Error fetching request details:", err);
            return res.status(500).json({ success: false, message: "Server Error" });
        }
    };
    getClientProfileFromRequest = async (req, res, next) => {
        try {
            const requestId = req.params.id;
            const userPhone = req.decoded?.phone;
            const currentUser = await this._userModel.findOne({
                phone: userPhone,
            });
            if (!currentUser) {
                return res.status(404).json({
                    success: false,
                    message: "User not found",
                });
            }
            const request = await this._requestModel
                .findOne({ _id: requestId })
                .populate("clientID", "firstName lastName createdAt phone location profileImage");
            if (!request) {
                return res.status(404).json({
                    success: false,
                    message: "Request not found",
                });
            }
            const completedRequestsCount = await this._requestModel.countDocuments({
                clientID: request.clientID._id,
                requestStatus: request_model_1.RequestStatus.completed,
            });
            const conversation = await this._chatModel.findOne({
                participants: {
                    $all: [currentUser._id, request.clientID._id],
                },
            });
            return res.status(200).json({
                success: true,
                data: {
                    request,
                    completedRequestsCount,
                    conversation,
                },
            });
        }
        catch (err) {
            console.error("Error fetching client profile:", err);
            return res.status(500).json({
                success: false,
                message: "Server Error",
                error: err.message,
            });
        }
    };
    createRequest = async (req, res, next) => {
        try {
            const { clientID, jobID, title, description, location, media } = req.body;
            if (!clientID || !jobID || !title || !description || !location) {
                return res.status(400).json({
                    success: false,
                    message: "Missing required fields: clientID, jobID, title, description, location",
                });
            }
            const createdRequest = await this._requestModel.create({
                clientID,
                jobID,
                title,
                description,
                location,
            });
            const request = await this._requestModel
                .findById(createdRequest._id)
                .populate("clientID");
            let mediaDocuments = [];
            if (media && Array.isArray(media) && media.length > 0) {
                const mediaToInsert = media.map((item) => ({
                    requestID: createdRequest._id,
                    mediaType: item.mediaType,
                    mediaURL: item.mediaURL,
                }));
                mediaDocuments = await requestMedia_model_1.default.insertMany(mediaToInsert);
            }
            const seekers = await this._seekerJobsModel.find({ jobId: jobID });
            const io = (0, gateway_1.getIo)();
            for (const seeker of seekers) {
                const sockets = gateway_1.connectingSockets.get(seeker.userId.toString());
                if (sockets) {
                    sockets.forEach((socketId) => {
                        io.to(socketId).emit("newRequest", {
                            request,
                            media: mediaDocuments,
                        });
                    });
                }
            }
            return res.status(201).json({
                success: true,
                message: "Request created & sent with media",
                data: {
                    request,
                    media: mediaDocuments,
                },
            });
        }
        catch (error) {
            next(error);
        }
    };
    deleteRequest = async (req, res, next) => {
        try {
            const { requestId } = req.params;
            const userPhone = req.decoded?.phone;
            const user = await this._userModel.findOne({ phone: userPhone });
            if (!user) {
                return res.status(404).json({
                    success: false,
                    message: "User not found",
                });
            }
            const request = await this._requestModel.findOne({ _id: requestId });
            if (!request) {
                return res.status(404).json({
                    success: false,
                    message: "Request not found",
                });
            }
            if (request.clientID.toString() !== user._id.toString()) {
                return res.status(403).json({
                    success: false,
                    message: "You can't cancel this request",
                });
            }
            if (request.requestStatus === request_model_1.RequestStatus.canceled) {
                return res.status(400).json({
                    success: false,
                    message: "Request is already canceled",
                });
            }
            if (request.requestStatus === request_model_1.RequestStatus.inProgress) {
                const TEN_MINUTES = 10 * 60 * 1000;
                const now = Date.now();
                const acceptedAt = request.acceptedAt?.getTime() ?? 0;
                if (now - acceptedAt > TEN_MINUTES) {
                    return res.status(403).json({
                        success: false,
                        message: "لا يمكن إلغاء الطلب بعد مرور 10 دقائق من قبول العرض",
                    });
                }
            }
            const deleteDate = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000);
            request.requestStatus = request_model_1.RequestStatus.canceled;
            request.deleteAt = deleteDate;
            await request.save();
            await requestMedia_model_1.default.updateMany({ requestID: requestId }, { $set: { deleteAt: deleteDate } });
            const io = (0, gateway_1.getIo)();
            const offers = await this._offerModel.find({ requestID: requestId });
            for (const offer of offers) {
                const sockets = gateway_1.connectingSockets.get(offer.seekerID.toString());
                if (sockets) {
                    sockets.forEach((socketId) => {
                        io.to(socketId).emit("requestCanceled", { requestId });
                    });
                }
            }
            return res.status(200).json({
                success: true,
                message: "Request canceled successfully",
            });
        }
        catch (error) {
            next(error);
        }
    };
    completeRequest = async (req, res, next) => {
        try {
            const { requestId } = req.params;
            const userPhone = req.decoded?.phone;
            const user = await this._userModel.findOne({ phone: userPhone });
            if (!user)
                return res.status(404).json({ success: false, message: "User not found" });
            const request = await this._requestModel.findOne({ _id: requestId });
            if (!request)
                return res.status(404).json({ success: false, message: "Request not found" });
            if (request.clientID.toString() !== user._id.toString()) {
                return res.status(403).json({ success: false, message: "You can't complete this request" });
            }
            if (request.requestStatus !== request_model_1.RequestStatus.inProgress) {
                return res.status(400).json({
                    success: false,
                    message: "Request must be inProgress to be completed",
                });
            }
            await this._requestModel.findOneAndUpdate({ _id: requestId }, { requestStatus: request_model_1.RequestStatus.completed });
            const acceptedOffer = await this._offerModel.findOne({
                requestID: request._id,
                offerStatus: "accepted",
            });
            if (acceptedOffer) {
                await offer_service_1.default.deductWalletOnCompletion(acceptedOffer._id.toString());
            }
            const io = (0, gateway_1.getIo)();
            if (acceptedOffer) {
                const seekerSockets = gateway_1.connectingSockets.get(acceptedOffer.seekerID.toString());
                if (seekerSockets) {
                    seekerSockets.forEach((socketId) => {
                        io.to(socketId).emit("requestCompleted", {
                            requestId,
                            message: "تم إكمال الطلب بنجاح",
                        });
                    });
                }
            }
            return res.status(200).json({
                success: true,
                message: "تم إكمال الطلب بنجاح ✅",
            });
        }
        catch (error) {
            next(error);
        }
    };
    getLastClientRequest = async (req, res, next) => {
        try {
            const userPhone = req.decoded?.phone;
            console.log("TOKEN PHONE => ", userPhone);
            const user = await this._userModel.findOne({ phone: userPhone });
            if (!user)
                return res
                    .status(404)
                    .json({ success: false, message: "User not found" });
            console.log("USER => ", user);
            const request = await this._requestModel
                .findOne({ clientID: user._id })
                .sort({ createdAt: -1 })
                .populate("jobID", "jobName");
            if (!request)
                return res
                    .status(404)
                    .json({ success: false, message: "No requests found" });
            console.log("REQUEST => ", request);
            const media = await this._requestMediaModel.find({
                requestID: request._id,
            });
            const acceptedOffer = await this._offerModel
                .findOne({ requestID: request._id, offerStatus: "accepted" })
                .populate({
                path: "seekerID",
                populate: {
                    path: "userId",
                    select: "firstName lastName phone profileImage city",
                },
            });
            let seekerDetails = null;
            if (acceptedOffer) {
                const seeker = acceptedOffer.seekerID;
                seekerDetails = {
                    seekerId: seeker._id,
                    firstName: seeker.userId?.firstName,
                    lastName: seeker.userId?.lastName,
                    phone: seeker.userId?.phone,
                    profileImage: seeker.userId?.profileImage,
                    city: seeker.userId?.city,
                    bio: seeker.bio,
                    experience: seeker.experience,
                    averageRating: seeker.averageRating,
                    ratingsCount: seeker.ratingsCount,
                    is_verified: seeker.is_verified,
                };
            }
            const existingRating = await this._ratingModel.findOne({
                requestID: request._id,
                reviewerID: user._id,
            });
            return res.status(200).json({
                success: true,
                data: {
                    request: {
                        _id: request._id,
                        title: request.title,
                        description: request.description,
                        location: request.location,
                        requestStatus: request.requestStatus,
                        job: request.jobID,
                        createdAt: request.createdAt,
                    },
                    media,
                    offer: acceptedOffer
                        ? {
                            _id: acceptedOffer._id,
                            price: acceptedOffer.price,
                            description: acceptedOffer.description,
                            offerStatus: acceptedOffer.offerStatus,
                        }
                        : null,
                    seeker: seekerDetails,
                    isRated: !!existingRating,
                },
            });
        }
        catch (error) {
            next(error);
        }
    };
}
exports.default = new RequestService();
