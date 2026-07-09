import { Server, Socket } from "socket.io";
import { Server as HttpServer } from "http";
import { ChatGateway } from "../Chat/chat.gateway";
import AppError from "../../utils/classError";
import { decodedTokenAndFetchUser, GetSignature, TokenType } from "../../utils/token";

export const connectingSockets = new Map<string, string[]>();

let io: Server;

export const initializationIO = (httpServer: HttpServer) => {

    io = new Server(httpServer, {
        cors: {
            origin: "*"
        }
    });

    // middleware
    io.use(async (socket: Socket, next) => {
        try {

            const authorization =
                socket.handshake.auth?.authorization ||
                socket.handshake.headers?.authorization;

            const [prefix, token] = authorization?.split(" ") || [];

            if (!prefix || !token) {
                return next(new AppError("token not exist", 400));
            }

            const signature = await GetSignature(TokenType.access, prefix);

            if (!signature) {
                return next(new AppError("Invalid signature", 400));
            }

            const { decoded } = await decodedTokenAndFetchUser(token, signature);

            socket.data.user = decoded;

            next();

        } catch (error: any) {
            next(error);
        }
    });

    const chatGateway = new ChatGateway();

    io.on("connection", (socket: Socket) => {

        const userPhone = socket.data.user.phone;
        const userId = socket.data.user.userId;

        const socketIds = connectingSockets.get(userId) || [];

        socketIds.push(socket.id);

        connectingSockets.set(userId, socketIds);

        // console.log("connected users:", connectingSockets);

        chatGateway.register(socket, io);

        socket.on("disconnect", () => {

            const remaining = connectingSockets
                .get(userId)
                ?.filter(id => id !== socket.id);

            if (remaining?.length) {
                connectingSockets.set(userId, remaining);
            } else {
                connectingSockets.delete(userId);
            }

        });

        // console.log("after disconnect:", connectingSockets);

    });

};

export const getIo = () => {
    if (!io) {
        throw new AppError("Socket.io not initialized", 500);
    }
    return io;
};