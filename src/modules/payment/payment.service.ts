// import { NextFunction, Request, Response } from "express";
// import axios from "axios";
// import crypto from "crypto";
// import mongoose from "mongoose";

// import paymentOrderModel                     from "../../DB/models/paymentOrder.model";
// import subscriptionPlanModel                 from "../../DB/models/subscriptionPlan.model";
// import walletModel                           from "../../DB/models/wallet.model";
// import walletTransactionModel                from "../../DB/models/walletTransaction.model";
// import employerModel                         from "../../DB/models/employer.model";
// import userModel                             from "../../DB/models/user.model";


// import { PaymentStatus, PaymentMethod }      from "../../DB/models/paymentOrder.model";
// import { TransactionType, TransactionStatus } from "../../DB/models/walletTransaction.model";
// import { SubscriptionPlanRepository } from "../../DB/repositories/subscriptionPlan.repository";
// import { WalletRepository } from "../../DB/repositories/wallet.repository";
// import { PaymentRepository } from "../../DB/repositories/payment.repository";
// import { userRepository } from "../../DB/repositories/user.repository";
// import { employerRepository } from "../../DB/repositories/employer.repository";
// import { WalletTransactionRepository } from "../../DB/repositories/walletTranscation.repository";


// class PaymentService {
//   private _paymentOrderModel    = new PaymentRepository(paymentOrderModel);
//   private _planModel            = new SubscriptionPlanRepository(subscriptionPlanModel);
//   private _walletModel          = new WalletRepository(walletModel);
//   private _transactionModel     = new WalletTransactionRepository(walletTransactionModel);
//   private _employerModel        = new employerRepository(employerModel);
//   private _userModel            = new userRepository(userModel);



//   initiatePayment = async (req: Request, res: Response, next: NextFunction) => {
//   try {
//     const phone = req.decoded?.phone;
//     const { planId, method } = req.body;

//     const user = await this._userModel.findOne({ phone });
//     if (!user)
//       return res.status(404).json({ success: false, message: "User not found" });

//     const employer = await this._employerModel.findOne({ userID: user._id });
//     if (!employer)
//       return res.status(404).json({ success: false, message: "Employer not found" });

//     const plan = await this._planModel.findOne({ _id: planId, isActive: true });
//     if (!plan)
//       return res.status(404).json({ success: false, message: "Plan not found or inactive" });

//     // Auth
//     const authRes = await axios.post("https://accept.paymob.com/api/auth/tokens", {
//       api_key: process.env.PAYMOB_API_KEY,
//     });

//     const authToken = authRes.data.token;

//     // Order
//     const orderRes = await axios.post(
//       "https://accept.paymob.com/api/ecommerce/orders",
//       {
//         auth_token: authToken,
//         delivery_needed: false,
//         amount_cents: plan.price * 100,
//         currency: "EGP",
//         items: [],
//       }
//     );

//     const paymobOrderId = String(orderRes.data.id);

//     // 🔥 FIX: strict integration selection
//     const integrationId = this._resolveIntegrationId(method);

//     console.log("METHOD:", method);
//     console.log("INTEGRATION ID:", integrationId);
// console.log("METHOD:", method);
// console.log("CARD ID:", process.env.PAYMOB_CARD_INTEGRATION_ID);
// console.log("WALLET ID:", process.env.PAYMOB_WALLET_INTEGRATION_ID);
// console.log("USED ID:", integrationId);
//     const paymentKeyRes = await axios.post(
//       "https://accept.paymob.com/api/acceptance/payment_keys",
//       {
//         auth_token: authToken,
//         amount_cents: plan.price * 100,
//         expiration: 3600,
//         order_id: paymobOrderId,
//         integration_id: integrationId,
//         currency: "EGP",
//         billing_data: {
//           first_name: user.firstName || "N/A",
//           last_name: user.lastName || "N/A",
//           phone_number: user.phone,
//           email: "N/A",
//           street: "N/A",
//           city: user.city || "N/A",
//           country: "EG",
//           floor: "N/A",
//           building: "N/A",
//           apartment: "N/A",
//         },
//       }
//     );

