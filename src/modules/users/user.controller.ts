import { Router } from "express"
import US from "./user.service"
import * as UV from "./user.validation"
import { Validation } from "../../middleware/Validation"
import { Authentication } from "../../middleware/Authentication"
import { fileValidation, multercloud, storageEnum } from "../../middleware/multer.cloud"


const userRouter = Router()

const upload = multercloud({
  fileTypes: [...fileValidation.image],
  storeType: storageEnum.cloud, 
  maxSize: 10, 
});

userRouter.post("/sendOtp", US.sendOtp)
userRouter.post("/verifyOtp",Validation(UV.verifyOtpSchema), US.verifyOtp)
userRouter.post("/selectType", Authentication(),US.selectType)
userRouter.get("/profile", Authentication(),US.getUserProfile)
userRouter.patch("/update", Authentication(),US.updateUser)
userRouter.post("/upload", Authentication(),US.upload)
userRouter.post("/verification", Authentication(),
    upload.fields([
    { name: "idCard", maxCount: 1 },
    { name: "commercialRegister", maxCount: 1 },
  ]),US.verifyAccount)
userRouter.post("/review/:id", Authentication(),US.reviewVerification)  



export default  userRouter