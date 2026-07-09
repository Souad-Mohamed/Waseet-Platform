

import { Request, Response, NextFunction } from "express";
import { offerRepository } from "../../DB/repositories/offers.repository";
import offerModel, { OfferStatus } from "../../DB/models/offers.model";
import { requestRepository } from "../../DB/repositories/request.repository";
import requestModel, { RequestStatus } from "../../DB/models/request.model";
import mongoose from "mongoose";
import { seekerRepository } from "../../DB/repositories/seeker.repository";
import seekerModel, { SeekerType } from "../../DB/models/seeker.model";
import { userRepository } from "../../DB/repositories/user.repository";
import userModel from "../../DB/models/user.model";
import { connectingSockets, getIo } from "../Gateway/gateway";
import { assignmentRepository } from "../../DB/repositories/assignment.repository";
import assignmentModel from "../../DB/models/assignment.model";
import { WalletRepository } from "../../DB/repositories/wallet.repository";
import walletModel, { WalletOwnerType } from "../../DB/models/wallet.model";
import { WalletTransactionRepository } from "../../DB/repositories/walletTranscation.repository";
import walletTransactionModel, {
  TransactionType,
  TransactionStatus,
} from "../../DB/models/walletTransaction.model";


const COMMISSION_RATE = 0.10; // 10%

class OfferService {
  private _offerModel      = new offerRepository(offerModel);
  private _requestModel    = new requestRepository(requestModel);
  private _seekerModel     = new seekerRepository(seekerModel);
  private _userModel       = new userRepository(userModel);
  private _assignmentModel = new assignmentRepository(assignmentModel);
  private _walletModel     = new WalletRepository(walletModel);
  private _walletTxModel   = new WalletTransactionRepository(walletTransactionModel);

