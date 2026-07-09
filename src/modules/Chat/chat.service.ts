import { Server, Socket } from "socket.io";
import chatModel, { ChatType } from "../../DB/models/chat.model";
import messageModel from "../../DB/models/message.model";
import { messageSchema } from "./chat.validation";
import { chatRepository } from "../../DB/repositories/chat.repository";
import { MessageRepository } from "../../DB/repositories/message.repository";
import { connectingSockets, getIo } from "../Gateway/gateway";
import { NextFunction, Request, Response } from "express";
import { userRepository } from "../../DB/repositories/user.repository";
import userModel from "../../DB/models/user.model";
import seekerJobsModel from "../../DB/models/seekerJobs.model";
import { seekerRepository } from "../../DB/repositories/seeker.repository";
import seekerModel from "../../DB/models/seeker.model";
import { seekerJobsRepository } from "../../DB/repositories/seekerJobs.repository";
import { uploadToCloudinary } from "../../middleware/multer.cloud";
import { MessageMediaRepository } from "../../DB/repositories/messageMedia.repository";
import messageMediaModel from "../../DB/models/messageMedia.model";

export class ChatService {
  constructor() {}

  private _chatModel = new chatRepository(chatModel);
  private _messageModel = new MessageRepository(messageModel);
  private _userModel = new userRepository(userModel);
  private _seekerJobsModel = new seekerJobsRepository(seekerJobsModel);
  private _seekerModel = new seekerRepository(seekerModel);
  private _messageMediaModel = new MessageMediaRepository(messageMediaModel);

  //***************** REST API *****************

  //========================
  // get chat by id
  //========================
  getChatWithMessages = async (req: Request, res: Response) => {
    const { chatId } = req.params;

    const chat = await this._chatModel
      .findOne({ _id: chatId })
      .populate("participants", "firstName lastName profileImage");

    if (!chat) {
      return res.status(404).json({ message: "Chat not found" });
    }

    const messages = await this._messageModel
      .find({ chatID: chatId })
      .populate("senderID", "firstName lastName profileImage")
      .sort({ createdAt: 1 });

    res.json({
      message: "success",
      chat,
      messages,
    });
  };

  //******** GET MY CHATS ********
  getMyChats = async (req: Request, res: Response) => {
  try {
    const userPhone = req.decoded?.phone;

    const user = await this._userModel.findOne({ phone: userPhone });
    if (!user) {
      return res.status(404).json({ message: "User not found" });
    }

    const chats = await this._chatModel.find({
      participants: { $in: [user._id] }
    })
    .populate("participants")
    .sort({ updatedAt: -1 });

    const result = await Promise.all(
      chats.map(async (chat: any) => {

        const lastMessage = await this._messageModel.findOne({
          chatID: chat._id
        })
        .sort({ createdAt: -1 })
        .populate("senderID", "firstName lastName profileImage");

        const participantsWithJobs = await Promise.all(
          chat.participants.map(async (p: any) => {

            
            const seekerJobs = await this._seekerJobsModel.find({
              userId: p._id
            }).populate("jobId", "jobName");

            const jobs = seekerJobs.map((sj: any) => sj.jobId);

            // 🔹 bio من seeker
            const seeker = await this._seekerModel.findOne({
              userId: p._id
            });

            return {
              ...p.toObject(),
              fullName: `${p.firstName} ${p.lastName}`,
              jobs,
              bio: seeker?.bio || null,
              
            };
          })
        );

        return {
          ...chat.toObject(),
          participants: participantsWithJobs,
          lastMessage
        };
      })
    );

    return res.status(200).json({
      message: "success",
      chats: result
    });

  } catch (error) {
    return res.status(500).json({
      message: "error",
      error
    });
  }
};

  //**** UPDATE MESSAGE ****
  updateMessage = async (req: Request, res: Response) => {
    const messageId = req.params;
    const { message } = req.body;
    const userphone = req.decoded?.phone;

    const msg = await this._messageModel.findById(messageId);

    if (!msg) {
      return res.status(404).json({ message: "Message not found" });
    }
    const user = await this._userModel.findById(userphone);
    if (user) {
      if (msg.senderID.toString() !== user._id.toString()) {
        return res.status(403).json({ message: "You can't edit this message" });
      }

      await this._messageModel.updateOne({ _id: messageId }, { message });

      // socket event
      const io = getIo();
      io.to(msg.chatID.toString()).emit("messageUpdated", msg);

      res.json({
        message: "Message updated",
        msg,
      });
    }
  };

