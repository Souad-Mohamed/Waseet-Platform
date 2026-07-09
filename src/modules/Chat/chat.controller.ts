import { Router } from "express";
import { ChatService } from "./chat.service";
import { Authentication } from "../../middleware/Authentication";
import { fileValidation, multercloud, storageEnum } from "../../middleware/multer.cloud";

export const chatRouter = Router({ mergeParams: true });
const CS = new ChatService();

const upload = multercloud({
  fileTypes: [...fileValidation.image, ...fileValidation.video],
  storeType: storageEnum.cloud,
  maxSize: 50,
});

chatRouter.get("/", Authentication(), CS.getMyChats);
chatRouter.get("/:chatId", Authentication(), CS.getChatWithMessages);

chatRouter.delete("/chats", Authentication(), CS.deleteChats);
chatRouter.delete("/messages", Authentication(), CS.deleteMessages);

chatRouter.put("/messages", Authentication(), CS.updateMessage);

// ✅ upload media
chatRouter.post(
  "/upload-media",
  Authentication(),
  upload.array("files", 10),
  CS.uploadMedia
);

chatRouter.get("/unread", Authentication(), CS.getUnreadMessages);
chatRouter.patch("/seen/:chatId", Authentication(), CS.markAsSeen);

export default chatRouter;