  constructor() {}
getOffersBySeeker = async (req: Request, res: Response, next: NextFunction) => {
  try {
    // 1️⃣ جيبي الـ phone من الـ token
    const phone = req.decoded?.phone;

    // 2️⃣ دوري على الـ User بالـ phone
    const user = await this._userModel.findOne({ phone });
    if (!user) {
      return res.status(404).json({ success: false, message: "User not found" });
    }

    // 3️⃣ دوري على الـ Seeker بالـ userId
    const seeker = await this._seekerModel.findOne({ userId: user._id });
    if (!seeker) {
      return res.status(404).json({ success: false, message: "Seeker not found" });
    }


    // 4️⃣ جيبي كل العروض بتاعته
    const offers = await this._offerModel
      .find({ seekerID: seeker._id })
        .populate("requestID", "title location") // بيانات الطلب
        .populate({
          path: "seekerID", // الـ field اللي عايزة تعمليله populate
          select: "userId", // الحقول اللي تحبي تجيبيها من Seeker
          populate: {
            path: "userId", // الحقل جوه الـ Seeker اللي مربوط بالـ User
            select: "firstName lastName", // الحقول اللي عايزة تجيبيها من User
          },
        });

    return res.status(200).json({
      success: true,
      count: offers.length,
      data: offers,
    });
  } catch (err) {
    console.error("Error fetching seeker offers:", err);
    return res.status(500).json({ success: false, message: "Server Error", error: err });
  }
};
  // ================تقديم عرض على طلب===============
  createOffer = async (req: Request, res: Response, next: NextFunction) => {
    try {
      const userPhone = req.decoded?.phone;
      const requestId = req.params.requestId;
      const { price, description } = req.body;

      if (!price) {
        return res.status(400).json({ success: false, message: "يجب تحديد السعر" });
      }

      // ✅ get user
      const user = await this._userModel.findOne({ phone: userPhone });
      if (!user) {
        return res.status(404).json({ success: false, message: "User not found" });
      }

      // ✅ get seeker
      const seeker = await this._seekerModel.findOne({ userId: user._id });
      if (!seeker) {
        return res.status(404).json({ success: false, message: "Seeker profile not found" });
      }

      // ✅ تأكد إن الطلب موجود
      const request = await this._requestModel.findOne({ _id: requestId });
      if (!request) {
        return res.status(404).json({ success: false, message: "Request not found" });
      }

      // ✅ تأكد إن الـ seeker معملش offer على نفس الطلب قبل كده
      const existingOffer = await this._offerModel.findOne({
        requestID: requestId,
        seekerID:  seeker._id,
      });
      if (existingOffer) {
        return res.status(400).json({
          success: false,
          message: "لقد أرسلت عرضاً على هذا الطلب من قبل",
        });
      }

      // ================== Wallet Validation (Technical Seekers Only) ==================
if (seeker.type === SeekerType.technical) {
  const commission = Math.ceil(price * COMMISSION_RATE); // 10% من سعر الـ offer
  const MAX_DEBT   = -100; // أقصى سالب مسموح بيه

  // تأكد إن المحفظة موجودة — لو مش موجودة ننشئها تلقائيًا
  let wallet = await this._walletModel.findOne({ seekerId: seeker._id });
  if (!wallet) {
    wallet = await this._walletModel.create({
      seekerId:     seeker._id,
      ownerType:    WalletOwnerType.seeker,
      credits:      0,
      totalCharged: 0,
      totalUsed:    0,
    });
  }

  const projectedBalance = wallet.credits - commission;

  // ❌ لو هيعدي الـ -100 → ارفض وقوله يشحن
  if (projectedBalance < MAX_DEBT) {
    return res.status(400).json({
      success:        false,
      message:        "رصيد المحفظة غير كافٍ، يرجى شحن المحفظة أولاً",
      currentBalance: wallet.credits,
      required:       commission,
      maxDebt:        MAX_DEBT,
    });
  }

  // ✅ الرصيد كافي أو السالب في الحد المسموح → كمّل
}
// ================================================================================
      // ================================================================================

      // ✅ create offer
      const offer = await this._offerModel.create({
        requestID:   new mongoose.Types.ObjectId(requestId),
        seekerID:    seeker._id,
        price,
        description,
        offerStatus: OfferStatus.pending,
      });

      // ================= SOCKET =================
      const clientId      = request.clientID.toString();
      const clientSockets = connectingSockets.get(clientId);

      if (clientSockets) {
        const io = getIo();
        clientSockets.forEach((socketId) => {
          io.to(socketId).emit("newOffer", {
            offer,
            requestId,
            seeker: { id: seeker._id, name: `${user.firstName} ${user.lastName}` },
          });
        });
      }
      // ==========================================

      return res.status(201).json({
        success: true,
        message: "تم إرسال العرض بنجاح",
        offer,
      });
    } catch (error) {
      next(error);
    }
  };

  // ================عرض جميع العروض================
  getAllOffers = async (req: Request, res: Response, next: NextFunction) => {
    try {
      const offers = await this._offerModel
        .find({ offerStatus: OfferStatus.pending })
        .populate("requestID", "title location")
        .populate({
          path:     "seekerID",
          select:   "userId",
          populate: { path: "userId", select: "firstName lastName" },
        });

      return res.status(200).json({ success: true, count: offers.length, data: offers });
    } catch (err) {
      console.error("Error fetching offers:", err);
      return res.status(500).json({ success: false, message: "Server Error", error: err });
    }
  };

