import { Router } from "express"
import  CB  from "./chatbot.service"
import * as CV from "./chatbot.validation"
import { Authentication } from "../../middleware/Authentication"
import { Validation } from "../../middleware/Validation"
import { multercloud, fileValidation, storageEnum } from "../../middleware/multer.cloud"

const chatbotRouter = Router()

const upload = multercloud({
  fileTypes: [...fileValidation.image, ...fileValidation.video],
  storeType: storageEnum.cloud, 
  maxSize: 10, 
});

chatbotRouter.post("/login", Authentication(),Validation({body:CV.chatbotAnswerSchema}),CB.askNextQuestion)
chatbotRouter.post("/employer", Authentication(),Validation({body:CV.chatbotAnswerSchema}),CB.askNextQuestionEmployer)
chatbotRouter.post("/ask", Authentication(),CB.askAssistant)
chatbotRouter.post("/client", Authentication(),Validation({body:CV.chatbotAnswerSchema}),CB.askNextQuestionClient)


chatbotRouter.get("/chats", Authentication(), CB.getAllAIChats);                
chatbotRouter.get("/chat/:chatId/messages", Authentication(), CB.getChatMessages); 


chatbotRouter.put("/chat/:chatId/rename", Authentication(), CB.renameChat);       
chatbotRouter.delete("/deleteChat/:chatId", Authentication(), CB.deleteChat);            
chatbotRouter.delete("/deleteChats", Authentication(), CB.deleteAllChats); 



chatbotRouter.post("/client", Authentication(),Validation(CV.clientFieldsValidation),CB.askNextQuestionClient)
chatbotRouter.post("/quick-service", Authentication(),upload.array("media",3),CB.askClient)

export default chatbotRouter 