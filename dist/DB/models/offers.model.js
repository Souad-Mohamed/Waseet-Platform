"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.OfferStatus = void 0;
const mongoose_1 = __importDefault(require("mongoose"));
var OfferStatus;
(function (OfferStatus) {
    OfferStatus["pending"] = "pending";
    OfferStatus["accepted"] = "accepted";
    OfferStatus["rejected"] = "rejected";
})(OfferStatus || (exports.OfferStatus = OfferStatus = {}));
const offerSchema = new mongoose_1.default.Schema({
    requestID: {
        type: mongoose_1.default.Schema.Types.ObjectId,
        ref: "Request",
        required: true,
    },
    seekerID: {
        type: mongoose_1.default.Schema.Types.ObjectId,
        ref: "Seeker",
        required: true,
    },
    price: { type: Number, required: true },
    description: { type: String },
    offerStatus: { type: String, enum: OfferStatus, default: OfferStatus.pending }
}, { timestamps: true });
const offerModel = mongoose_1.default.models.Offer || mongoose_1.default.model("Offer", offerSchema);
exports.default = offerModel;
