import { Server, Socket } from "socket.io";
import { ChatEvents } from "./chat.events";

export class ChatGateway {

  private chatEvents: ChatEvents = new ChatEvents();

  register = (socket: Socket, io: Server) => {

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