//     const paymentKey = paymentKeyRes.data.token;

//     await this._paymentOrderModel.create({
//       employerId: employer._id,
//       planId: plan._id,
//       amount: plan.price,
//       method,
//       paymobOrderId,
//       status: PaymentStatus.pending,
//       walletCharged: false,
//     });

//     return res.status(200).json({
//       success: true,
//       paymentKey,
//       iframeUrl: `https://accept.paymob.com/api/acceptance/iframes/${process.env.PAYMOB_IFRAME_ID}?payment_token=${paymentKey}`,
//     });

//   } catch (error) {
//     next(error);
//   }
// };

//   // ================= Paymob Webhook =================
//   // POST /payments/webhook  ← URL بتحطيه في Paymob Dashboard
//   // paymobWebhook = async (req: Request, res: Response) => {
//   //   try {
//   //     console.log("🔥 WEBHOOK HIT");
//   //   console.log("BODY:", req.body);
//   //     const hmac = req.query.hmac as string;
//   //     const obj  = req.body.obj;

//   //     // 1. نتحقق إن الـ Request فعلاً من Paymob عن طريق HMAC
//   //      // ✅ تجاهل HMAC في Development بس
//   //   if (process.env.NODE_ENV !== "development") {
//   //     if (!this._verifyHmac(obj, hmac)) {
//   //       return res.status(401).json({ success: false, message: "Invalid HMAC" });
//   //     }
//   //   }

//   //     // 2. لو الدفع فشل → نحدّث الـ Order بس ونخرج
//   //     if (!obj.success || obj.error_occured || obj.is_refunded) {
//   //       await this._paymentOrderModel.findOneAndUpdate(
//   //         { paymobOrderId: String(obj.order.id) },
//   //         { status: PaymentStatus.failed, paymobTxnId: String(obj.id) },
//   //         { new: true }
//   //       );
//   //       // لازم نرجع 200 دايماً عشان Paymob ميعيدش الـ Webhook
//   //       return res.sendStatus(200);
//   //     }

//   //     // 3. نجيب الـ PaymentOrder
//   //     const paymentOrder = await this._paymentOrderModel.findOne({
//   //       paymobOrderId: String(obj.order.id),
//   //     });

//   //     if (!paymentOrder) {
//   //       console.error("Webhook: PaymentOrder not found", obj.order.id);
//   //       return res.sendStatus(200);
//   //     }

//   //     // 4. Idempotency Guard — لو الـ Wallet اتشحن قبل كده (Duplicate Webhook) نخرج
//   //     if (paymentOrder.walletCharged) {
//   //       return res.sendStatus(200);
//   //     }

//   //     // 5. نجيب الباقة
//   //     const plan = await this._planModel.findOne({ _id: paymentOrder.planId });
//   //     if (!plan) {
//   //       console.error("Webhook: Plan not found", paymentOrder.planId);
//   //       return res.sendStatus(200);
//   //     }

//   //     // 6. Atomic Transaction — شحن الـ Wallet + تسجيل الحركة
//   //     const session = await mongoose.startSession();
//   //     session.startTransaction();

//   //     try {
//   //       // شحن أو إنشاء الـ Wallet
//   //       const walletBefore = await this._walletModel.findOne({
//   //         employerId: paymentOrder.employerId,
//   //       });
//   //       const creditsBefore = walletBefore?.credits ?? 0;

//   //       const wallet = await this._walletModel.findOneAndUpdate(
//   //         { employerId: paymentOrder.employerId },
//   //         {
//   //           $inc: {
//   //             credits:      plan.credits,
//   //             totalCharged: plan.credits,
//   //           },
//   //         },
//   //         { new: true, upsert: true, session }
//   //       );

//   //       // تسجيل الـ Transaction
//   //       const txn = new walletTransactionModel({
//   //         walletId:      wallet!._id,
//   //         employerId:    paymentOrder.employerId,
//   //         type:          TransactionType.subscription_charge,
//   //         amount:        plan.credits,
//   //         balanceBefore: creditsBefore,
//   //         balanceAfter:  wallet!.credits,
//   //         status:        TransactionStatus.success,
//   //         meta: {
//   //           planId:     plan._id,
//   //           paymentRef: String(obj.id),
//   //         },
//   //       });
//   //       await txn.save({ session });

