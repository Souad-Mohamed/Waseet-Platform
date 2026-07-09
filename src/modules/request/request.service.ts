import { Request, Response, NextFunction } from "express";
import { offerRepository } from "../../DB/repositories/offers.repository";
import offerModel from "../../DB/models/offers.model";
import { requestRepository } from "../../DB/repositories/request.repository";
import requestModel, { RequestStatus } from "../../DB/models/request.model";
import { requestMediaRepository } from "../../DB/repositories/requestMedia.repository";
import requestMediaModel from "../../DB/models/requestMedia.model";
import { Server, Socket } from "socket.io";
import { connectingSockets, getIo } from "../Gateway/gateway";
import { seekerJobsRepository } from "../../DB/repositories/seekerJobs.repository";
import seekerJobsModel from "../../DB/models/seekerJobs.model";
import { userRepository } from "../../DB/repositories/user.repository";
import userModel from "../../DB/models/user.model";
import { WalletRepository } from "../../DB/repositories/wallet.repository";
import walletModel from "../../DB/models/wallet.model";
import { WalletTransactionRepository } from "../../DB/repositories/walletTranscation.repository";
import walletTransactionModel from "../../DB/models/walletTransaction.model";
import seekerModel from "../../DB/models/seeker.model";
import { seekerRepository } from "../../DB/repositories/seeker.repository";
import offerService from "../offer/offer.service";
import { RatingRepository } from "../../DB/repositories/rating.repository";
import ratingModel from "../../DB/models/rating.model";


import { chatRepository } from "../../DB/repositories/chat.repository";
import chatModel, { ChatType } from "../../DB/models/chat.model";

class RequestService {
  private _chatModel = new chatRepository(chatModel);
  private _offerModel = new offerRepository(offerModel);
  private _requestModel = new requestRepository(requestModel);
  private _requestMediaModel = new requestMediaRepository(requestMediaModel);
  private _seekerJobsModel = new seekerJobsRepository(seekerJobsModel);
  private _userModel = new userRepository(userModel);
  private _walletTxModel   = new WalletTransactionRepository(walletTransactionModel);
  private _seekerModel     = new seekerRepository(seekerModel);
  private _ratingModel = new RatingRepository(ratingModel);
  constructor() {}

  //=========================================== REST API ===========================================
  // GET /api/requests/available
  getAllRequests = async (req: Request, res: Response, next: NextFunction) => {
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
          $in: [RequestStatus.pending, RequestStatus.underReview, RequestStatus.inProgress],
        },
      })
      .populate("clientID", "firstName lastName");

    return res.status(200).json({
      success: true,
      count: requests.length,
      data: requests,
    });

  } catch (err) {
    console.error("Error fetching available requests:", err);
    return res.status(500).json({
      success: false,
      message: "Server Error",
    });
  }
};
  //================= تفاصيل الطلب =================
  // GET /api/requests/:id/details
  getRequestDetails = async (
    req: Request,
    res: Response,
    next: NextFunction,
  ) => {
    try {
      const requestId = req.params.id;

      // جلب الطلب مع بيانات العميل
      const request = await this._requestModel
        .findOne({ _id: requestId })
        .populate("clientID", "firstName lastName");

      if (!request) {
        return res
          .status(404)
          .json({ success: false, message: "Request not found" });
      }

      // جلب جميع الميديا المرتبطة بالطلب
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
    } catch (err) {
      console.error("Error fetching request details:", err);
      return res.status(500).json({ success: false, message: "Server Error" });
    }
  };
//========================= getClientProfileFromRequest =========================
  getClientProfileFromRequest = async (
    req: Request,
    res: Response,
    next: NextFunction,
  ) => {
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
        requestStatus: RequestStatus.completed,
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
    } catch (err: any) {
      console.error("Error fetching client profile:", err);
      return res.status(500).json({
        success: false,
        message: "Server Error",
        error: err.message,
      });
    }
  };
