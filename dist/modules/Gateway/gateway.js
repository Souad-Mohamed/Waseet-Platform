"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.getIo = exports.initializationIO = exports.connectingSockets = void 0;
const socket_io_1 = require("socket.io");
const chat_gateway_1 = require("../Chat/chat.gateway");
const classError_1 = __importDefault(require("../../utils/classError"));
const token_1 = require("../../utils/token");
exports.connectingSockets = new Map();
let io;
const initializationIO = (httpServer) => {
    io = new socket_io_1.Server(httpServer, {
        cors: {
            origin: "*"
        }
    });
    io.use(async (socket, next) => {
        try {
            const authorization = socket.handshake.auth?.authorization ||
                socket.handshake.headers?.authorization;
            const [prefix, token] = authorization?.split(" ") || [];
            if (!prefix || !token) {
                return next(new classError_1.default("token not exist", 400));
            }
            const signature = await (0, token_1.GetSignature)(token_1.TokenType.access, prefix);
            if (!signature) {
                return next(new classError_1.default("Invalid signature", 400));
            }
            const { decoded } = await (0, token_1.decodedTokenAndFetchUser)(token, signature);
            socket.data.user = decoded;
            next();
        }
        catch (error) {
            next(error);
        }
    });
    const chatGateway = new chat_gateway_1.ChatGateway();
    io.on("connection", (socket) => {
        const userPhone = socket.data.user.phone;
        const userId = socket.data.user.userId;
        const socketIds = exports.connectingSockets.get(userId) || [];
        socketIds.push(socket.id);
        exports.connectingSockets.set(userId, socketIds);
        chatGateway.register(socket, io);
        socket.on("disconnect", () => {
            const remaining = exports.connectingSockets
                .get(userId)
                ?.filter(id => id !== socket.id);
            if (remaining?.length) {
                exports.connectingSockets.set(userId, remaining);
            }
            else {
                exports.connectingSockets.delete(userId);
            }
        });
    });
};
exports.initializationIO = initializationIO;
const getIo = () => {
    if (!io) {
        throw new classError_1.default("Socket.io not initialized", 500);
    }
    return io;
};
exports.getIo = getIo;