//   //       // تحديث الـ PaymentOrder
//   //       await this._paymentOrderModel.findByIdAndUpdate(
//   //         paymentOrder._id,
//   //         {
//   //           status:        PaymentStatus.success,
//   //           paymobTxnId:   String(obj.id),
//   //           walletCharged: true,
//   //           method:        this._resolveMethod(obj.source_data?.type),
//   //         },
//   //         { session }
//   //       );

//   //       await session.commitTransaction();
//   //       return res.sendStatus(200);

//   //     } catch (txnError) {
//   //       await session.abortTransaction();
//   //       // نسجل الـ Error بس نرجع 200 عشان Paymob ميعيدش الإرسال ب error
//   //       console.error("Webhook Transaction Error:", txnError);
//   //       return res.sendStatus(200);
//   //     } finally {
//   //       session.endSession();
//   //     }

//   //   } catch (error) {
//   //     console.error("Webhook Error:", error);
//   //     // دايماً 200 لـ Paymob
//   //     return res.sendStatus(200);
//   //   }
//   // };



// //   paymobWebhook = async (req: Request, res: Response) => {
// //   try {
// //     console.log("🔥 WEBHOOK HIT");
// //     console.log("BODY:", req.body);

// //     const hmac = req.query.hmac as string;
// //     const obj = req.body.obj;

// //     // 1. HMAC check (dev bypass)
// //     if (process.env.NODE_ENV !== "development") {
// //       if (!this._verifyHmac(obj, hmac)) {
// //         return res.status(401).json({ success: false, message: "Invalid HMAC" });
// //       }
// //     }

// //     // 2. Failed payment
// //     if (!obj.success || obj.error_occured || obj.is_refunded) {
// //       await this._paymentOrderModel.findOneAndUpdate(
// //         { paymobOrderId: String(obj.order.id) },
// //         {
// //           status: PaymentStatus.failed,
// //           paymobTxnId: String(obj.id),
// //         }
// //       );

// //       return res.sendStatus(200);
// //     }

// //     // 3. Get payment order
// //     const paymentOrder = await this._paymentOrderModel.findOne({
// //       paymobOrderId: String(obj.order.id),
// //     });

// //     if (!paymentOrder) {
// //       console.error("Webhook: PaymentOrder not found", obj.order.id);
// //       return res.sendStatus(200);
// //     }

// //     // 4. Idempotency check
// //     if (paymentOrder.walletCharged) {
// //       return res.sendStatus(200);
// //     }

// //     // 5. Get plan
// //     const plan = await this._planModel.findById(paymentOrder.planId);

// //     if (!plan) {
// //       console.error("Webhook: Plan not found", paymentOrder.planId);
// //       return res.sendStatus(200);
// //     }

// //     // 6. Wallet update (NO TRANSACTION)
// //     const walletBefore = await this._walletModel.findOne({
// //       employerId: paymentOrder.employerId,
// //     });

// //     const creditsBefore = walletBefore?.credits ?? 0;

// //     const wallet = await this._walletModel.findOneAndUpdate(
// //       { employerId: paymentOrder.employerId },
// //       {
// //         $inc: {
// //           credits: plan.credits,
// //           totalCharged: plan.credits,
// //         },
// //       },
// //       { new: true, upsert: true }
// //     );

// //     // 7. Transaction log
// //     await this._transactionModel.create({
// //       walletId: wallet!._id,
// //       employerId: paymentOrder.employerId,
// //       type: TransactionType.subscription_charge,
// //       amount: plan.credits,
// //       balanceBefore: creditsBefore,
// //       balanceAfter: wallet!.credits,
// //       status: TransactionStatus.success,
// //       meta: {
// //         planId: plan._id,
// //         paymentRef: String(obj.id),
// //       },
// //     });

