import { NextFunction,Request,Response } from "express";
import employerModel, { startOfMonth } from "../../DB/models/employer.model";
import userModel from "../../DB/models/user.model";
import { employerRepository } from "../../DB/repositories/employer.repository";
import { userRepository } from "../../DB/repositories/user.repository";
import { seekerRepository } from "../../DB/repositories/seeker.repository";
import seekerModel from "../../DB/models/seeker.model";
import mongoose from "mongoose";
import { WalletRepository } from "../../DB/repositories/wallet.repository";
import walletModel from "../../DB/models/wallet.model";
import walletTransactionModel, { TransactionStatus, TransactionType } from "../../DB/models/walletTransaction.model";
import { WalletTransactionRepository } from "../../DB/repositories/walletTranscation.repository";


class EmployerService {
   private _userModel = new userRepository(userModel);
   private _employerModel= new employerRepository(employerModel);
   private _seekerModel = new seekerRepository(seekerModel);
   private _walletModel = new WalletRepository(walletModel);
   private _walletTransactionModel = new WalletTransactionRepository(walletTransactionModel);
    constructor() {
        
}
// ================= Get Employer Profile =================
getEmployerProfile = async (req: Request, res: Response, next: NextFunction) => {
    try {
      const userPhone = req.decoded?.phone;
      if (!userPhone)
        return res.status(401).json({ success: false, message: "Unauthorized" });
 
      const user = await this._userModel.findOne({ phone: userPhone });
      if (!user)
        return res.status(404).json({ success: false, message: "User not found" });
 
      const employer = await this._employerModel.findOne({ userID: user._id });
      if (!employer)
        return res.status(404).json({ success: false, message: "Employer not found" });
 
      // نجيب الـ Wallet كمان عشان نعرض الرصيد
      const wallet = await this._walletModel.findOne({ employerId: employer._id });
 
      return res.status(200).json({
        success: true,
        profile: {
          firstName:   user.firstName,
          lastName:    user.lastName,
          age:         user.age,
          gender:      user.gender,
          city:        user.city,
          location:    user.location,
          companyName: employer.companyName || null,
          bio:         employer.bio         || null,
          is_verified: employer.is_verified,
          createdAt:   (employer as any).createdAt || (user as any).createdAt,
          profilePicture: user.profileImage || null,
        },
        wallet: {
          credits:  wallet?.credits      ?? 0,
          totalUsed: wallet?.totalUsed   ?? 0,
        },
      });
    } catch (error) {
      next(error);
    }
  };

// ================= Update Employer Profile =================
updateEmployerProfile = async (req: Request, res: Response, next: NextFunction) => {
    try {
      const userPhone = req.decoded?.phone;
      if (!userPhone)
        return res.status(401).json({ success: false, message: "Unauthorized" });
 
      const user = await this._userModel.findOne({ phone: userPhone });
      if (!user)
        return res.status(404).json({ success: false, message: "User not found" });
 
      const { companyName, bio, ...userData } = req.body;
 
      const updatedUser = await this._userModel.findOneAndUpdate(
        { phone: userPhone },
        userData,
        { new: true }
      );
 
      const updatedEmployer = await this._employerModel.findOneAndUpdate(
        { userID: user._id },
        {
          ...(companyName && { companyName }),
          ...(bio && { bio }),
        },
        { new: true, upsert: true }
      );
 
      return res.status(200).json({
        success: true,
        message: "Employer profile updated successfully",
        profile: {
          firstName:   updatedUser?.firstName,
          lastName:    updatedUser?.lastName,
          age:         updatedUser?.age,
          gender:      updatedUser?.gender,
          city:        updatedUser?.city,
          location:    updatedUser?.location,
          companyName: updatedEmployer?.companyName || null,
          bio:         updatedEmployer?.bio         || null,
          is_verified: updatedEmployer?.is_verified,
        },
      });
    } catch (error) {
      next(error);
    }
  };

//=================== Get Seeker Profile =================
getSeekerProfile = async (req: Request, res: Response, next: NextFunction) => {
  const seekerId = req.params.id;
  const phone    = req.decoded?.phone;

  // ============ READS — بره الـ Transaction ============

  const seeker = await this._seekerModel.findOne({ _id: seekerId });
  if (!seeker)
    return res.status(404).json({ success: false, message: "Seeker not found" });

  const seekerUser = await this._userModel.findOne({ _id: seeker.userId });
  if (!seekerUser)
    return res.status(404).json({ success: false, message: "Seeker user not found" });

  const existUser = await this._userModel.findOne({ phone });
  if (!existUser)
    return res.status(404).json({ success: false, message: "User not found" });

  const employer = await this._employerModel.findOne({ userID: existUser._id });
  if (!employer)
    return res.status(404).json({ success: false, message: "Employer not found" });

  // ============ CASE 1: شافه قبل كده → مجاناً دايماً ============
  const alreadyViewed = employer.phoneViews.some(
    (v: any) => v.seekerId.toString() === seekerId
  );

  if (alreadyViewed) {
    return res.status(200).json({
      success:  true,
      viewType: "already_viewed",
      data: {
        _id:       seeker._id,
        firstName: seekerUser.firstName,
        lastName:  seekerUser.lastName,
        age:       seekerUser.age,
        location:  seekerUser.location,
        bio:       seeker.bio,
        phone:     seekerUser.phone,
      },
    });
  }

  // ============ تحقق من الـ Free Views + Reset الشهري ============
  const now            = new Date();
  const thisMonthStart = startOfMonth(now);
  const lastResetAt    = new Date(employer.freeViews.resetAt);

  // لو الشهر اتغير → نصفّر العداد
  const shouldReset = lastResetAt < thisMonthStart;
  const currentFreeCount = shouldReset ? 0 : employer.freeViews.count;
  const FREE_LIMIT = 3;

  // ============ CASE 2: لسه عنده Free Views ============
  if (currentFreeCount < FREE_LIMIT) {
    // نحدّث العداد
    await this._employerModel.findByIdAndUpdate(employer._id, {
      $set: {
        "freeViews.count":   currentFreeCount + 1,
        "freeViews.resetAt": shouldReset ? thisMonthStart : employer.freeViews.resetAt,
      },
      $push: {
        phoneViews: {
          seekerId:      new mongoose.Types.ObjectId(seekerId),
          firstViewedAt: now,
        },
      },
    });

    return res.status(200).json({
      success:          true,
      viewType:         "free",
      freeViewsUsed:    currentFreeCount + 1,
      freeViewsRemaining: FREE_LIMIT - (currentFreeCount + 1),
      data: {
        _id:       seeker._id,
        firstName: seekerUser.firstName,
        lastName:  seekerUser.lastName,
        age:       seekerUser.age,
        location:  seekerUser.location,
        bio:       seeker.bio,
        phone:     seekerUser.phone,
      },
    });
  }

  // ============ CASE 3: خلصت الـ Free Views → Wallet ============
  const wallet = await this._walletModel.findOne({ employerId: employer._id });

  if (!wallet || wallet.credits < 1) {
    return res.status(402).json({
      success: false,
      message: "Free views exhausted. Please subscribe to a plan.",
      credits: wallet?.credits ?? 0,
      freeViewsUsed:      FREE_LIMIT,
      freeViewsRemaining: 0,
      freeViewsResetsAt:  new Date(thisMonthStart.getFullYear(), thisMonthStart.getMonth() + 1, 1),
    });
  }

  // ============ WRITES — جوه Transaction ============
  const session = await mongoose.startSession();
  session.startTransaction();

  try {
    const updatedWallet = await this._walletModel.findByIdAndUpdate(
      wallet._id,
      { $inc: { credits: -1, totalUsed: 1 } },
      { new: true, session }
    );

    if (!updatedWallet) throw new Error("Wallet update failed");
await this._walletTransactionModel.createOne(
  {
    walletId:      wallet._id,
    employerId:    employer._id,
    type:          TransactionType.phone_view_deduct,
    amount:        -1,
    balanceBefore: wallet.credits,
    balanceAfter:  updatedWallet.credits,
    status:        TransactionStatus.success,
    meta:          { seekerId: seekerUser._id },
  },
  session
);

    await this._employerModel.findByIdAndUpdate(
      employer._id,
      {
        $push: {
          phoneViews: {
            seekerId:      new mongoose.Types.ObjectId(seekerId),
            firstViewedAt: now,
          },
        },
      },
      { session }
    );

    await session.commitTransaction();

    return res.status(200).json({
      success:          true,
      viewType:         "paid",
      remainingCredits: updatedWallet.credits,
      data: {
        _id:       seeker._id,
        firstName: seekerUser.firstName,
        lastName:  seekerUser.lastName,
        age:       seekerUser.age,
        location:  seekerUser.location,
        bio:       seeker.bio,
        phone:     seekerUser.phone,
      },
    });

  } catch (error) {
    await session.abortTransaction();
    next(error);
  } finally {
    session.endSession();
  }
};

}
export default new EmployerService();