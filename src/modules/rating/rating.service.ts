import { Request, Response, NextFunction } from "express";
import mongoose, { Types } from "mongoose";
import AppError from "../../utils/classError";

import { seekerRepository } from "../../DB/repositories/seeker.repository";
import { RatingRepository } from "../../DB/repositories/rating.repository";
import { userRepository } from "../../DB/repositories/user.repository";
import { employerRepository } from "../../DB/repositories/employer.repository";
import { requestRepository } from "../../DB/repositories/request.repository";

import seekerModel from "../../DB/models/seeker.model";
import ratingModel, { ReviewerRole } from "../../DB/models/rating.model";
import userModel from "../../DB/models/user.model";
import employerModel from "../../DB/models/employer.model";
import requestModel, { RequestStatus } from "../../DB/models/request.model";

class RatingService {
  private _userModel = new userRepository(userModel);
  private _employerModel = new employerRepository(employerModel);
  private _seekerModel = new seekerRepository(seekerModel);
  private _ratingModel = new RatingRepository(ratingModel);
  private _requestModel = new requestRepository(requestModel);

  // ================= CREATE =================
//   createRating = async (req: Request, res: Response, next: NextFunction) => {
//     const session = await mongoose.startSession();
//     session.startTransaction();

//     try {
//       const { requestId, seekerId, rating, comment } = req.body;
//       const phone = req.decoded?.phone;

//       if (!phone) throw new AppError("Unauthorized", 401);

//       const user = await this._userModel.findOne({ phone });
//       if (!user) throw new AppError("User not found", 404);

//       const request = await this._requestModel.findOne({ _id: requestId });
//       if (!request) throw new AppError("Request not found", 404);

//       let reviewerRole: ReviewerRole;

//       // CLIENT
//       if (request.clientID.toString() === user._id.toString()) {
//         if (request.requestStatus !== RequestStatus.completed) {
//           throw new AppError("Request must be completed", 400);
//         }
//         reviewerRole = ReviewerRole.client;
//       }
//       // EMPLOYER
//       else {
//         const employer = await this._employerModel.findOne({
//           userID: user._id,
//         });

//         if (!employer) throw new AppError("Not allowed", 403);

//         const hasViewed = employer.phoneViews.some(
//           (v) => v.seekerId.toString() === seekerId.toString(),
//         );

//         if (!hasViewed)
//           throw new AppError("You must interact before rating", 403);

//         reviewerRole = ReviewerRole.employer;
//       }

//       // prevent duplicates
//       const existing = await this._ratingModel.findOne({
//         requestID: requestId,
//         reviewerID: user._id,
//         reviewedID: seekerId,
//         reviewerRole,
//       });

//       if (existing) throw new AppError("Already rated", 400);

//       // CREATE (FIXED: no array)
//       const ratingDoc = await this._ratingModel.createWithSession(
//         {
//           requestID: requestId,
//           reviewerID: user._id,
//           reviewedID: seekerId,
//           reviewerRole,
//           rating,
//           comment,
//         },
//         session,
//       );

//       await this._updateSeekerAverageRating(seekerId, session);

//       await session.commitTransaction();

//       res.status(201).json({
//         success: true,
//         data: ratingDoc, // ✅ FIXED (no [0])
//       });
//     } catch (err) {
//       await session.abortTransaction();
//       next(err);
//     } finally {
//       session.endSession();
//     }
//   };

createRating = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { requestId, seekerId, rating, comment } = req.body;
    const phone = req.decoded?.phone;

    if (!phone) throw new AppError("Unauthorized", 401);

    const user = await this._userModel.findOne({ phone });
    if (!user) throw new AppError("User not found", 404);

    const request = await this._requestModel.findOne({ _id: requestId });
    if (!request) throw new AppError("Request not found", 404);

    let reviewerRole: ReviewerRole;

    // ================= CLIENT =================
    if (request.clientID.toString() === user._id.toString()) {
      if (
        request.requestStatus !== RequestStatus.inProgress &&
        request.requestStatus !== RequestStatus.completed
      ) {
        throw new AppError("Request must be in progress or completed", 400);
      }

      reviewerRole = ReviewerRole.client;
    }