// //     // 8. Update payment order
// //     await this._paymentOrderModel.findByIdAndUpdate(
// //       paymentOrder._id,
// //       {
// //         status: PaymentStatus.success,
// //         paymobTxnId: String(obj.id),
// //         walletCharged: true,
// //         method: this._resolveMethod(obj.source_data?.type),
// //       }
// //     );

// //     return res.sendStatus(200);

// //   } catch (error) {
// //     console.error("Webhook Error:", error);
// //     return res.sendStatus(200);
// //   }
// // };


// paymobWebhook = async (req: Request, res: Response) => {
//   try {
//     console.log("🔥 WEBHOOK HIT");
//     console.log("BODY:", req.body);

//     const hmac = req.query.hmac as string;
//     const obj = req.body.obj;

//     // HMAC
//     if (process.env.NODE_ENV !== "development") {
//       if (!this._verifyHmac(obj, hmac)) {
//         return res.status(401).json({ success: false });
//       }
//     }

//     // Failed payment
//     if (!obj.success || obj.error_occured || obj.is_refunded) {
//       await this._paymentOrderModel.findOneAndUpdate(
//         { paymobOrderId: String(obj.order.id) },
//         { status: PaymentStatus.failed, paymobTxnId: String(obj.id) }
//       );

//       return res.sendStatus(200);
//     }

//     const paymentOrder = await this._paymentOrderModel.findOne({
//       paymobOrderId: String(obj.order.id),
//     });

//     if (!paymentOrder) return res.sendStatus(200);

//     if (paymentOrder.walletCharged) return res.sendStatus(200);

//     const plan = await this._planModel.findById(paymentOrder.planId);
//     if (!plan) return res.sendStatus(200);

//     const walletBefore = await this._walletModel.findOne({
//       employerId: paymentOrder.employerId,
//     });

//     const creditsBefore = walletBefore?.credits ?? 0;

//     const wallet = await this._walletModel.findOneAndUpdate(
//       { employerId: paymentOrder.employerId },
//       {
//         $inc: {
//           credits: plan.credits,
//           totalCharged: plan.credits,
//         },
//       },
//       { new: true, upsert: true }
//     );

//     await this._transactionModel.create({
//       walletId: wallet!._id,
//       employerId: paymentOrder.employerId,
//       type: TransactionType.subscription_charge,
//       amount: plan.credits,
//       balanceBefore: creditsBefore,
//       balanceAfter: wallet!.credits,
//       status: TransactionStatus.success,
//       meta: {
//         planId: plan._id,
//         paymentRef: String(obj.id),
//       },
//     });

//     // 🔥 FIXED method mapping
//     const method = this._resolvePaymentMethod(obj.source_data);

//     await this._paymentOrderModel.findByIdAndUpdate(paymentOrder._id, {
//       status: PaymentStatus.success,
//       paymobTxnId: String(obj.id),
//       walletCharged: true,
//       method,
//     });

//     return res.sendStatus(200);

//   } catch (error) {
//     console.error(error);
//     return res.sendStatus(200);
//   }
// };

//   // ================= Get My Payment Orders =================
//   // GET /payments/orders
//   getMyOrders = async (req: Request, res: Response, next: NextFunction) => {
//     try {
//       const phone = req.decoded?.phone;

//       const page  = Math.max(1, parseInt(req.query.page  as string) || 1);
//       const limit = Math.min(50, parseInt(req.query.limit as string) || 10);
//       const skip  = (page - 1) * limit;

//       const user = await this._userModel.findOne({ phone });
//       if (!user)
//         return res.status(404).json({ success: false, message: "User not found" });

//       const employer = await this._employerModel.findOne({ userID: user._id });
//       if (!employer)
//         return res.status(404).json({ success: false, message: "Employer not found" });

//       const [orders, total] = await Promise.all([
//         this._paymentOrderModel.find(
//           { employerId: employer._id },
//           { sort: { createdAt: -1 }, skip, limit, populate: "planId" }
//         ),
//         this._paymentOrderModel.countDocuments({ employerId: employer._id }),
//       ]);

