"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.Authentication = void 0;
const classError_1 = __importDefault(require("../utils/classError"));
const token_1 = require("../utils/token");
const Authentication = (tokentype = token_1.TokenType.access) => {
    return async (req, res, next) => {
        const { authorization } = req.headers;
        const [prefix, token] = authorization?.split(" ") || [];
        if (!prefix || !token) {
            throw new classError_1.default("token not exist", 400);
        }
        const signature = await (0, token_1.GetSignature)(tokentype, prefix);
        if (!signature) {
            throw new classError_1.default("Invalid signature", 400);
        }
        const decoded = await (0, token_1.decodedTokenAndFetchUser)(token, signature);
        if (!decoded) {
            throw new classError_1.default("Invalid token decoded", 400);
        }
        req.decoded = decoded?.decoded;
        return next();
    };
};
exports.Authentication = Authentication;
