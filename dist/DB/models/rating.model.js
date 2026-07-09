"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.ReviewerRole = void 0;
const mongoose_1 = __importDefault(require("mongoose"));
var ReviewerRole;
(function (ReviewerRole) {
    ReviewerRole["client"] = "client";
    ReviewerRole["employer"] = "employer";
})(ReviewerRole || (exports.ReviewerRole = ReviewerRole = {}));
const ratingSchema = new mongoose_1.default.Schema({
    requestID: {
        type: mongoose_1.default.Schema.Types.ObjectId,
        ref: "Request",
        required: true,
    },
    reviewerID: {
        type: mongoose_1.default.Schema.Types.ObjectId,
        ref: "User",
        required: true,
    },
    reviewedID: {
        type: mongoose_1.default.Schema.Types.ObjectId,
        ref: "Seeker",
        required: true,
        index: true,
    },
    reviewerRole: {
        type: String,
        enum: Object.values(ReviewerRole),
        required: true,
    },
    rating: {
        type: Number,
        required: true,
        min: 1,
        max: 5,
    },
    comment: {
        type: String,
        trim: true,
        maxlength: 500,
    },
    isEdited: {
        type: Boolean,
        default: false,
    },
    isAnonymous: {
        type: Boolean,
        default: false,
    },
}, { timestamps: true });
ratingSchema.index({ requestID: 1, reviewerID: 1, reviewedID: 1, reviewerRole: 1 }, { unique: true });
const ratingModel = mongoose_1.default.models.Rating || mongoose_1.default.model("Rating", ratingSchema);
exports.default = ratingModel;
