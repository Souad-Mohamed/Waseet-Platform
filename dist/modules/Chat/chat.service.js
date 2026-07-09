"use strict";
var __createBinding = (this && this.__createBinding) || (Object.create ? (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    var desc = Object.getOwnPropertyDescriptor(m, k);
    if (!desc || ("get" in desc ? !m.__esModule : desc.writable || desc.configurable)) {
      desc = { enumerable: true, get: function() { return m[k]; } };
    }
    Object.defineProperty(o, k2, desc);
}) : (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    o[k2] = m[k];
}));
var __setModuleDefault = (this && this.__setModuleDefault) || (Object.create ? (function(o, v) {
    Object.defineProperty(o, "default", { enumerable: true, value: v });
}) : function(o, v) {
    o["default"] = v;
});
var __importStar = (this && this.__importStar) || (function () {
    var ownKeys = function(o) {
        ownKeys = Object.getOwnPropertyNames || function (o) {
            var ar = [];
            for (var k in o) if (Object.prototype.hasOwnProperty.call(o, k)) ar[ar.length] = k;
            return ar;
        };
        return ownKeys(o);
    };
    return function (mod) {
        if (mod && mod.__esModule) return mod;
        var result = {};
        if (mod != null) for (var k = ownKeys(mod), i = 0; i < k.length; i++) if (k[i] !== "default") __createBinding(result, mod, k[i]);
        __setModuleDefault(result, mod);
        return result;
    };
})();
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.ChatService = void 0;
const chat_model_1 = __importStar(require("../../DB/models/chat.model"));
const message_model_1 = __importDefault(require("../../DB/models/message.model"));
const chat_validation_1 = require("./chat.validation");
const chat_repository_1 = require("../../DB/repositories/chat.repository");
const message_repository_1 = require("../../DB/repositories/message.repository");
const gateway_1 = require("../Gateway/gateway");
const user_repository_1 = require("../../DB/repositories/user.repository");
const user_model_1 = __importDefault(require("../../DB/models/user.model"));
const seekerJobs_model_1 = __importDefault(require("../../DB/models/seekerJobs.model"));
const seeker_repository_1 = require("../../DB/repositories/seeker.repository");
const seeker_model_1 = __importDefault(require("../../DB/models/seeker.model"));
const seekerJobs_repository_1 = require("../../DB/repositories/seekerJobs.repository");
const multer_cloud_1 = require("../../middleware/multer.cloud");
const messageMedia_repository_1 = require("../../DB/repositories/messageMedia.repository");
const messageMedia_model_1 = __importDefault(require("../../DB/models/messageMedia.model"));
class ChatService {
    constructor() { }
    _chatModel = new chat_repository_1.chatRepository(chat_model_1.default);
    _messageModel = new message_repository_1.MessageRepository(message_model_1.default);
    _userModel = new user_repository_1.userRepository(user_model_1.default);
    _seekerJobsModel = new seekerJobs_repository_1.seekerJobsRepository(seekerJobs_model_1.default);
    _seekerModel = new seeker_repository_1.seekerRepository(seeker_model_1.default);
    _messageMediaModel = new messageMedia_repository_1.MessageMediaRepository(messageMedia_model_1.default);
    getChatWithMessages = async (req, res) => {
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
    getMyChats = async (req, res) => {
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
            const result = await Promise.all(chats.map(async (chat) => {
                const lastMessage = await this._messageModel.findOne({
                    chatID: chat._id
                })
                    .sort({ createdAt: -1 })
                    .populate("senderID", "firstName lastName profileImage");
                const participantsWithJobs = await Promise.all(chat.participants.map(async (p) => {
                    const seekerJobs = await this._seekerJobsModel.find({
                        userId: p._id
                    }).populate("jobId", "jobName");
                    const jobs = seekerJobs.map((sj) => sj.jobId);
                    const seeker = await this._seekerModel.findOne({
                        userId: p._id
                    });
                    return {
                        ...p.toObject(),
                        fullName: `${p.firstName} ${p.lastName}`,
                        jobs,
                        bio: seeker?.bio || null,
                    };
                }));
                return {
                    ...chat.toObject(),
                    participants: participantsWithJobs,
                    lastMessage
                };
            }));
            return res.status(200).json({
                message: "success",
                chats: result
            });
        }
        catch (error) {
            return res.status(500).json({
                message: "error",
                error
            });
        }
    };
    updateMessage = async (req, res) => {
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
            const io = (0, gateway_1.getIo)();
            io.to(msg.chatID.toString()).emit("messageUpdated", msg);
            res.json({
                message: "Message updated",
                msg,
            });
        }
    };
    deleteMessages = async (req, res) => {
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
        const unauthorized = messages.some((msg) => msg.senderID.toString() !== user._id.toString());
        if (unauthorized) {
            return res.status(403).json({
                message: "You can't delete some of these messages",
            });
        }
        await message_model_1.default.deleteMany({
            _id: { $in: messageIds },
        });
        const io = (0, gateway_1.getIo)();
        const chatId = messages[0].chatID.toString();
        io.to(chatId).emit("messagesDeleted", {
            messageIds,
        });
        res.json({
            message: "Messages deleted successfully",
        });
    };
    deleteChats = async (req, res) => {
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
        const isParticipant = chats.some((chat) => chat.participants.some((p) => p.toString() === user._id.toString()));
        if (!isParticipant) {
            return res.status(403).json({ message: "You are not part of this chat" });
        }
        const messages = await this._messageModel.find({
            chatID: { $in: chatIds },
        });
        const messageIds = messages.map((m) => m._id);
        await this._messageModel.deleteMany({ chatID: { $in: chatIds } });
        await this._chatModel.deleteMany({ _id: { $in: chatIds } });
        const io = (0, gateway_1.getIo)();
        io.to(chatIds[0]).emit("chatDeleted", {
            chatIds,
            deletedMessageIds: messageIds,
        });
        res.json({
            message: "Chat and its messages deleted successfully",
            deletedMessageIds: messageIds,
        });
    };
    getUnreadMessages = async (req, res) => {
        const userId = req.user?._id;
        const unreadCounts = await message_model_1.default.aggregate([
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
    markAsSeen = async (req, res) => {
        const { chatId } = req.params;
        const userPhone = req.decoded?.phone;
        const user = await this._userModel.findOne({ phone: userPhone });
        if (!user) {
            return res.status(404).json({ message: "User not found" });
        }
        await this._messageModel.updateMany({
            chatID: chatId,
            senderID: { $ne: user._id },
            seen: false,
        }, {
            $set: { seen: true },
        });
        return res.status(200).json({
            message: "Seen updated",
        });
    };
    uploadMedia = async (req, res) => {
        try {
            const files = req.files;
            if (!files || files.length === 0) {
                return res.status(400).json({ message: "No files uploaded" });
            }
            const uploadedMedia = await Promise.all(files.map(async (file) => {
                const mediaURL = await (0, multer_cloud_1.uploadToCloudinary)(file);
                const mediaType = file.mimetype.startsWith("video/") ? "video" : "img";
                return { mediaURL, mediaType };
            }));
            return res.status(200).json({
                message: "success",
                media: uploadedMedia,
            });
        }
        catch (error) {
            return res.status(500).json({ message: "Upload failed", error });
        }
    };
    joinChat = async (data, socket) => {
        const { chatId } = data;
        socket.join(chatId);
    };
    sendMessage = async (data, socket, io) => {
        const result = chat_validation_1.messageSchema.safeParse(data);
        if (!result.success) {
            io.to(socket.id).emit("validationError", result.error.message);
            return;
        }
        const { content, sendTo, media } = result.data;
        const senderId = socket.data.user.userId;
        let chat = await this._chatModel.findOne({
            participants: { $all: [senderId, sendTo] },
        });
        if (!chat) {
            chat = await this._chatModel.create({
                participants: [senderId, sendTo],
                chatType: chat_model_1.ChatType.dm,
            });
        }
        const message = await this._messageModel.create({
            chatID: chat._id,
            senderID: senderId,
            message: content,
            hasMedia: !!media,
        });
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
            media: messageMedia,
            chatId: chat._id,
        };
        const receiverSocketId = gateway_1.connectingSockets.get(sendTo.toString());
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
    typing = async (data, socket, io) => {
        const { sendTo } = data;
        io.to(gateway_1.connectingSockets.get(sendTo.toString())).emit("userTyping", {
            from: socket.data.user,
        });
    };
    stopTyping = async (data, socket, io) => {
        const { sendTo } = data;
        io.to(gateway_1.connectingSockets.get(sendTo.toString())).emit("userStopTyping", {
            from: socket.data.user,
        });
    };
    messageUpdated = async (data, socket, io) => {
        const { messageId, message } = data;
        const msg = await this._messageModel.findById(messageId);
        if (!msg) {
            return;
        }
        await this._messageModel.updateOne({ _id: messageId }, { message });
        io.to(msg.chatID.toString()).emit("messageUpdated", msg);
    };
    deletedMessages = async (data, socket, io) => {
        const { messageIds } = data;
        if (!Array.isArray(messageIds) || messageIds.length === 0)
            return;
        const messages = await this._messageModel.find({
            _id: { $in: messageIds },
        });
        if (!messages.length)
            return;
        await this._messageModel.deleteMany({ _id: { $in: messageIds } });
        const groupedByChat = {};
        messages.forEach((msg) => {
            const chatId = msg.chatID.toString();
            if (!groupedByChat[chatId])
                groupedByChat[chatId] = [];
            groupedByChat[chatId].push(msg._id);
        });
        for (const chatId in groupedByChat) {
            io.to(chatId).emit("deletedMessages", {
                messageIds: groupedByChat[chatId],
            });
        }
    };
    deletedChats = async (data, socket, io) => {
        const userphone = socket.data.user.phone;
        const user = await this._userModel.findOne({ phone: userphone });
        if (!user)
            return;
        const chats = await this._chatModel.find({
            participants: user._id,
        });
        if (!chats.length)
            return;
        const chatIds = chats.map((c) => c._id);
        await this._chatModel.deleteMany({ _id: { $in: chatIds } });
        chatIds.forEach((chatId) => {
            io.to(chatId.toString()).emit("deletedChats", { chatId });
        });
    };
    markMessagesSeenSocket = async (data, socket, io) => {
        const { chatId } = data;
        const userPhone = socket.data.user.phone;
        const user = await this._userModel.findOne({ phone: userPhone });
        if (!user)
            return;
        await this._messageModel.updateMany({
            chatID: chatId,
            senderID: { $ne: user._id },
            seen: false,
        }, {
            $set: { seen: true },
        });
        io.to(chatId).emit("messagesSeen", {
            chatId,
            userId: user._id,
        });
    };
}
exports.ChatService = ChatService;