  // ================عرض تفاصيل عرض محدد================
  getOfferDetails = async (req: Request, res: Response, next: NextFunction) => {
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
    } catch (error) {
      next(error);
    }
  };

  // ================قبول العرض================
  acceptOffer = async (req: Request, res: Response, next: NextFunction) => {
    try {
      const { offerId } = req.params;

      const offer = await this._offerModel.findOne({ _id: offerId });
      if (!offer) {
        return res.status(404).json({ success: false, message: "Offer not found" });
      }

      const assignment = await this._assignmentModel.create({
        offerID:  offer._id,
        seekerID: offer.seekerID,
        price:    offer.price,
      });

      await this._offerModel.findOneAndUpdate({ _id: offerId }, { offerStatus: OfferStatus.accepted });
      await this._requestModel.findByIdAndUpdate(offer.requestID, {
        requestStatus: RequestStatus.inProgress,
        acceptedAt: new Date(),
      });

      const io = getIo();

      const seekerSockets = connectingSockets.get(offer.seekerID.toString());
      if (seekerSockets) {
        seekerSockets.forEach((socketId) => {
          io.to(socketId).emit("offerAccepted", { offerId, assignment });
        });
      }

      const otherOffers = await this._offerModel.find({
        requestID: offer.requestID,
        _id:       { $ne: offerId },
      });

      for (const off of otherOffers) {
        const sockets = connectingSockets.get(off.seekerID.toString());
        if (sockets) {
          sockets.forEach((id) => {
            io.to(id).emit("offerRejected", {
              offerId: off._id,
              reason:  "Request already assigned",
            });
          });
        }
      }

      return res.status(200).json({ success: true, message: "Offer accepted ✅", assignment });
    } catch (error) {
      next(error);
    }
  };

  // ================رفض العرض================
  rejectOffer = async (req: Request, res: Response, next: NextFunction) => {
    try {
      const { offerId } = req.params;

      const offer = await this._offerModel.findOne({ _id: offerId });
      if (!offer) {
        return res.status(404).json({ success: false, message: "Offer not found" });
      }

      await this._offerModel.findOneAndUpdate({ _id: offerId }, { offerStatus: "rejected" });

      const io            = getIo();
      const seekerSockets = connectingSockets.get(offer.seekerID.toString());
      if (seekerSockets) {
        seekerSockets.forEach((socketId) => {
          io.to(socketId).emit("offerRejected", { offerId });
        });
      }

      return res.status(200).json({ success: true, message: "Offer rejected ❌" });
    } catch (error) {
      next(error);
    }
  };

  // ============== خصم المحفظة عند اكتمال الطلب ==============
  deductWalletOnCompletion = async (offerId: string): Promise<void> => {
    const offer = await this._offerModel.findOne({ _id: offerId });
    if (!offer) throw new Error("Offer not found");

    const seeker = await this._seekerModel.findOne({ _id: offer.seekerID });
    if (!seeker || seeker.type !== SeekerType.technical) return;

    // ✅ حماية من Duplicate Deduction
    const existingTx = await this._walletTxModel.findOne({
      "meta.offerId": offer._id,

      type:           TransactionType.offer_deduct,
    });
    if (existingTx) return;

    // ✅ احسب النسبة من سعر الـ offer
    const commission   = Math.ceil(offer.price * COMMISSION_RATE); // 10% مقرّب لفوق
    
    // ✅ find or create wallet
    let wallet = await this._walletModel.findOne({ seekerId: seeker._id });
    if (!wallet) {
      wallet = await this._walletModel.create({
        seekerId:     seeker._id,
        ownerType:    WalletOwnerType.seeker,
        credits:      0,
        totalCharged: 0,
        totalUsed:    0,
      });
    }

    const balanceBefore = wallet.credits;
    const balanceAfter  = balanceBefore - commission;

    await this._walletModel.findOneAndUpdate(
      { seekerId: seeker._id },
      { credits: balanceAfter, $inc: { totalUsed: commission } }
    );

    await this._walletTxModel.create({
      walletId:      wallet._id,
      seekerId:      seeker._id,
      type:          TransactionType.offer_deduct,
      amount:        -commission,
      balanceBefore,
      balanceAfter,
      status:        TransactionStatus.success,
      meta: {
        offerId:   offer._id,
        requestId: offer.requestID,
      },
    });
  };
}

export default new OfferService();