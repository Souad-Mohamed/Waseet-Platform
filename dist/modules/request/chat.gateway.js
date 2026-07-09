"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.ChatGateway = void 0;
const chat_events_1 = require("./chat.events");
class ChatGateway {
    chatEvents = new chat_events_1.ChatEvents();
    register = (socket, io) => {
        this.chatEvents.joinChat(socket, io);
        this.chatEvents.sendMessage(socket, io);
        this.chatEvents.typing(socket, io);
        this.chatEvents.stopTyping(socket, io);
        this.chatEvents.messageUpdated(socket, io);
        this.chatEvents.deletedMessages(socket, io);
        this.chatEvents.deletedChats(socket, io);
        this.chatEvents.markMessagesSeen(socket, io);
    };
}
exports.ChatGateway = ChatGateway;