//       return res.status(200).json({
//         success: true,
//         pagination: {
//           page,
//           limit,
//           total,
//           pages: Math.ceil(total / limit),
//         },
//         orders,
//       });
//     } catch (error) {
//       next(error);
//     }
//   };

//   // ================= Private Helpers =================

//   // private _resolveIntegrationId = (method: string): string => {
//   //   const map: Record<string, string> = {
//   //     card:          process.env.PAYMOB_CARD_INTEGRATION_ID!,
//   //     vodafone_cash: process.env.PAYMOB_WALLET_INTEGRATION_ID!,
//   //     orange_money:  process.env.PAYMOB_WALLET_INTEGRATION_ID!,
//   //   };
//   //   return map[method] ?? process.env.PAYMOB_CARD_INTEGRATION_ID!;
//   // };

//   private _resolveIntegrationId = (method: string): string => {
//   const map: Record<string, string | undefined> = {
//     card: process.env.PAYMOB_CARD_INTEGRATION_ID,
//     vodafone_cash: process.env.PAYMOB_WALLET_INTEGRATION_ID,
//     orange_money: process.env.PAYMOB_WALLET_INTEGRATION_ID,
//   };

//   const integrationId = map[method];

//   if (!integrationId) {
//     throw new Error(`Invalid payment method or missing integration ID: ${method}`);
//   }

//   return integrationId;
// };

//   // private _resolveMethod = (type: string): PaymentMethod => {
//   //   if (type === "wallet") return PaymentMethod.vodafone_cash;
//   //   return PaymentMethod.card;
//   // };

// private _resolvePaymentMethod = (source: any): PaymentMethod => {
//   const type = source?.type;
//   const subType = source?.sub_type;

//   if (type === "wallet" || subType?.includes("VODAFONE")) {
//     return PaymentMethod.vodafone_cash;
//   }

//   return PaymentMethod.card;
// };

//   private _verifyHmac = (obj: any, receivedHmac: string): boolean => {
//     const concatenated = [
//       obj.amount_cents,
//       obj.created_at,
//       obj.currency,
//       obj.error_occured,
//       obj.has_parent_transaction,
//       obj.id,
//       obj.integration_id,
//       obj.is_3d_secure,
//       obj.is_auth,
//       obj.is_capture,
//       obj.is_refunded,
//       obj.is_standalone_payment,
//       obj.is_voided,
//       obj.order?.id,
//       obj.owner,
//       obj.pending,
//       obj.source_data?.pan,
//       obj.source_data?.sub_type,
//       obj.source_data?.type,
//       obj.success,
//     ].join("");

//     const expected = crypto
//       .createHmac("sha512", process.env.PAYMOB_HMAC_SECRET!)
//       .update(concatenated)
//       .digest("hex");

//     return expected === receivedHmac;
//   };
// }

// export default new PaymentService();




import { NextFunction, Request, Response } from "express";
import axios from "axios";
import crypto from "crypto";

import paymentOrderModel, {
  PaymentStatus,
  PaymentMethod,
  PaymentOwnerType,


}                                          from "../../DB/models/paymentOrder.model";
import subscriptionPlanModel               from "../../DB/models/subscriptionPlan.model";
import walletModel, { WalletOwnerType }    from "../../DB/models/wallet.model";
import walletTransactionModel              from "../../DB/models/walletTransaction.model";
import employerModel                       from "../../DB/models/employer.model";
import seekerModel                         from "../../DB/models/seeker.model";
import userModel                           from "../../DB/models/user.model";

import { TransactionType, TransactionStatus } from "../../DB/models/walletTransaction.model";
import { SubscriptionPlanRepository }      from "../../DB/repositories/subscriptionPlan.repository";
import { WalletRepository }                from "../../DB/repositories/wallet.repository";
import { PaymentRepository }              from "../../DB/repositories/payment.repository";
import { userRepository }                 from "../../DB/repositories/user.repository";
import { employerRepository }             from "../../DB/repositories/employer.repository";
import { seekerRepository }               from "../../DB/repositories/seeker.repository";
import { WalletTransactionRepository }    from "../../DB/repositories/walletTranscation.repository";

