import { Server, Socket } from "socket.io";
import { ChatService } from "./chat.service";

export class ChatEvents {
  private _chatService: ChatService = new ChatService();

  joinChat = (socket: Socket, io: Server) => {
    socket.on("joinChat", (data) => {
      this._chatService.joinChat(data, socket);
    });
  };

  sendMessage = (socket: Socket, io: Server) => {
    socket.on("sendMessage", (data) => {
      this._chatService.sendMessage(data, socket, io);
    });
  };

  typing = (socket: Socket, io: Server) => {
    socket.on("typing", (data) => {
      this._chatService.typing(data, socket, io);
    });
  };

  stopTyping = (socket: Socket, io: Server) => {
    socket.on("stopTyping", (data) => {
      this._chatService.stopTyping(data, socket, io);
    });
  };

  messageUpdated = (socket: Socket, io: Server) => {
    socket.on("messageUpdated", (data) => {
      this._chatService.messageUpdated(data, socket, io);
    });
  };

  deletedMessages = (socket: Socket, io: Server) => {
    socket.on("deletedMessages", (data) => {
      this._chatService.deletedMessages(data, socket, io);
    });
  };

  deletedChats = (socket: Socket, io: Server) => {
    socket.on("deletedChats", (data) => {
      this._chatService.deletedChats(data, socket, io);
    });
  };

  markMessagesSeen = (socket: Socket, io: Server) => {
    socket.on("markAsSeen", async (data) => {
      await this._chatService.markMessagesSeenSocket(data, socket, io);
    });
  };
}
