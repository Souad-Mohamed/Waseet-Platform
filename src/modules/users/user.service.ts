import { NextFunction, Request, Response } from "express";
import { userRepository } from "../../DB/repositories/user.repository";
import userModel, {
  AccountStatus,
  VerificationStatus,
} from "../../DB/models/user.model";
import { GenerateOTP } from "../../service/sendOtp";
import { Compare, Hash } from "../../utils/hash";
import { otpRepository } from "../../DB/repositories/otp.repository";
import otpModel from "../../DB/models/otp.model";
import { sendWhatsAppOTP } from "../../service/sendwhatsApp";
import { generateToken } from "../../utils/token";
import { v4 as uuidv4 } from "uuid";
import AppError from "../../utils/classError";
import { SendOtpSchemaType, VerifyOtpSchemaType } from "./user.validation";
import seekerModel from "../../DB/models/seeker.model";
import seekerJobsModel from "../../DB/models/seekerJobs.model";
import { seekerRepository } from "../../DB/repositories/seeker.repository";
import { seekerJobsRepository } from "../../DB/repositories/seekerJobs.repository";
import {
  createUploadFilrPresignedUrl,
  uploadFile,
} from "../../utils/s3.config";
import { eventEmitter } from "../../utils/events";
import { uploadToCloudinary } from "../../middleware/multer.cloud";
import userVerificationModel from "../../DB/models/userVerification.model";
import { userVerificationRepository } from "../../DB/repositories/userVerification.repository";

import offerModel from "../../DB/models/offers.model";
import { offerRepository } from "../../DB/repositories/offers.repository";
import { RequestStatus } from "../../DB/models/request.model";

class UserService {
  private _userModel = new userRepository(userModel);
  private _otpModel = new otpRepository(otpModel);
  private _seekerModel = new seekerRepository(seekerModel);
  private _seekerJobsModel = new seekerJobsRepository(seekerJobsModel);
  private _verificationModel = new userVerificationRepository(
    userVerificationModel,
  );
  private _offerModel      = new offerRepository(offerModel);
  constructor() {}