class PaymentService {
  private _paymentOrderModel = new PaymentRepository(paymentOrderModel);
  private _planModel         = new SubscriptionPlanRepository(subscriptionPlanModel);
  private _walletModel        = new WalletRepository(walletModel);
  private _transactionModel  = new WalletTransactionRepository(walletTransactionModel);
  private _employerModel     = new employerRepository(employerModel);
  private _seekerModel       = new seekerRepository(seekerModel);
  private _userModel         = new userRepository(userModel);

  // ================= Employer: Initiate Payment (plan-based) =================
  initiatePayment = async (req: Request, res: Response, next: NextFunction) => {
    try {
      const phone = req.decoded?.phone;
      const { planId, method } = req.body;

      const user = await this._userModel.findOne({ phone });
      if (!user)
        return res.status(404).json({ success: false, message: "User not found" });

      const employer = await this._employerModel.findOne({ userID: user._id });
      if (!employer)
        return res.status(404).json({ success: false, message: "Employer not found" });

      const plan = await this._planModel.findOne({ _id: planId, isActive: true });
      if (!plan)
        return res.status(404).json({ success: false, message: "Plan not found or inactive" });

      const authToken     = await this._getPaymobAuthToken();
      const paymobOrderId = await this._createPaymobOrder(authToken, plan.price);
      const integrationId = this._resolveIntegrationId(method);
      const paymentKey    = await this._getPaymentKey(
        authToken, paymobOrderId, plan.price, integrationId, user
      );

      await this._paymentOrderModel.create({
        ownerType:     PaymentOwnerType.employer,
        employerId:    employer._id,
        planId:        plan._id,
        amount:        plan.price,
        method,
        paymobOrderId,
        status:        PaymentStatus.pending,
        walletCharged: false,
      });

      return res.status(200).json({
        success: true,
        paymentKey,
        iframeUrl: `https://accept.paymob.com/api/acceptance/iframes/${process.env.PAYMOB_IFRAME_ID}?payment_token=${paymentKey}`,
      });
    } catch (error) {
      next(error);
    }
  };

  // ================= Seeker: Top-Up Wallet (direct amount — no plan) =================
  seekerTopUp = async (req: Request, res: Response, next: NextFunction) => {
    try {
      const phone = req.decoded?.phone;
      const { amount, method } = req.body;

      if (!amount || amount <= 0)
        return res.status(400).json({ success: false, message: "يجب تحديد مبلغ صحيح" });

      const user = await this._userModel.findOne({ phone });
      if (!user)
        return res.status(404).json({ success: false, message: "User not found" });

      const seeker = await this._seekerModel.findOne({ userId: user._id });
      if (!seeker)
        return res.status(404).json({ success: false, message: "Seeker not found" });

      const authToken     = await this._getPaymobAuthToken();
      const paymobOrderId = await this._createPaymobOrder(authToken, amount);
      const integrationId = this._resolveIntegrationId(method);
      const paymentKey    = await this._getPaymentKey(
        authToken, paymobOrderId, amount, integrationId, user
      );

      // ✅ بدون planId — مجرد amount مباشر
      await this._paymentOrderModel.create({
        ownerType:     PaymentOwnerType.seeker,
        seekerId:      seeker._id,
        amount,
        method,
        paymobOrderId,
        status:        PaymentStatus.pending,
        walletCharged: false,
      });

      return res.status(200).json({
        success: true,
        paymentKey,
        iframeUrl: `https://accept.paymob.com/api/acceptance/iframes/${process.env.PAYMOB_IFRAME_ID}?payment_token=${paymentKey}`,
      });
    } catch (error) {
      next(error);
    }
  };

