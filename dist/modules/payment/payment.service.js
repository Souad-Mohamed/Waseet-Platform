"use strict";
var __createBinding = (this && this.__createBinding) || (Object.create ? (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    var desc = Object.getOwnPropertyDescriptor(m, k);
    if (!desc || ("get" in desc ? !m.__esModule : desc.writable || desc.configurable)) {
      desc = { enumerable: true, get: function() { return m[k]; } };
    }
    Object.defineProperty(o, k2, desc);
}) : (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    o[k2] = m[k];
}));
var __setModuleDefault = (this && this.__setModuleDefault) || (Object.create ? (function(o, v) {
    Object.defineProperty(o, "default", { enumerable: true, value: v });
}) : function(o, v) {
    o["default"] = v;
});
var __importStar = (this && this.__importStar) || (function () {
    var ownKeys = function(o) {
        ownKeys = Object.getOwnPropertyNames || function (o) {
            var ar = [];
            for (var k in o) if (Object.prototype.hasOwnProperty.call(o, k)) ar[ar.length] = k;
            return ar;
        };
        return ownKeys(o);
    };
    return function (mod) {
        if (mod && mod.__esModule) return mod;
        var result = {};
        if (mod != null) for (var k = ownKeys(mod), i = 0; i < k.length; i++) if (k[i] !== "default") __createBinding(result, mod, k[i]);
        __setModuleDefault(result, mod);
        return result;
    };
})();
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const axios_1 = __importDefault(require("axios"));
const crypto_1 = __importDefault(require("crypto"));
const paymentOrder_model_1 = __importStar(require("../../DB/models/paymentOrder.model"));
const subscriptionPlan_model_1 = __importDefault(require("../../DB/models/subscriptionPlan.model"));
const wallet_model_1 = __importStar(require("../../DB/models/wallet.model"));
const walletTransaction_model_1 = __importDefault(require("../../DB/models/walletTransaction.model"));
const employer_model_1 = __importDefault(require("../../DB/models/employer.model"));
const seeker_model_1 = __importDefault(require("../../DB/models/seeker.model"));
const user_model_1 = __importDefault(require("../../DB/models/user.model"));
const walletTransaction_model_2 = require("../../DB/models/walletTransaction.model");
const subscriptionPlan_repository_1 = require("../../DB/repositories/subscriptionPlan.repository");
const wallet_repository_1 = require("../../DB/repositories/wallet.repository");
const payment_repository_1 = require("../../DB/repositories/payment.repository");
const user_repository_1 = require("../../DB/repositories/user.repository");
const employer_repository_1 = require("../../DB/repositories/employer.repository");
const seeker_repository_1 = require("../../DB/repositories/seeker.repository");
const walletTranscation_repository_1 = require("../../DB/repositories/walletTranscation.repository");
class PaymentService {
    _paymentOrderModel = new payment_repository_1.PaymentRepository(paymentOrder_model_1.default);
    _planModel = new subscriptionPlan_repository_1.SubscriptionPlanRepository(subscriptionPlan_model_1.default);
    _walletModel = new wallet_repository_1.WalletRepository(wallet_model_1.default);
    _transactionModel = new walletTranscation_repository_1.WalletTransactionRepository(walletTransaction_model_1.default);
    _employerModel = new employer_repository_1.employerRepository(employer_model_1.default);
    _seekerModel = new seeker_repository_1.seekerRepository(seeker_model_1.default);
    _userModel = new user_repository_1.userRepository(user_model_1.default);
    initiatePayment = async (req, res, next) => {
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
            const authToken = await this._getPaymobAuthToken();
            const paymobOrderId = await this._createPaymobOrder(authToken, plan.price);
            const integrationId = this._resolveIntegrationId(method);
            const paymentKey = await this._getPaymentKey(authToken, paymobOrderId, plan.price, integrationId, user);
            await this._paymentOrderModel.create({
                ownerType: paymentOrder_model_1.PaymentOwnerType.employer,
                employerId: employer._id,
                planId: plan._id,
                amount: plan.price,
                method,
                paymobOrderId,
                status: paymentOrder_model_1.PaymentStatus.pending,
                walletCharged: false,
            });
            return res.status(200).json({
                success: true,
                paymentKey,
                iframeUrl: `https://accept.paymob.com/api/acceptance/iframes/${process.env.PAYMOB_IFRAME_ID}?payment_token=${paymentKey}`,
            });
        }
        catch (error) {
            next(error);
        }
    };
    seekerTopUp = async (req, res, next) => {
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
            const authToken = await this._getPaymobAuthToken();
            const paymobOrderId = await this._createPaymobOrder(authToken, amount);
            const integrationId = this._resolveIntegrationId(method);
            const paymentKey = await this._getPaymentKey(authToken, paymobOrderId, amount, integrationId, user);
            await this._paymentOrderModel.create({
                ownerType: paymentOrder_model_1.PaymentOwnerType.seeker,
                seekerId: seeker._id,
                amount,
                method,
                paymobOrderId,
                status: paymentOrder_model_1.PaymentStatus.pending,
                walletCharged: false,
            });
            return res.status(200).json({
                success: true,
                paymentKey,
                iframeUrl: `https://accept.paymob.com/api/acceptance/iframes/${process.env.PAYMOB_IFRAME_ID}?payment_token=${paymentKey}`,
            });
        }
        catch (error) {
            next(error);
        }
    };
    paymobWebhook = async (req, res) => {
        try {
            const hmac = req.query.hmac;
            const obj = req.body.obj;
            if (process.env.NODE_ENV !== "development") {
                if (!this._verifyHmac(obj, hmac))
                    return res.status(401).json({ success: false });
            }
            if (!obj.success || obj.error_occured || obj.is_refunded) {
                await this._paymentOrderModel.findOneAndUpdate({ paymobOrderId: String(obj.order.id) }, { status: paymentOrder_model_1.PaymentStatus.failed, paymobTxnId: String(obj.id) });
                return res.sendStatus(200);
            }
            const paymentOrder = await this._paymentOrderModel.findOne({
                paymobOrderId: String(obj.order.id),
            });
            if (!paymentOrder)
                return res.sendStatus(200);
            if (paymentOrder.walletCharged)
                return res.sendStatus(200);
            const method = this._resolvePaymentMethod(obj.source_data);
            if (paymentOrder.ownerType === paymentOrder_model_1.PaymentOwnerType.employer) {
                await this._handleEmployerWebhook(paymentOrder, obj, method);
            }
            if (paymentOrder.ownerType === paymentOrder_model_1.PaymentOwnerType.seeker) {
                await this._handleSeekerWebhook(paymentOrder, obj, method);
            }
            return res.sendStatus(200);
        }
        catch (error) {
            console.error("Webhook Error:", error);
            return res.sendStatus(200);
        }
    };
    getMyOrders = async (req, res, next) => {
        try {
            const phone = req.decoded?.phone;
            const page = Math.max(1, parseInt(req.query.page) || 1);
            const limit = Math.min(50, parseInt(req.query.limit) || 10);
            const skip = (page - 1) * limit;
            const user = await this._userModel.findOne({ phone });
            if (!user)
                return res.status(404).json({ success: false, message: "User not found" });
            const employer = await this._employerModel.findOne({ userID: user._id });
            if (!employer)
                return res.status(404).json({ success: false, message: "Employer not found" });
            const [orders, total] = await Promise.all([
                this._paymentOrderModel.find({ employerId: employer._id }, { sort: { createdAt: -1 }, skip, limit, populate: "planId" }),
                this._paymentOrderModel.countDocuments({ employerId: employer._id }),
            ]);
            return res.status(200).json({
                success: true,
                pagination: { page, limit, total, pages: Math.ceil(total / limit) },
                orders,
            });
        }
        catch (error) {
            next(error);
        }
    };
    _handleEmployerWebhook = async (paymentOrder, obj, method) => {
        const plan = await this._planModel.findById(paymentOrder.planId);
        if (!plan)
            return;
        const walletBefore = await this._walletModel.findOne({
            employerId: paymentOrder.employerId,
            ownerType: wallet_model_1.WalletOwnerType.employer,
        });
        const creditsBefore = walletBefore?.credits ?? 0;
        const wallet = await this._walletModel.findOneAndUpdate({ employerId: paymentOrder.employerId, ownerType: wallet_model_1.WalletOwnerType.employer }, {
            $set: { ownerType: wallet_model_1.WalletOwnerType.employer },
            $inc: { credits: plan.credits, totalCharged: plan.credits },
        }, { new: true, upsert: true });
        await this._transactionModel.create({
            walletId: wallet._id,
            employerId: paymentOrder.employerId,
            type: walletTransaction_model_2.TransactionType.subscription_charge,
            amount: plan.credits,
            balanceBefore: creditsBefore,
            balanceAfter: wallet.credits,
            status: walletTransaction_model_2.TransactionStatus.success,
            meta: { planId: plan._id, paymentRef: String(obj.id) },
        });
        await this._paymentOrderModel.findByIdAndUpdate(paymentOrder._id, {
            status: paymentOrder_model_1.PaymentStatus.success, paymobTxnId: String(obj.id), walletCharged: true, method,
        });
    };
    _handleSeekerWebhook = async (paymentOrder, obj, method) => {
        const amount = paymentOrder.amount;
        const walletBefore = await this._walletModel.findOne({
            seekerId: paymentOrder.seekerId,
            ownerType: wallet_model_1.WalletOwnerType.seeker,
        });
        const creditsBefore = walletBefore?.credits ?? 0;
        const wallet = await this._walletModel.findOneAndUpdate({ seekerId: paymentOrder.seekerId, ownerType: wallet_model_1.WalletOwnerType.seeker }, {
            $set: { ownerType: wallet_model_1.WalletOwnerType.seeker },
            $inc: { credits: amount, totalCharged: amount },
        }, { new: true, upsert: true });
        await this._transactionModel.create({
            walletId: wallet._id,
            seekerId: paymentOrder.seekerId,
            type: walletTransaction_model_2.TransactionType.top_up,
            amount,
            balanceBefore: creditsBefore,
            balanceAfter: wallet.credits,
            status: walletTransaction_model_2.TransactionStatus.success,
            meta: { paymentRef: String(obj.id) },
        });
        await this._paymentOrderModel.findByIdAndUpdate(paymentOrder._id, {
            status: paymentOrder_model_1.PaymentStatus.success, paymobTxnId: String(obj.id), walletCharged: true, method,
        });
    };
    _getPaymobAuthToken = async () => {
        const res = await axios_1.default.post("https://accept.paymob.com/api/auth/tokens", {
            api_key: process.env.PAYMOB_API_KEY,
        });
        return res.data.token;
    };
    _createPaymobOrder = async (authToken, amount) => {
        const res = await axios_1.default.post("https://accept.paymob.com/api/ecommerce/orders", {
            auth_token: authToken,
            delivery_needed: false,
            amount_cents: amount * 100,
            currency: "EGP",
            items: [],
        });
        return String(res.data.id);
    };
    _getPaymentKey = async (authToken, paymobOrderId, amount, integrationId, user) => {
        const res = await axios_1.default.post("https://accept.paymob.com/api/acceptance/payment_keys", {
            auth_token: authToken,
            amount_cents: amount * 100,
            expiration: 3600,
            order_id: paymobOrderId,
            integration_id: integrationId,
            currency: "EGP",
            billing_data: {
                first_name: user.firstName || "N/A",
                last_name: user.lastName || "N/A",
                phone_number: user.phone,
                email: "N/A",
                street: "N/A",
                city: user.city || "N/A",
                country: "EG",
                floor: "N/A",
                building: "N/A",
                apartment: "N/A",
            },
        });
        return res.data.token;
    };
    _resolveIntegrationId = (method) => {
        const map = {
            card: process.env.PAYMOB_CARD_INTEGRATION_ID,
            vodafone_cash: process.env.PAYMOB_WALLET_INTEGRATION_ID,
            orange_money: process.env.PAYMOB_WALLET_INTEGRATION_ID,
        };
        const id = map[method];
        if (!id)
            throw new Error(`Invalid payment method: ${method}`);
        return id;
    };
    _resolvePaymentMethod = (source) => {
        const type = source?.type;
        const subType = source?.sub_type;
        if (type === "wallet" || subType?.includes("VODAFONE"))
            return paymentOrder_model_1.PaymentMethod.vodafone_cash;
        return paymentOrder_model_1.PaymentMethod.card;
    };
    _verifyHmac = (obj, receivedHmac) => {
        const concatenated = [
            obj.amount_cents, obj.created_at, obj.currency, obj.error_occured,
            obj.has_parent_transaction, obj.id, obj.integration_id, obj.is_3d_secure,
            obj.is_auth, obj.is_capture, obj.is_refunded, obj.is_standalone_payment,
            obj.is_voided, obj.order?.id, obj.owner, obj.pending,
            obj.source_data?.pan, obj.source_data?.sub_type, obj.source_data?.type, obj.success,
        ].join("");
        const expected = crypto_1.default
            .createHmac("sha512", process.env.PAYMOB_HMAC_SECRET)
            .update(concatenated)
            .digest("hex");
        return expected === receivedHmac;
    };
}
exports.default = new PaymentService();