  //*************** send otp ***************
  sendOtp = async (req: Request, res: Response, next: NextFunction) => {
    const { phone }: SendOtpSchemaType = req.body;

    const existingOtp = await this._otpModel.findOne({ phone });

    // Check if blocked
    if (existingOtp?.blockedUntil && existingOtp.blockedUntil > new Date()) {
      throw new AppError(
        `Too many attempts. Try again after ${existingOtp.blockedUntil}`,
        403,
      );
    }

    // Check if OTP still valid (prevent spam)
    if (existingOtp?.expireAt && existingOtp.expireAt > new Date()) {
      throw new AppError("You can request a new OTP after 2 minutes", 400);
    }

    const otp = await GenerateOTP();
    console.log(otp);
    const hashedOTP = await Hash(String(otp));

    // Create or update OTP record
    await this._otpModel.findOneAndUpdate(
      { phone },
      {
        otp: hashedOTP,
        expireAt: new Date(Date.now() + 2 * 60 * 1000), // 2 minutes
        attempts: 0, // reset attempts
        blockedUntil: null, // remove old block if exists
      },
      { upsert: true, new: true },
    );

    // Send OTP via WhatsApp
    await sendWhatsAppOTP(phone, String(otp));

    return res.status(200).json({ message: "OTP sent successfully" });
  };
  //************ verify otp *****************
  verifyOtp = async (req: Request, res: Response, next: NextFunction) => {
    const { phone, otp }: VerifyOtpSchemaType = req.body;

    const otpRecord = await this._otpModel.findOne({ phone });

    if (!otpRecord) {
      throw new AppError("Invalid or expired OTP", 400);
    }

    const isMatch = await Compare(String(otp), otpRecord.otp);

    if (!isMatch) {
      const newAttempts = otpRecord.attempts + 1;

      if (newAttempts >= 5) {
        await this._otpModel.findOneAndUpdate(
          { phone },
          {
            attempts: newAttempts,
            blockedUntil: new Date(Date.now() + 24 * 60 * 60 * 1000),
          },
        );
        throw new AppError(
          "Too many wrong attempts. You are blocked for 1 Day.",
          403,
        );
      }

      await this._otpModel.findOneAndUpdate(
        { phone },
        { attempts: newAttempts },
      );

      throw new AppError(`Invalid OTP. Attempts left: ${5 - newAttempts}`, 400);
    }

    // OTP Correct
    await this._otpModel.deleteOne({ phone });

    // 🔍 Check if user already exists
    const existingUser = await this._userModel.findOne({ phone });

    const jwtid = uuidv4();

    if (existingUser) {
      //LOGIN
      const access_token = await generateToken({
        payload: {
          userId: existingUser._id,
          phone: existingUser.phone,
          userType: existingUser.userType,
          accountStatus: existingUser.accountStatus,
        },
        signature: process.env.ACCESS_TOKEN_USER!,
        options: { expiresIn: "1y", jwtid },
      });

      const refresh_token = await generateToken({
        payload: { userId: existingUser._id },
        signature: process.env.REFRESH_TOKEN_USER!,
        options: { expiresIn: "1y", jwtid },
      });

      return res.status(200).json({
        message: "Login successfully",
        userType: existingUser.userType,
        access_token,
        refresh_token,
      });
    } else {
      // REGISTRATION

      const access_token = await generateToken({
        payload: {
          phone,
          profilePending: true,
        },
        signature: process.env.ACCESS_TOKEN_USER!,
        options: { expiresIn: "1y", jwtid }, // قصير العمر
      });

      return res.status(200).json({
        message: "OTP verified successfully",
        access_token,
      });
    }
  };
  //************** select-type ******************
  selectType = async (req: Request, res: Response, next: NextFunction) => {
    try {
      const { userType } = req.body;
      const phone = req.decoded?.phone;

      if (!phone) {
        return res.status(401).json({
          success: false,
          message: "Unauthorized",
        });
      }

      // 🔥 check user exists first (important safety)
      const existingUser = await this._userModel.findOne({ phone });

      if (existingUser) {
        return res.status(400).json({
          success: false,
          message: "User already exists",
        });
      }

      // 🔥 IMPORTANT: do NOT send empty location object
      const newUserData: any = {
        phone,
        userType,
        accountStatus: AccountStatus.pending_profile,
      };

      const newUser = await this._userModel.create(newUserData);

      return res.status(201).json({
        success: true,
        message: "User type selected successfully",
        userId: newUser._id,
      });
    } catch (error) {
      next(error);
    }
  };
  // ================= Get User Profile =================
  getUserProfile = async (req: Request, res: Response, next: NextFunction) => {
    const userPhone = req.decoded?.phone;
    if (!userPhone)
      return res.status(401).json({ success: false, message: "Unauthorized" });

    const user = await this._userModel.findOne({ phone: userPhone });
    if (!user)
      return res
        .status(404)
        .json({ success: false, message: "User not found" });

    const seeker = await this._seekerModel.findOne({ userId: user._id });

    const jobs = await this._seekerJobsModel
      .find({ userId: user._id })
      .populate("jobId", "jobName");

    // ✅ عدد الشغلانات المكتملة
    const completedOffers = await this._offerModel
      .find({
        seekerID: seeker?._id,
        offerStatus: "accepted",
      })
      .populate({
        path: "requestID",
        match: {
          requestStatus: RequestStatus.completed,
        },
      });

    const completedJobs = completedOffers.filter(
      (offer: any) => offer.requestID
    ).length;

    const profile = {
      firstName: user.firstName,
      lastName: user.lastName,
      age: user.age,
      gender: user.gender,
      city: user.city,
      location: user.location,
      type: seeker?.type || null,
      bio: seeker?.bio || null,
      jobs: jobs.map((j) => (j.jobId as any)?.jobName),
      completedJobs,
      createdAt: (seeker as any)?.createdAt || (user as any).createdAt,
    };

    return res.status(200).json({ success: true, profile });
  };
  // ================= Update User Profile =================
  updateUser = async (req: Request, res: Response, next: NextFunction) => {
    const phone = req.decoded?.phone;

    const user = await this._userModel.findOne({ phone });
    if (!user) {
      return res.status(404).json({ message: "User not found" });
    }

    const { type, bio, ...userData } = req.body;

    const updatedUser = await this._userModel.findOneAndUpdate(
      { phone },
      userData,
      { new: true },
    );

    if (user.userType === "jobseeker" && (type || bio)) {
      await this._seekerModel.findOneAndUpdate(
        { userId: user._id },
        { ...(type && { type }), ...(bio && { bio }) },
        { new: true, upsert: true },
      );
    }

    res.status(200).json({
      message: "User updated successfully",
      user: updatedUser,
      bio,
      type,
    });
  };
  //========= upload profile image =========
  upload = async (req: Request, res: Response, next: NextFunction) => {
    const { originalname, ContentType } = req.body;
    const { key, url } = await createUploadFilrPresignedUrl({
      originalname,
      ContentType,
      path: `user/${req.decoded?.phone}/coverImages`,
    });
    const user = await this._userModel.findOne({
      phone: req.decoded?.phone,
    });

    await this._userModel.updateOne(
      { phone: user?.phone! },
      {
        profileImage: key,
        tempProfileImage: user?.profileImage,
      },
    );
    eventEmitter.emit("uploadProfileImage", {
      userId: user?._id!,
      oldKey: user?.profileImage!,
      key,
      expiresIn: 60,
    });
    return res.status(200).json({ message: "success", url });
  };
  //======================================================
  updateFCMToken = async (req: Request, res: Response) => {
    const phone = req.decoded?.phone;
    const { fcmToken } = req.body;

    if (!fcmToken) {
      return res.status(400).json({
        success: false,
        message: "FCM token is required",
      });
    }

    await this._userModel.findByIdAndUpdate(
      { phone },
      {
        fcmToken,
      },
    );

    return res.json({
      success: true,
      message: "FCM token updated",
    });
  };
  //============= verification account =========
  verifyAccount = async (req: any, res: Response, next: NextFunction) => {
    try {
      const phone = req.decoded?.phone;

      const user = await this._userModel.findOne({ phone });

      if (!user) {
        return res.status(404).json({ message: "User not found" });
      }

      const existingVerification = await this._verificationModel.findOne({
        userID: user._id,
      });

      if (existingVerification) {
        return res.status(400).json({
          success: false,
          message: "تم رفع بيانات التوثيق بالفعل",
        });
      }

      const files = req.files as {
        [fieldname: string]: Express.Multer.File[];
      };

      const idCard = files?.idCard?.[0];
      const commercial = files?.commercialRegister?.[0];

      // ✅ validation حسب النوع
      if (!idCard) {
        return res.status(400).json({
          message: "لازم ترفع صورة البطاقة",
        });
      }

      if (user.userType === "employer" && !commercial) {
        return res.status(400).json({
          message: "لازم ترفع السجل التجاري",
        });
      }

      // ✅ upload
      const idCardUrl = await uploadToCloudinary(idCard);
      let commercialUrl = null;

      if (commercial) {
        commercialUrl = await uploadToCloudinary(commercial);
      }

      // ✅ save verification
      const verification = await this._verificationModel.create({
        userID: user._id,
        nationalIDImage: idCardUrl,
        commercialRegisterImage: commercialUrl,
        status: VerificationStatus.pending,
      });

      // ✅ update user status
      await this._userModel.findByIdAndUpdate(user._id, {
        verificationStatus: VerificationStatus.underReview,
      });

      return res.json({
        success: true,
        message: "تم رفع المستندات وسيتم مراجعتها خلال 24 ساعة ⏳",
        data: verification,
      });
    } catch (error) {
      next(error);
    }
  };
  //========== ADMIN :REVIEW VERIFICATION =========
  reviewVerification = async (req: Request, res: Response) => {
    try {
      const { id } = req.params;
      const { status } = req.body; // verified | reject

      //validate status
      const allowedStatus = ["verified", "rejected"];
      if (!allowedStatus.includes(status)) {
        return res.status(400).json({
          success: false,
          message: "Invalid status",
        });
      }

      const verification = await this._verificationModel.findOne({ _id: id });

      if (!verification) {
        return res.status(404).json({
          success: false,
          message: "Verification not found",
        });
      }

      //  منع التعديل لو already approved
      if (verification.status === VerificationStatus.verified) {
        return res.status(400).json({
          success: false,
          message: "Already verified",
        });
      }

      //  update verification
      verification.status = status;
      await verification.save();

      //  update user
      let verificationStatus;

      if (status === "verified") {
        verificationStatus = VerificationStatus.verified;
      } else {
        verificationStatus = VerificationStatus.rejected;
      }

      await this._userModel.findByIdAndUpdate(verification.userID, {
        verificationStatus,
      });

      return res.json({
        success: true,
        message: `Verification ${status} successfully`,
      });
    } catch (error) {
      return res.status(500).json({
        success: false,
        message: "Server error",
      });
    }
  };
}

export default new UserService();