  // ================= Webhook (Employer + Seeker) =================
  paymobWebhook = async (req: Request, res: Response) => {
    try {
      const hmac = req.query.hmac as string;
      const obj  = req.body.obj;

      if (process.env.NODE_ENV !== "development") {
        if (!this._verifyHmac(obj, hmac))
          return res.status(401).json({ success: false });
      }

      // Failed
      if (!obj.success || obj.error_occured || obj.is_refunded) {
        await this._paymentOrderModel.findOneAndUpdate(
          { paymobOrderId: String(obj.order.id) },
          { status: PaymentStatus.failed, paymobTxnId: String(obj.id) }
        );
        return res.sendStatus(200);
      }

      const paymentOrder = await this._paymentOrderModel.findOne({
        paymobOrderId: String(obj.order.id),
      });
      if (!paymentOrder)              return res.sendStatus(200);
      if (paymentOrder.walletCharged) return res.sendStatus(200);

      const method = this._resolvePaymentMethod(obj.source_data);

      // ======= Employer Flow =======
      if (paymentOrder.ownerType === PaymentOwnerType.employer) {
        await this._handleEmployerWebhook(paymentOrder, obj, method);
      }

      // ======= Seeker Flow =======
      if (paymentOrder.ownerType === PaymentOwnerType.seeker) {
        await this._handleSeekerWebhook(paymentOrder, obj, method);
      }

      return res.sendStatus(200);
    } catch (error) {
      console.error("Webhook Error:", error);
      return res.sendStatus(200);
    }
  };

  // ================= Get My Payment Orders =================
  getMyOrders = async (req: Request, res: Response, next: NextFunction) => {
    try {
      const phone = req.decoded?.phone;

      const page  = Math.max(1, parseInt(req.query.page  as string) || 1);
      const limit = Math.min(50, parseInt(req.query.limit as string) || 10);
      const skip  = (page - 1) * limit;

      const user = await this._userModel.findOne({ phone });
      if (!user)
        return res.status(404).json({ success: false, message: "User not found" });

      const employer = await this._employerModel.findOne({ userID: user._id });
      if (!employer)
        return res.status(404).json({ success: false, message: "Employer not found" });

      const [orders, total] = await Promise.all([
        this._paymentOrderModel.find(
          { employerId: employer._id },
          { sort: { createdAt: -1 }, skip, limit, populate: "planId" }
        ),
        this._paymentOrderModel.countDocuments({ employerId: employer._id }),
      ]);

      return res.status(200).json({
        success: true,
        pagination: { page, limit, total, pages: Math.ceil(total / limit) },
        orders,
      });
    } catch (error) {
      next(error);
    }
  };

  // ================= Private: Webhook Handlers =================

  private _handleEmployerWebhook = async (
    paymentOrder: any,
    obj: any,
    method: PaymentMethod
  ): Promise<void> => {
    const plan = await this._planModel.findById(paymentOrder.planId);
    if (!plan) return;

    const walletBefore  = await this._walletModel.findOne({
      employerId: paymentOrder.employerId,
      ownerType:  WalletOwnerType.employer,
    });
    const creditsBefore = walletBefore?.credits ?? 0;

    const wallet = await this._walletModel.findOneAndUpdate(
      { employerId: paymentOrder.employerId, ownerType: WalletOwnerType.employer },
      {
        $set: { ownerType: WalletOwnerType.employer },
        $inc: { credits: plan.credits, totalCharged: plan.credits },
      },
      { new: true, upsert: true }
    );

    await this._transactionModel.create({
      walletId:      wallet!._id,
      employerId:    paymentOrder.employerId,
      type:          TransactionType.subscription_charge,
      amount:        plan.credits,
      balanceBefore: creditsBefore,
      balanceAfter:  wallet!.credits,
      status:        TransactionStatus.success,
      meta: { planId: plan._id, paymentRef: String(obj.id) },
    });

    await this._paymentOrderModel.findByIdAndUpdate(paymentOrder._id, {
      status: PaymentStatus.success, paymobTxnId: String(obj.id), walletCharged: true, method,
    });
  };