    // ================= EMPLOYER =================
    else {
      const employer = await this._employerModel.findOne({
        userID: user._id,
      });

      if (!employer) throw new AppError("Not allowed", 403);

      const hasViewed = employer.phoneViews.some(
        (v) => v.seekerId.toString() === seekerId.toString()
      );

      if (!hasViewed) {
        throw new AppError("You must interact before rating", 403);
      }

      reviewerRole = ReviewerRole.employer;
    }

    // ================= PREVENT DUPLICATES =================
    const existing = await this._ratingModel.findOne({
      requestID: requestId,
      reviewerID: user._id,
      reviewedID: seekerId,
      reviewerRole,
    });

    if (existing) {
      throw new AppError("Already rated", 400);
    }

    // ================= CREATE RATING =================
    const ratingDoc = await this._ratingModel.create({
      requestID: requestId,
      reviewerID: user._id,
      reviewedID: seekerId,
      reviewerRole,
      rating,
      comment,
    });

    // ================= UPDATE AVERAGE =================
    await this._updateSeekerAverageRating(seekerId);

    // ================= RESPONSE =================
    res.status(201).json({
      success: true,
      data: ratingDoc,
    });
  } catch (err) {
    next(err);
  }
};

  // ================= UPDATE =================
  updateRating = async (req: Request, res: Response, next: NextFunction) => {
    try {
      const { ratingId } = req.params;
      const { rating, comment } = req.body;
      const phone = req.decoded?.phone;

      const user = await this._userModel.findOne({ phone });
      if (!user) throw new AppError("Unauthorized", 401);

      const existing = await this._ratingModel.findOne({ _id: ratingId });
      if (!existing) throw new AppError("Rating not found", 404);

      if (existing.reviewerID.toString() !== user._id.toString()) {
        throw new AppError("Not allowed", 403);
      }

      const updated = await this._ratingModel.findOneAndUpdate(
        { _id: ratingId },
        { rating, comment, isEdited: true },
        { new: true },
      );

      await this._updateSeekerAverageRating(existing.reviewedID);

      res.status(200).json({ success: true, data: updated });
    } catch (err) {
      next(err);
    }
  };

  // ================= DELETE =================
  deleteRating = async (req: Request, res: Response, next: NextFunction) => {
    try {
      const { ratingId } = req.params;
      const phone = req.decoded?.phone;

      const user = await this._userModel.findOne({ phone });
      if (!user) throw new AppError("Unauthorized", 401);

      const rating = await this._ratingModel.findOne({ _id: ratingId });
      if (!rating) throw new AppError("Rating not found", 404);

      if (
        rating.reviewerID.toString() !== user._id.toString() &&
        user.role !== "admin"
      ) {
        throw new AppError("Not allowed", 403);
      }

      await this._ratingModel.deleteOne({ _id: ratingId });

      await this._updateSeekerAverageRating(rating.reviewedID);

      res.status(200).json({ success: true });
    } catch (err) {
      next(err);
    }
  };

  // ================= GET =================
  getSeekerRatings = async (
    req: Request,
    res: Response,
    next: NextFunction,
  ) => {
    try {
      const { seekerId } = req.params;

      const ratings = await this._ratingModel.aggregate([
        { $match: { reviewedID: new Types.ObjectId(seekerId) } },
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
        { $match: { reviewedID: new Types.ObjectId(seekerId) } },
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
    } catch (err) {
      next(err);
    }
  };

  // ================= HELPER =================
  private async _updateSeekerAverageRating(
    seekerId: Types.ObjectId,
    session?: mongoose.ClientSession,
  ) {
    const agg = await this._ratingModel.aggregate([
      { $match: { reviewedID: new Types.ObjectId(seekerId) } },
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

    await this._seekerModel.findOneAndUpdate(
      { _id: seekerId },
      {
        averageRating: avg,
        ratingsCount: count,
      },
      options,
    );
  }
}

export default new RatingService();
