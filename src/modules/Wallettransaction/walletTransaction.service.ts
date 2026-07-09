import { NextFunction, Request, Response } from "express";
import walletTransactionModel               from "../../DB/models/walletTransaction.model";
import walletModel, { WalletOwnerType }     from "../../DB/models/wallet.model";
import employerModel                        from "../../DB/models/employer.model";
import userModel                            from "../../DB/models/user.model";

import { employerRepository }          from "../../DB/repositories/employer.repository";
import { userRepository }              from "../../DB/repositories/user.repository";
import { TransactionType }             from "../../DB/models/walletTransaction.model";
import { WalletTransactionRepository } from "../../DB/repositories/walletTranscation.repository";
import { WalletRepository }            from "../../DB/repositories/wallet.repository";

class WalletTransactionService {
  private _transactionModel = new WalletTransactionRepository(walletTransactionModel);
  private _walletModel      = new WalletRepository(walletModel);
  private _employerModel    = new employerRepository(employerModel);
  private _userModel        = new userRepository(userModel);

  // ================= Get My Transactions =================
  getMyTransactions = async (req: Request, res: Response, next: NextFunction) => {
    try {
      const phone = req.decoded?.phone;

      const page  = Math.max(1, parseInt(req.query.page  as string) || 1);
      const limit = Math.min(50, parseInt(req.query.limit as string) || 10);
      const skip  = (page - 1) * limit;

      // Filter by type (optional) — يقبل بس types الـ employer
      const type = req.query.type as TransactionType | undefined;
      const employerTypes: TransactionType[] = [
        TransactionType.subscription_charge,
        TransactionType.phone_view_deduct,
        TransactionType.refund,
      ];
      if (type && !employerTypes.includes(type)) {
        return res.status(400).json({
          success: false,
          message: `Invalid type. Must be one of: ${employerTypes.join(", ")}`,
        });
      }

      const user = await this._userModel.findOne({ phone });
      if (!user)
        return res.status(404).json({ success: false, message: "User not found" });

      const employer = await this._employerModel.findOne({ userID: user._id });
      if (!employer)
        return res.status(404).json({ success: false, message: "Employer not found" });

      const filter: Record<string, any> = { employerId: employer._id };
      if (type) filter.type = type;

      const [transactions, total] = await Promise.all([
        this._transactionModel
          .find(filter)
          .sort({ createdAt: -1 })
          .skip(skip)
          .limit(limit)
          .populate([
            { path: "meta.planId",   select: "name price credits" },
            { path: "meta.seekerId", select: "firstName lastName phone" },
          ]),
        this._transactionModel.countDocuments(filter),
      ]);

      return res.status(200).json({
        success: true,
        pagination: { page, limit, total, pages: Math.ceil(total / limit) },
        transactions,
      });
    } catch (error) {
      next(error);
    }
  };

  // ================= Get Single Transaction =================
  getTransactionById = async (req: Request, res: Response, next: NextFunction) => {
    try {
      const phone = req.decoded?.phone;
      const { id } = req.params;

      const user = await this._userModel.findOne({ phone });
      if (!user)
        return res.status(404).json({ success: false, message: "User not found" });

      const employer = await this._employerModel.findOne({ userID: user._id });
      if (!employer)
        return res.status(404).json({ success: false, message: "Employer not found" });

      const transaction = await this._transactionModel.findOne({
        _id:        id,
        employerId: employer._id,
      });

      if (!transaction)
        return res.status(404).json({ success: false, message: "Transaction not found" });

      return res.status(200).json({ success: true, transaction });
    } catch (error) {
      next(error);
    }
  };

  // ================= Get Transactions Summary =================
  getTransactionsSummary = async (req: Request, res: Response, next: NextFunction) => {
    try {
      const phone = req.decoded?.phone;

      const user = await this._userModel.findOne({ phone });
      if (!user)
        return res.status(404).json({ success: false, message: "User not found" });

      const employer = await this._employerModel.findOne({ userID: user._id });
      if (!employer)
        return res.status(404).json({ success: false, message: "Employer not found" });

      // ✅ فلتر بـ ownerType عشان منجيبش محفظة الـ seeker بالغلط
      const wallet = await this._walletModel.findOne({
        employerId: employer._id,
        ownerType:  WalletOwnerType.employer,
      });

      const breakdown = await walletTransactionModel.aggregate([
        { $match: { employerId: employer._id } },
        {
          $group: {
            _id:   "$type",
            count: { $sum: 1 },
            total: { $sum: "$amount" },
          },
        },
      ]);

      const recent = await this._transactionModel
        .find({ employerId: employer._id })
        .sort({ createdAt: -1 })
        .limit(5);

      return res.status(200).json({
        success: true,
        summary: {
          currentCredits: wallet?.credits      ?? 0,
          totalCharged:   wallet?.totalCharged ?? 0,
          totalUsed:      wallet?.totalUsed    ?? 0,
          breakdown,
        },
        recent,
      });
    } catch (error) {
      next(error);
    }
  };
}

export default new WalletTransactionService();