  private _handleSeekerWebhook = async (
    paymentOrder: any,
    obj: any,
    method: PaymentMethod
  ): Promise<void> => {
    // ✅ المبلغ مباشر من الـ paymentOrder — مفيش plan
    const amount = paymentOrder.amount;

    const walletBefore  = await this._walletModel.findOne({
      seekerId:  paymentOrder.seekerId,
      ownerType: WalletOwnerType.seeker,
    });
    const creditsBefore = walletBefore?.credits ?? 0;

    const wallet = await this._walletModel.findOneAndUpdate(
      { seekerId: paymentOrder.seekerId, ownerType: WalletOwnerType.seeker },
      {
        $set: { ownerType: WalletOwnerType.seeker },
        $inc: { credits: amount, totalCharged: amount },
      },
      { new: true, upsert: true }
    );

    await this._transactionModel.create({
      walletId:      wallet!._id,
      seekerId:      paymentOrder.seekerId,
      type:          TransactionType.top_up,
      amount,
      balanceBefore: creditsBefore,
      balanceAfter:  wallet!.credits,
      status:        TransactionStatus.success,
      meta:          { paymentRef: String(obj.id) },
    });

    await this._paymentOrderModel.findByIdAndUpdate(paymentOrder._id, {
      status: PaymentStatus.success, paymobTxnId: String(obj.id), walletCharged: true, method,
    });
  };

  // ================= Private: Paymob Helpers =================

  private _getPaymobAuthToken = async (): Promise<string> => {
    const res = await axios.post("https://accept.paymob.com/api/auth/tokens", {
      api_key: process.env.PAYMOB_API_KEY,
    });
    return res.data.token;
  };

  private _createPaymobOrder = async (
    authToken: string,
    amount: number
  ): Promise<string> => {
    const res = await axios.post("https://accept.paymob.com/api/ecommerce/orders", {
      auth_token:      authToken,
      delivery_needed: false,
      amount_cents:    amount * 100,
      currency:        "EGP",
      items:           [],
    });
    return String(res.data.id);
  };

  private _getPaymentKey = async (
    authToken: string,
    paymobOrderId: string,
    amount: number,
    integrationId: string,
    user: any
  ): Promise<string> => {
    const res = await axios.post("https://accept.paymob.com/api/acceptance/payment_keys", {
      auth_token:     authToken,
      amount_cents:   amount * 100,
      expiration:     3600,
      order_id:       paymobOrderId,
      integration_id: integrationId,
      currency:       "EGP",
      billing_data: {
        first_name:   user.firstName || "N/A",
        last_name:    user.lastName  || "N/A",
        phone_number: user.phone,
        email:        "N/A",
        street:       "N/A",
        city:         user.city     || "N/A",
        country:      "EG",
        floor:        "N/A",
        building:     "N/A",
        apartment:    "N/A",
      },
    });
    return res.data.token;
  };

  private _resolveIntegrationId = (method: string): string => {
    const map: Record<string, string | undefined> = {
      card:          process.env.PAYMOB_CARD_INTEGRATION_ID,
      vodafone_cash: process.env.PAYMOB_WALLET_INTEGRATION_ID,
      orange_money:  process.env.PAYMOB_WALLET_INTEGRATION_ID,
    };
    const id = map[method];
    if (!id) throw new Error(`Invalid payment method: ${method}`);
    return id;
  };

  private _resolvePaymentMethod = (source: any): PaymentMethod => {
    const type    = source?.type;
    const subType = source?.sub_type;
    if (type === "wallet" || subType?.includes("VODAFONE"))
      return PaymentMethod.vodafone_cash;
    return PaymentMethod.card;
  };

  private _verifyHmac = (obj: any, receivedHmac: string): boolean => {
    const concatenated = [
      obj.amount_cents, obj.created_at, obj.currency, obj.error_occured,
      obj.has_parent_transaction, obj.id, obj.integration_id, obj.is_3d_secure,
      obj.is_auth, obj.is_capture, obj.is_refunded, obj.is_standalone_payment,
      obj.is_voided, obj.order?.id, obj.owner, obj.pending,
      obj.source_data?.pan, obj.source_data?.sub_type, obj.source_data?.type, obj.success,
    ].join("");

    const expected = crypto
      .createHmac("sha512", process.env.PAYMOB_HMAC_SECRET!)
      .update(concatenated)
      .digest("hex");

    return expected === receivedHmac;
  };
}

export default new PaymentService();