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
const express_1 = require("express");
const chatbot_service_1 = __importDefault(require("./chatbot.service"));
const CV = __importStar(require("./chatbot.validation"));
const Authentication_1 = require("../../middleware/Authentication");
const Validation_1 = require("../../middleware/Validation");
const multer_cloud_1 = require("../../middleware/multer.cloud");
const chatbotRouter = (0, express_1.Router)();
const upload = (0, multer_cloud_1.multercloud)({
    fileTypes: [...multer_cloud_1.fileValidation.image, ...multer_cloud_1.fileValidation.video],
    storeType: multer_cloud_1.storageEnum.cloud,
    maxSize: 10,
});
chatbotRouter.post("/login", (0, Authentication_1.Authentication)(), (0, Validation_1.Validation)({ body: CV.chatbotAnswerSchema }), chatbot_service_1.default.askNextQuestion);
chatbotRouter.post("/employer", (0, Authentication_1.Authentication)(), (0, Validation_1.Validation)({ body: CV.chatbotAnswerSchema }), chatbot_service_1.default.askNextQuestionEmployer);
chatbotRouter.post("/ask", (0, Authentication_1.Authentication)(), chatbot_service_1.default.askAssistant);
chatbotRouter.post("/client", (0, Authentication_1.Authentication)(), (0, Validation_1.Validation)({ body: CV.chatbotAnswerSchema }), chatbot_service_1.default.askNextQuestionClient);
chatbotRouter.get("/chats", (0, Authentication_1.Authentication)(), chatbot_service_1.default.getAllAIChats);
chatbotRouter.get("/chat/:chatId/messages", (0, Authentication_1.Authentication)(), chatbot_service_1.default.getChatMessages);
chatbotRouter.put("/chat/:chatId/rename", (0, Authentication_1.Authentication)(), chatbot_service_1.default.renameChat);
chatbotRouter.delete("/deleteChat/:chatId", (0, Authentication_1.Authentication)(), chatbot_service_1.default.deleteChat);
chatbotRouter.delete("/deleteChats", (0, Authentication_1.Authentication)(), chatbot_service_1.default.deleteAllChats);
chatbotRouter.post("/client", (0, Authentication_1.Authentication)(), (0, Validation_1.Validation)(CV.clientFieldsValidation), chatbot_service_1.default.askNextQuestionClient);
chatbotRouter.post("/quick-service", (0, Authentication_1.Authentication)(), upload.array("media", 3), chatbot_service_1.default.askClient);
exports.default = chatbotRouter;