  //*** DELETE MESSAGE ***
  deleteMessages = async (req: Request, res: Response) => {
    const { messageIds } = req.body;
    const userphone = req.decoded?.phone;

    const messages = await this._messageModel.find({
      _id: { $in: messageIds },
    });

    if (!messages.length) {
      return res.status(404).json({ message: "Messages not found" });
    }

    const user = await this._userModel.findOne({ phone: userphone });
    if (!user) {
      return res.status(404).json({ message: "User not found" });
    }

    const unauthorized = messages.some(
      (msg) => msg.senderID.toString() !== user._id.toString(),
    );

    if (unauthorized) {
      return res.status(403).json({
        message: "You can't delete some of these messages",
      });
    }

    await messageModel.deleteMany({
      _id: { $in: messageIds },
    });

    // socket event
    const io = getIo();

    const chatId = messages[0]!.chatID.toString();

    io.to(chatId).emit("messagesDeleted", {
      messageIds,
    });

    res.json({
      message: "Messages deleted successfully",
    });
  };

  //*** DELETE CHATs ***
  deleteChats = async (req: Request, res: Response) => {
    const { chatIds } = req.body;
    const userphone = req.decoded?.phone;

    const chats = await this._chatModel.find({ _id: { $in: chatIds } });
    if (!chats) {
      return res.status(404).json({ message: "Chat not found" });
    }

    const user = await this._userModel.findOne({ phone: userphone });
    if (!user) {
      return res.status(404).json({ message: "User not found" });
    }

    const isParticipant = chats.some((chat) =>
      chat.participants.some((p) => p.toString() === user._id.toString()),
    );

    if (!isParticipant) {
      return res.status(403).json({ message: "You are not part of this chat" });
    }

    const messages = await this._messageModel.find({
      chatID: { $in: chatIds },
    });

    const messageIds = messages.map((m) => m._id);
    await this._messageModel.deleteMany({ chatID: { $in: chatIds } });

    await this._chatModel.deleteMany({ _id: { $in: chatIds } });

    // socket event
    const io = getIo();
    io.to(chatIds[0]).emit("chatDeleted", {
      chatIds,
      deletedMessageIds: messageIds,
    });

    res.json({
      message: "Chat and its messages deleted successfully",
      deletedMessageIds: messageIds,
    });
  };

  getUnreadMessages = async (req: Request, res: Response) => {
    const userId = req.user?._id;

    const unreadCounts = await messageModel.aggregate([
      {
        $match: {
          senderId: { $ne: userId },
          seen: false,
        },
      },
      {
        $group: {
          _id: "$chatId",
          unreadCount: { $sum: 1 },
        },
      },
    ]);

    res.json({
      chats: unreadCounts,
    });
  };

  markAsSeen = async (req: Request, res: Response) => {
    const { chatId } = req.params;
    const userPhone = req.decoded?.phone;

    const user = await this._userModel.findOne({ phone: userPhone });

    if (!user) {
      return res.status(404).json({ message: "User not found" });
    }

    await this._messageModel.updateMany(
      {
        chatID: chatId,
        senderID: { $ne: user._id },
        seen: false,
      },
      {
        $set: { seen: true },
      },
    );

    return res.status(200).json({
      message: "Seen updated",
    });
  };

  // REST — رفع الميديا والحصول على URL
  // ============================================
 uploadMedia = async (req: Request, res: Response) => {
  try {
    // ✅ cast صريح لأننا بنستخدم upload.array()
    const files = req.files as Express.Multer.File[];

    if (!files || files.length === 0) {
      return res.status(400).json({ message: "No files uploaded" });
    }

    // ✅ ارفعي كل الملفات على Cloudinary
    const uploadedMedia = await Promise.all(
      files.map(async (file) => {
        const mediaURL = await uploadToCloudinary(file);
        const mediaType = file.mimetype.startsWith("video/") ? "video" : "img";
        return { mediaURL, mediaType };
      })
    );

    return res.status(200).json({
      message: "success",
      media: uploadedMedia,
    });
  } catch (error) {
    return res.status(500).json({ message: "Upload failed", error });
  }
};
  //***************** SOCKET IO *****************

  //========================
  // join chat
  //========================
  joinChat = async (data: any, socket: Socket) => {
    const { chatId } = data;

    socket.join(chatId);
  };

  //========================
  // send message
  //========================

  // sendMessage = async (data: any, socket: Socket, io: Server) => {
  //   const result = messageSchema.safeParse(data);

  //   if (!result.success) {
  //     io.to(socket.id).emit("validationError", result.error.message);
  //     return;
  //   }

  //   const { content, sendTo } = result.data;

  //   const senderId = socket.data.user.userId;

  //   // find chat
  //   let chat = await this._chatModel.findOne({
  //     participants: { $all: [senderId, sendTo] },
  //   });

  //   // create chat if not exist
  //   if (!chat) {
  //     chat = await this._chatModel.create({
  //       participants: [senderId, sendTo],
  //       chatType: ChatType.dm,
  //     });
  //   }

  //   // save message
  //   const message = await this._messageModel.create({
  //     chatID: chat._id,
  //     senderID: senderId,
  //     message: content,
  //   });

