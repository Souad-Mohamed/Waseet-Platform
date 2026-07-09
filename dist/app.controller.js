"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const path_1 = require("path");
const dotenv_1 = require("dotenv");
(0, dotenv_1.config)({ path: (0, path_1.resolve)("./config/.env") });
const express_1 = __importDefault(require("express"));
const cors_1 = __importDefault(require("cors"));
const helmet_1 = __importDefault(require("helmet"));
const express_rate_limit_1 = require("express-rate-limit");
const classError_1 = __importDefault(require("./utils/classError"));
const user_controller_1 = __importDefault(require("./modules/users/user.controller"));
const connectionDB_1 = __importDefault(require("./DB/connectionDB"));
const util_1 = require("util");
const stream_1 = require("stream");
const chatbot_controller_1 = __importDefault(require("./modules/chatbot/chatbot.controller"));
const jobs_controller_1 = __importDefault(require("./modules/jobs/jobs.controller"));
const chat_controller_1 = require("./modules/Chat/chat.controller");
const gateway_1 = require("./modules/Gateway/gateway");
const request_controller_1 = __importDefault(require("./modules/request/request.controller"));
const offer_controller_1 = __importDefault(require("./modules/offer/offer.controller"));
const employer_controller_1 = __importDefault(require("./modules/employer/employer.controller"));
const notification_controller_1 = __importDefault(require("./modules/notification/notification.controller"));
const settings_controller_1 = __importDefault(require("./modules/settings/settings.controller"));
const subscriptionPlan_controller_1 = __importDefault(require("./modules/subscriptionPlan/subscriptionPlan.controller"));
const payment_controller_1 = __importDefault(require("./modules/payment/payment.controller"));
const Wallettransaction_controller_1 = __importDefault(require("./modules/Wallettransaction/Wallettransaction.controller"));
const wallet_controller_1 = __importDefault(require("./modules/wallet/wallet.controller"));
const rating_controller_1 = __importDefault(require("./modules/rating/rating.controller"));
const app = (0, express_1.default)();
const port = process.env.PORT;
app.set('trust proxy', 1);
const limiter = (0, express_rate_limit_1.rateLimit)({
    windowMs: 5 * 60 * 1000,
    limit: 10,
    message: {
        error: "Game Over 😝 "
    },
    statusCode: 429,
    legacyHeaders: false,
    skipSuccessfulRequests: true
});
const writePipeLine = (0, util_1.promisify)(stream_1.pipeline);
const bootstrap = () => {
    app.use(express_1.default.json());
    app.use("/users", user_controller_1.default);
    app.use("/chatbot", chatbot_controller_1.default);
    app.use("/jobs", jobs_controller_1.default);
    app.use("/chats", chat_controller_1.chatRouter);
    app.use("/requests", request_controller_1.default);
    app.use("/offers", offer_controller_1.default);
    app.use("/employer", employer_controller_1.default);
    app.use("/notifications", notification_controller_1.default);
    app.use("/settings", settings_controller_1.default);
    app.use("/subscriptionPlan", subscriptionPlan_controller_1.default);
    app.use("/api/payments", payment_controller_1.default);
    app.use("/wallet", wallet_controller_1.default);
    app.use("/walletTransactions", Wallettransaction_controller_1.default);
    app.use("/rating", rating_controller_1.default);
    const allowedOrigins = ["http://localhost:4200",
        "http://localhost:3000",
        "http://localhost:5500",
        "http://127.0.0.1:5500",
        "http://localhost:5173",
        null];
    app.use((0, cors_1.default)({
        origin: (origin, callback) => {
            if (!origin || allowedOrigins.includes(origin)) {
                callback(null, true);
            }
            else {
                callback(new Error("Not allowed by CORS"));
            }
        }
    }));
    app.use((0, helmet_1.default)());
    app.use(limiter);
    (0, connectionDB_1.default)();
    app.use('{/*demo}', (req, res, next) => {
        throw new classError_1.default(`Url Not Found ${req.originalUrl} 😝`, 404);
    });
    app.use((err, req, res, next) => {
        return res.status(err.statusCode || 500).json({ message: err.message, stack: err.stack, });
    });
    const server = app.listen(port, () => {
        console.log(`server is running on port ${port} 👻🔪`);
    });
    (0, gateway_1.initializationIO)(server);
};
exports.default = bootstrap;
