"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.chatRouter = void 0;
const express_1 = require("express");
const chat_service_1 = require("./chat.service");
const Authentication_1 = require("../../middleware/Authentication");
const multer_cloud_1 = require("../../middleware/multer.cloud");
exports.chatRouter = (0, express_1.Router)({ mergeParams: true });
const CS = new chat_service_1.ChatService();
const upload = (0, multer_cloud_1.multercloud)({
    fileTypes: [...multer_cloud_1.fileValidation.image, ...multer_cloud_1.fileValidation.video],
    storeType: multer_cloud_1.storageEnum.cloud,
    maxSize: 50,
});
exports.chatRouter.get("/", (0, Authentication_1.Authentication)(), CS.getMyChats);
exports.chatRouter.get("/:chatId", (0, Authentication_1.Authentication)(), CS.getChatWithMessages);
exports.chatRouter.delete("/chats", (0, Authentication_1.Authentication)(), CS.deleteChats);
exports.chatRouter.delete("/messages", (0, Authentication_1.Authentication)(), CS.deleteMessages);
exports.chatRouter.put("/messages", (0, Authentication_1.Authentication)(), CS.updateMessage);
exports.chatRouter.post("/upload-media", (0, Authentication_1.Authentication)(), upload.array("files", 10), CS.uploadMedia);
exports.chatRouter.get("/unread", (0, Authentication_1.Authentication)(), CS.getUnreadMessages);
exports.chatRouter.patch("/seen/:chatId", (0, Authentication_1.Authentication)(), CS.markAsSeen);
exports.default = exports.chatRouter;