  //   // send message realtime
  //   io.to(connectingSockets.get(sendTo.toString())!).emit("newMessage", {
  //     message,
  //     chatId: chat._id,
  //   });

  //   // update chat list
  //   io.to(connectingSockets.get(sendTo.toString())!).emit("chatUpdated", {
  //     chatId: chat._id,
  //     lastMessage: message,
  //     senderId,
  //   });

  //   io.to(socket.id).emit("messageSent", message);
  // };


  sendMessage = async (data: any, socket: Socket, io: Server) => {
    const result = messageSchema.safeParse(data);
    if (!result.success) {
      io.to(socket.id).emit("validationError", result.error.message);
      return;
    }

    const { content, sendTo, media } = result.data;
    const senderId = socket.data.user.userId;

    // find or create chat
    let chat = await this._chatModel.findOne({
      participants: { $all: [senderId, sendTo] },
    });

    if (!chat) {
      chat = await this._chatModel.create({
        participants: [senderId, sendTo],
        chatType: ChatType.dm,
      });
    }
    // ✅ save message
    const message = await this._messageModel.create({
      chatID: chat._id,
      senderID: senderId,
      message: content,
      hasMedia: !!media,   // true لو في ميديا
    });

    // ✅ save media لو موجودة
    let messageMedia = null;
    if (media) {
      messageMedia = await this._messageMediaModel.create({
        messageID: message._id,
        mediaType: media.mediaType,
        mediaURL: media.mediaURL,
      });
    }
    const payload = {
      message,
      media: messageMedia,   // null لو مفيش
      chatId: chat._id,
    };

    const receiverSocketId = connectingSockets.get(sendTo.toString());
    if (receiverSocketId) {
      io.to(receiverSocketId).emit("newMessage", payload);
      io.to(receiverSocketId).emit("chatUpdated", {
        chatId: chat._id,
        lastMessage: message,
        senderId,
      });
    }

    io.to(socket.id).emit("messageSent", payload);
  };

  //========================
  // typing
  //========================

  typing = async (data: any, socket: Socket, io: Server) => {
    const { sendTo } = data;

    io.to(connectingSockets.get(sendTo.toString())!).emit("userTyping", {
      from: socket.data.user,
    });
  };

  //========================
  // stop typing
  //========================

  stopTyping = async (data: any, socket: Socket, io: Server) => {
    const { sendTo } = data;

    io.to(connectingSockets.get(sendTo.toString())!).emit("userStopTyping", {
      from: socket.data.user,
    });
  };

  messageUpdated = async (data: any, socket: Socket, io: Server) => {
    const { messageId, message } = data;

    const msg = await this._messageModel.findById(messageId);

    if (!msg) {
      return;
    }

    await this._messageModel.updateOne({ _id: messageId }, { message });

    // socket event
    io.to(msg.chatID.toString()).emit("messageUpdated", msg);
  };

  //========================
  // delete message
  //========================

  deletedMessages = async (data: any, socket: Socket, io: Server) => {
    const { messageIds } = data;

    if (!Array.isArray(messageIds) || messageIds.length === 0) return;

    const messages = await this._messageModel.find({
      _id: { $in: messageIds },
    });

    if (!messages.length) return;

    await this._messageModel.deleteMany({ _id: { $in: messageIds } });

    const groupedByChat: { [key: string]: any[] } = {};

    messages.forEach((msg) => {
      const chatId = msg.chatID.toString();
      if (!groupedByChat[chatId]) groupedByChat[chatId] = [];
      groupedByChat[chatId].push(msg._id);
    });

    for (const chatId in groupedByChat) {
      io.to(chatId).emit("deletedMessages", {
        messageIds: groupedByChat[chatId],
      });
    }
  };

  //******
  deletedChats = async (data: any, socket: Socket, io: Server) => {
    const userphone = socket.data.user.phone;

    const user = await this._userModel.findOne({ phone: userphone });
    if (!user) return;

    const chats = await this._chatModel.find({
      participants: user._id,
    });

    if (!chats.length) return;

    const chatIds = chats.map((c) => c._id);

    await this._chatModel.deleteMany({ _id: { $in: chatIds } });

    chatIds.forEach((chatId) => {
      io.to(chatId.toString()).emit("deletedChats", { chatId });
    });
  };

  markMessagesSeenSocket = async (data: any, socket: Socket, io: Server) => {
    const { chatId } = data;

    const userPhone = socket.data.user.phone;

    const user = await this._userModel.findOne({ phone: userPhone });
    if (!user) return;

    await this._messageModel.updateMany(
      {
        chatID: chatId,
        senderID: { $ne: user._id },
        seen: false,
      },
      {
        $set: { seen: true },
      },
    );

    io.to(chatId).emit("messagesSeen", {
      chatId,
      userId: user._id,
    });
  };
}
