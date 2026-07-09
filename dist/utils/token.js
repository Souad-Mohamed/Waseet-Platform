"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.decodedTokenAndFetchUser = exports.GetSignature = exports.verifyToken = exports.generateToken = exports.TokenType = void 0;
const jsonwebtoken_1 = __importDefault(require("jsonwebtoken"));
const user_repository_1 = require("../DB/repositories/user.repository");
const user_model_1 = __importDefault(require("../DB/models/user.model"));
const classError_1 = __importDefault(require("./classError"));
var TokenType;
(function (TokenType) {
    TokenType["access"] = "access";
    TokenType["refresh"] = "refresh";
})(TokenType || (exports.TokenType = TokenType = {}));
const _userModel = new user_repository_1.userRepository(user_model_1.default);
const generateToken = async ({ payload, signature, options, }) => {
    return jsonwebtoken_1.default.sign(payload, signature, options);
};
exports.generateToken = generateToken;
const verifyToken = async ({ token, signature, }) => {
    return jsonwebtoken_1.default.verify(token, signature);
};
exports.verifyToken = verifyToken;
const GetSignature = async (tokenType, prefix) => {
    if (tokenType == TokenType.access) {
        if (prefix == process.env.BEARER) {
            return process.env.ACCESS_TOKEN_USER;
        }
        else if (prefix == process.env.ADMIN) {
            return process.env.ACCESS_TOKEN_ADMIN;
        }
        else {
            return null;
        }
    }
    if (tokenType == TokenType.refresh) {
        if (prefix == process.env.BEARER) {
            return process.env.REFRESH_TOKEN_USER;
        }
        else if (prefix == process.env.ADMIN) {
            return process.env.REFRESH_TOKEN_ADMIN;
        }
        else {
            return null;
        }
    }
    return null;
};
exports.GetSignature = GetSignature;
const decodedTokenAndFetchUser = async (token, signature) => {
    const decoded = await (0, exports.verifyToken)({ token, signature });
    if (!decoded) {
        throw new classError_1.default("Invalid token", 400);
    }
    return { decoded };
};
exports.decodedTokenAndFetchUser = decodedTokenAndFetchUser;
