import { NextFunction, Request, Response } from "express";
import walletModel, { WalletOwnerType }    from "../../DB/models/wallet.model";
import walletTransactionModel              from "../../DB/models/walletTransaction.model";
import employerModel                       from "../../DB/models/employer.model";
import seekerModel                       from "../../DB/models/seeker.model";
import userModel                           from "../../DB/models/user.model";
import { WalletRepository }               from "../../DB/repositories/wallet.repository";
import { WalletTransactionRepository }    from "../../DB/repositories/walletTranscation.repository";
import { employerRepository }             from "../../DB/repositories/employer.repository";
import { seekerRepository }             from "../../DB/repositories/seeker.repository";
import { userRepository }                 from "../../DB/repositories/user.repository";

class WalletService {
  private _walletModel      = new WalletRepository(walletModel);
  private _transactionModel = new WalletTransactionRepository(walletTransactionModel);
  private _employerModel    = new employerRepository(employerModel);
  private _seekerModel    = new seekerRepository(seekerModel);
  private _userModel        = new userRepository(userModel);

  // ================= Get My Wallet =================
  getMyWallet = async (req: Request, res: Response, next: NextFunction) => {
    try {
      const phone = req.decoded?.phone;

      const user = await this._userModel.findOne({ phone });
      if (!user)
        return res.status(404).json({ success: false, message: "User not found" });

      const employer = await this._employerModel.findOne({ userID: user._id });
      if (!employer)
        return res.status(404).json({ success: false, message: "Employer not found" });

      // ✅ ownerType عشان منجيبش محفظة الـ seeker بالغلط
      const wallet = await this._walletModel.findOne({
        employerId: employer._id,
        ownerType:  WalletOwnerType.employer,
      });

      return res.status(200).json({
        success: true,
        wallet: wallet
          ? {
              credits:      wallet.credits,
              totalCharged: wallet.totalCharged,
              totalUsed:    wallet.totalUsed,
            }
          : { credits: 0, totalCharged: 0, totalUsed: 0 },
      });
    } catch (error) {
      next(error);
    }
  };
  getMyWalletSeeker = async (req: Request, res: Response, next: NextFunction) => {
    try {
      const phone = req.decoded?.phone;

      const user = await this._userModel.findOne({ phone });
      if (!user)
        return res.status(404).json({ success: false, message: "User not found" });

      const seeker = await this._seekerModel.findOne({ userId: user._id });
      if (!seeker)
        return res.status(404).json({ success: false, message: "Seeker not found" });

      // ✅ ownerType عشان منجيبش محفظة الـ seeker بالغلط
      const wallet = await this._walletModel.findOne({
        seekerId: seeker._id,
        ownerType:  WalletOwnerType.seeker,
      });

      return res.status(200).json({
        success: true,
        wallet: wallet
          ? {
              credits:      wallet.credits,
              totalCharged: wallet.totalCharged,
              totalUsed:    wallet.totalUsed,
            }
          : { credits: 0, totalCharged: 0, totalUsed: 0 },
      });
    } catch (error) {
      next(error);
    }
  }
}





export default new WalletService();