//========================= createRequest =========================
  createRequest = async (req: Request, res: Response, next: NextFunction) => {
    try {
      const { clientID, jobID, title, description, location, media } = req.body;

      // التحقق من الحقول المطلوبة الأساسية
      if (!clientID || !jobID || !title || !description || !location) {
        return res.status(400).json({
          success: false,
          message: "Missing required fields: clientID, jobID, title, description, location",
        });
      }

      // ✅ إنشاء الطلب (Request)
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

    // ✅ التعامل مع الميديا لو موجودة
    let mediaDocuments = [];
    if (media && Array.isArray(media) && media.length > 0) {
      // media expected to be an array of { mediaURL, mediaType }
      const mediaToInsert = media.map((item: any) => ({
        requestID: createdRequest._id,
        mediaType: item.mediaType,
        mediaURL: item.mediaURL,
      }));
      mediaDocuments = await requestMediaModel.insertMany(mediaToInsert);
    }

    // ✅ إرسال الطلب للفنيين عبر Socket.IO
    const seekers = await this._seekerJobsModel.find({ jobId: jobID });
    const io = getIo();

    for (const seeker of seekers) {
      const sockets = connectingSockets.get(seeker.userId.toString());
      if (sockets) {
        sockets.forEach((socketId) => {
          io.to(socketId).emit("newRequest", {
            request,
            media: mediaDocuments, // إرسال ملفات الميديا مع الطلب في نفس الحدث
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
  } catch (error) {
    next(error);
  }
  };
//================= Delete request =================
  deleteRequest = async (
  req: Request,
  res: Response,
  next: NextFunction,
) => {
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

    // ✅ صاحب الطلب بس اللي يقدر يلغيه
    if (request.clientID.toString() !== user._id.toString()) {
      return res.status(403).json({
        success: false,
        message: "You can't cancel this request",
      });
    }

    // ✅ منع إعادة الكنسل لو اتكنسل قبل كده
    if (request.requestStatus === RequestStatus.canceled) {
      return res.status(400).json({
        success: false,
        message: "Request is already canceled",
      });
    }

    // ✅ لو الطلب inProgress اتحقق من الـ 10 دقايق
  if (request.requestStatus === RequestStatus.inProgress) {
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

    // ✅ بدل الحذف يتحول لـ canceled ويتمسح بعد أسبوع
    const deleteDate = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000);
    
    request.requestStatus = RequestStatus.canceled;
    request.deleteAt = deleteDate;
    await request.save();

    // ✅ الميديا المرتبطة بالطلب هتتمسح في نفس الوقت
    await requestMediaModel.updateMany(
      { requestID: requestId },
      { $set: { deleteAt: deleteDate } },
    );

    // ================= SOCKET =================
    const io = getIo();

    const offers = await this._offerModel.find({ requestID: requestId });

    for (const offer of offers) {
      const sockets = connectingSockets.get(offer.seekerID.toString());
      if (sockets) {
        sockets.forEach((socketId) => {
          io.to(socketId).emit("requestCanceled", { requestId });
        });
      }
    }
    // ==========================================

    return res.status(200).json({
      success: true,
      message: "Request canceled successfully",
    });
  } catch (error) {
    next(error);
  }
  };
//================= Complete request =================
  completeRequest = async (req: Request, res: Response, next: NextFunction) => {
    try {
      const { requestId } = req.params;
      const userPhone     = req.decoded?.phone;

      const user = await this._userModel.findOne({ phone: userPhone });
      if (!user)
        return res.status(404).json({ success: false, message: "User not found" });

      const request = await this._requestModel.findOne({ _id: requestId });
      if (!request)
        return res.status(404).json({ success: false, message: "Request not found" });

      // ✅ بس صاحب الطلب يقدر يكمّله
      if (request.clientID.toString() !== user._id.toString()) {
        return res.status(403).json({ success: false, message: "You can't complete this request" });
      }

      // ✅ لازم يكون inProgress الأول
      if (request.requestStatus !== RequestStatus.inProgress) {
        return res.status(400).json({
          success: false,
          message: "Request must be inProgress to be completed",
        });
      }

      // ✅ update request status
      await this._requestModel.findOneAndUpdate(
        { _id: requestId },
        { requestStatus: RequestStatus.completed }
      );

      // ✅ جيب الـ accepted offer عشان تخصم من محفظة الـ seeker
      const acceptedOffer = await this._offerModel.findOne({
        requestID:   request._id,
        offerStatus: "accepted",
      });

      if (acceptedOffer) {
        // خصم النسبة (10%) من محفظة الـ seeker
        await offerService.deductWalletOnCompletion(acceptedOffer._id.toString());
      }

      // ================= SOCKET =================
      const io = getIo();

      if (acceptedOffer) {
        const seekerSockets = connectingSockets.get(acceptedOffer.seekerID.toString());
        if (seekerSockets) {
          seekerSockets.forEach((socketId) => {
            io.to(socketId).emit("requestCompleted", {
              requestId,
              message: "تم إكمال الطلب بنجاح",
            });
          });
        }
      }
      // ==========================================

      return res.status(200).json({
        success: true,
        message: "تم إكمال الطلب بنجاح ✅",
      });
    } catch (error) {
      next(error);
    }
  };
   getLastClientRequest = async (
    req: Request,
    res: Response,
    next: NextFunction,
  ) => {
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
        const seeker = acceptedOffer.seekerID as any;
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
            createdAt: (request as any).createdAt,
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
    } catch (error) {
      next(error);
    }
  };
}

export default new RequestService();
