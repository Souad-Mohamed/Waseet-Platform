"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.ChatEvents = void 0;
const chat_service_1 = require("./chat.service");
class ChatEvents {
    _chatService = new chat_service_1.ChatService();
    joinChat = (socket, io) => {
        socket.on("joinChat", (data) => {
            this._chatService.joinChat(data, socket);
        });
    };
    sendMessage = (socket, io) => {
        socket.on("sendMessage", (data) => {
            this._chatService.sendMessage(data, socket, io);
        });
    };
    typing = (socket, io) => {
        socket.on("typing", (data) => {
            this._chatService.typing(data, socket, io);
        });
    };
    stopTyping = (socket, io) => {
        socket.on("stopTyping", (data) => {
            this._chatService.stopTyping(data, socket, io);
        });
    };
    messageUpdated = (socket, io) => {
        socket.on("messageUpdated", (data) => {
            this._chatService.messageUpdated(data, socket, io);
        });
    };
    deletedMessages = (socket, io) => {
        socket.on("deletedMessages", (data) => {
            this._chatService.deletedMessages(data, socket, io);
        });
    };
    deletedChats = (socket, io) => {
        socket.on("deletedChats", (data) => {
            this._chatService.deletedChats(data, socket, io);
        });
    };
    markMessagesSeen = (socket, io) => {
        socket.on("markAsSeen", async (data) => {
            await this._chatService.markMessagesSeenSocket(data, socket, io);
        });
    };
}
exports.ChatEvents = ChatEvents;
