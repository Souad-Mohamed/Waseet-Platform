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
const offers_model_1 = __importStar(require("../../DB/models/offers.model"));
const request_repository_1 = require("../../DB/repositories/request.repository");
const request_model_1 = __importStar(require("../../DB/models/request.model"));
const mongoose_1 = __importDefault(require("mongoose"));
const seeker_repository_1 = require("../../DB/repositories/seeker.repository");
const seeker_model_1 = __importStar(require("../../DB/models/seeker.model"));
const user_repository_1 = require("../../DB/repositories/user.repository");
const user_model_1 = __importDefault(require("../../DB/models/user.model"));
const gateway_1 = require("../Gateway/gateway");
const assignment_repository_1 = require("../../DB/repositories/assignment.repository");
const assignment_model_1 = __importDefault(require("../../DB/models/assignment.model"));
const wallet_repository_1 = require("../../DB/repositories/wallet.repository");
const wallet_model_1 = __importStar(require("../../DB/models/wallet.model"));
const walletTranscation_repository_1 = require("../../DB/repositories/walletTranscation.repository");
const walletTransaction_model_1 = __importStar(require("../../DB/models/walletTransaction.model"));
const COMMISSION_RATE = 0.10;
class OfferService {
    _offerModel = new offers_repository_1.offerRepository(offers_model_1.default);
    _requestModel = new request_repository_1.requestRepository(request_model_1.default);
    _seekerModel = new seeker_repository_1.seekerRepository(seeker_model_1.default);
    _userModel = new user_repository_1.userRepository(user_model_1.default);
    _assignmentModel = new assignment_repository_1.assignmentRepository(assignment_model_1.default);
    _walletModel = new wallet_repository_1.WalletRepository(wallet_model_1.default);
    _walletTxModel = new walletTranscation_repository_1.WalletTransactionRepository(walletTransaction_model_1.default);
    constructor() { }
    getOffersBySeeker = async (req, res, next) => {
        try {
            const phone = req.decoded?.phone;
            const user = await this._userModel.findOne({ phone });
            if (!user) {
                return res.status(404).json({ success: false, message: "User not found" });
            }
            const seeker = await this._seekerModel.findOne({ userId: user._id });
            if (!seeker) {
                return res.status(404).json({ success: false, message: "Seeker not found" });
            }
            const offers = await this._offerModel
                .find({ seekerID: seeker._id })
                .populate("requestID", "title location")
                .populate({
                path: "seekerID",
                select: "userId",
                populate: {
                    path: "userId",
                    select: "firstName lastName",
                },
            });
            return res.status(200).json({
                success: true,
                count: offers.length,
                data: offers,
            });
        }
        catch (err) {
            console.error("Error fetching seeker offers:", err);
            return res.status(500).json({ success: false, message: "Server Error", error: err });
        }
    };
    createOffer = async (req, res, next) => {
        try {
            const userPhone = req.decoded?.phone;
            const requestId = req.params.requestId;
            const { price, description } = req.body;
            if (!price) {
                return res.status(400).json({ success: false, message: "يجب تحديد السعر" });
            }
            const user = await this._userModel.findOne({ phone: userPhone });
            if (!user) {
                return res.status(404).json({ success: false, message: "User not found" });
            }
            const seeker = await this._seekerModel.findOne({ userId: user._id });
            if (!seeker) {
                return res.status(404).json({ success: false, message: "Seeker profile not found" });
            }
            const request = await this._requestModel.findOne({ _id: requestId });
            if (!request) {
                return res.status(404).json({ success: false, message: "Request not found" });
            }
            const existingOffer = await this._offerModel.findOne({
                requestID: requestId,
                seekerID: seeker._id,
            });
            if (existingOffer) {
                return res.status(400).json({
                    success: false,
                    message: "لقد أرسلت عرضاً على هذا الطلب من قبل",
                });
            }
            if (seeker.type === seeker_model_1.SeekerType.technical) {
                const commission = Math.ceil(price * COMMISSION_RATE);
                const MAX_DEBT = -100;
                let wallet = await this._walletModel.findOne({ seekerId: seeker._id });
                if (!wallet) {
                    wallet = await this._walletModel.create({
                        seekerId: seeker._id,
                        ownerType: wallet_model_1.WalletOwnerType.seeker,
                        credits: 0,
                        totalCharged: 0,
                        totalUsed: 0,
                    });
                }
                const projectedBalance = wallet.credits - commission;
                if (projectedBalance < MAX_DEBT) {
                    return res.status(400).json({
                        success: false,
                        message: "رصيد المحفظة غير كافٍ، يرجى شحن المحفظة أولاً",
                        currentBalance: wallet.credits,
                        required: commission,
                        maxDebt: MAX_DEBT,
                    });
                }
            }
            const offer = await this._offerModel.create({
                requestID: new mongoose_1.default.Types.ObjectId(requestId),
                seekerID: seeker._id,
                price,
                description,
                offerStatus: offers_model_1.OfferStatus.pending,
            });
            const clientId = request.clientID.toString();
            const clientSockets = gateway_1.connectingSockets.get(clientId);
            if (clientSockets) {
                const io = (0, gateway_1.getIo)();
                clientSockets.forEach((socketId) => {
                    io.to(socketId).emit("newOffer", {
                        offer,
                        requestId,
                        seeker: { id: seeker._id, name: `${user.firstName} ${user.lastName}` },
                    });
                });
            }
            return res.status(201).json({
                success: true,
                message: "تم إرسال العرض بنجاح",
                offer,
            });
        }
        catch (error) {
            next(error);
        }
    };
    getAllOffers = async (req, res, next) => {
        try {
            const offers = await this._offerModel
                .find({ offerStatus: offers_model_1.OfferStatus.pending })
                .populate("requestID", "title location")
                .populate({
                path: "seekerID",
                select: "userId",
                populate: { path: "userId", select: "firstName lastName" },
            });
            return res.status(200).json({ success: true, count: offers.length, data: offers });
        }
        catch (err) {
            console.error("Error fetching offers:", err);
            return res.status(500).json({ success: false, message: "Server Error", error: err });
        }
    };
    getOfferDetails = async (req, res, next) => {
        try {
            const offerId = req.params.offerId;
            const offer = await this._offerModel
                .find({ _id: offerId })
                .populate("requestID")
                .populate({ path: "seekerID", populate: { path: "userId" } });
            if (!offer) {
                return res.status(404).json({ success: false, message: "العرض غير موجود" });
            }
            return res.status(200).json({ success: true, offer });
        }
        catch (error) {
            next(error);
        }
    };
    acceptOffer = async (req, res, next) => {
        try {
            const { offerId } = req.params;
            const offer = await this._offerModel.findOne({ _id: offerId });
            if (!offer) {
                return res.status(404).json({ success: false, message: "Offer not found" });
            }
            const assignment = await this._assignmentModel.create({
                offerID: offer._id,
                seekerID: offer.seekerID,
                price: offer.price,
            });
            await this._offerModel.findOneAndUpdate({ _id: offerId }, { offerStatus: offers_model_1.OfferStatus.accepted });
            await this._requestModel.findByIdAndUpdate(offer.requestID, {
                requestStatus: request_model_1.RequestStatus.inProgress,
                acceptedAt: new Date(),
            });
            const io = (0, gateway_1.getIo)();
            const seekerSockets = gateway_1.connectingSockets.get(offer.seekerID.toString());
            if (seekerSockets) {
                seekerSockets.forEach((socketId) => {
                    io.to(socketId).emit("offerAccepted", { offerId, assignment });
                });
            }
            const otherOffers = await this._offerModel.find({
                requestID: offer.requestID,
                _id: { $ne: offerId },
            });
            for (const off of otherOffers) {
                const sockets = gateway_1.connectingSockets.get(off.seekerID.toString());
                if (sockets) {
                    sockets.forEach((id) => {
                        io.to(id).emit("offerRejected", {
                            offerId: off._id,
                            reason: "Request already assigned",
                        });
                    });
                }
            }
            return res.status(200).json({ success: true, message: "Offer accepted ✅", assignment });
        }
        catch (error) {
            next(error);
        }
    };
    rejectOffer = async (req, res, next) => {
        try {
            const { offerId } = req.params;
            const offer = await this._offerModel.findOne({ _id: offerId });
            if (!offer) {
                return res.status(404).json({ success: false, message: "Offer not found" });
            }
            await this._offerModel.findOneAndUpdate({ _id: offerId }, { offerStatus: "rejected" });
            const io = (0, gateway_1.getIo)();
            const seekerSockets = gateway_1.connectingSockets.get(offer.seekerID.toString());
            if (seekerSockets) {
                seekerSockets.forEach((socketId) => {
                    io.to(socketId).emit("offerRejected", { offerId });
                });
            }
            return res.status(200).json({ success: true, message: "Offer rejected ❌" });
        }
        catch (error) {
            next(error);
        }
    };
    deductWalletOnCompletion = async (offerId) => {
        const offer = await this._offerModel.findOne({ _id: offerId });
        if (!offer)
            throw new Error("Offer not found");
        const seeker = await this._seekerModel.findOne({ _id: offer.seekerID });
        if (!seeker || seeker.type !== seeker_model_1.SeekerType.technical)
            return;
        const existingTx = await this._walletTxModel.findOne({
            "meta.offerId": offer._id,
            type: walletTransaction_model_1.TransactionType.offer_deduct,
        });
        if (existingTx)
            return;
        const commission = Math.ceil(offer.price * COMMISSION_RATE);
        let wallet = await this._walletModel.findOne({ seekerId: seeker._id });
        if (!wallet) {
            wallet = await this._walletModel.create({
                seekerId: seeker._id,
                ownerType: wallet_model_1.WalletOwnerType.seeker,
                credits: 0,
                totalCharged: 0,
                totalUsed: 0,
            });
        }
        const balanceBefore = wallet.credits;
        const balanceAfter = balanceBefore - commission;
        await this._walletModel.findOneAndUpdate({ seekerId: seeker._id }, { credits: balanceAfter, $inc: { totalUsed: commission } });
        await this._walletTxModel.create({
            walletId: wallet._id,
            seekerId: seeker._id,
            type: walletTransaction_model_1.TransactionType.offer_deduct,
            amount: -commission,
            balanceBefore,
            balanceAfter,
            status: walletTransaction_model_1.TransactionStatus.success,
            meta: {
                offerId: offer._id,
                requestId: offer.requestID,
            },
        });
    };
}
exports.default = new OfferService();
