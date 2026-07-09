import path, { resolve } from 'path'
import { config } from 'dotenv'
config({ path: resolve("./config/.env") })
import express, { Request, Response, NextFunction } from "express"
import cors from "cors"
import helmet from "helmet"
import { rateLimit } from "express-rate-limit"
import AppError from './utils/classError'
import userRouter from './modules/users/user.controller'
import checkConnection from './DB/connectionDB'
// import { createGetFilePresignedUrl, deleteFile, deleteFiles, getFile, listFiles } from './utils/s3.config'
import { promisify } from 'util'
import { pipeline } from 'stream'
import chatbotRouter from './modules/chatbot/chatbot.controller'
import jobsRouter from './modules/jobs/jobs.controller'
import { chatRouter } from './modules/Chat/chat.controller'
import { initializationIO } from './modules/Gateway/gateway'
import { createGetFilePresignedUrl } from './utils/s3.config'
import requestRouter from './modules/request/request.controller'
import offerRouter from './modules/offer/offer.controller'
import employerRouter from './modules/employer/employer.controller'
import notificationRouter from './modules/notification/notification.controller'
import settingsRouter from './modules/settings/settings.controller'
import subscriptionPlanRouter from './modules/subscriptionPlan/subscriptionPlan.controller'
import paymentRouter from './modules/payment/payment.controller'
import walletTransactionRouter from './modules/Wallettransaction/Wallettransaction.controller'
import walletRouter from './modules/wallet/wallet.controller'
import ratingRouter from './modules/rating/rating.controller'
const app: express.Application = express()
const port = process.env.PORT
 app.set('trust proxy', 1);
const limiter = rateLimit({
  windowMs: 5 * 60 * 1000,
  limit: 10,
  message: {
    error: "Game Over 😝 "
  },
  statusCode: 429,
  legacyHeaders: false,
  skipSuccessfulRequests: true

})

const writePipeLine = promisify(pipeline)





const bootstrap = () => {

   app.use(express.json())
  app.use("/users", userRouter)
  app.use("/chatbot", chatbotRouter)
  app.use("/jobs", jobsRouter)
  app.use("/chats", chatRouter)
  app.use("/requests", requestRouter)
  app.use("/offers", offerRouter)
  app.use("/employer", employerRouter)
  app.use("/notifications", notificationRouter)
  app.use("/settings", settingsRouter)
  app.use("/subscriptionPlan", subscriptionPlanRouter)
  app.use("/api/payments", paymentRouter)
  app.use("/wallet", walletRouter)
  app.use("/walletTransactions", walletTransactionRouter)
  app.use("/rating", ratingRouter)
  
  

  const allowedOrigins = ["http://localhost:4200",
    "http://localhost:3000",
    "http://localhost:5500",
    "http://127.0.0.1:5500",
    "http://localhost:5173",
    null];

  app.use(cors({
    origin: (origin, callback) => {
      if (!origin || allowedOrigins.includes(origin)) {
        callback(null, true);
      } else {
        callback(new Error("Not allowed by CORS"));
      }
    }
  }));

  app.use(helmet())
  app.use(limiter)

  checkConnection()


  

  // app.get("/upload/*path",async(req:Request,res:Response,next:NextFunction)=>{
  //   const {path}=req.params as unknown as {path:string[]}
  //   // const {downloadName}=req.query as unknown as {downloadName:string}
  //   const key=path.join("/") 
  //   const result=await getFile({
  //       	  Key:key
  //   })
  //   const stream=result.Body as  NodeJS.ReadableStream
  //   res.set("cross-origin-resource-policy","cross-origin")
  //   res.set("Content-Type", result?.ContentType || "application/octet-stream" )
  //     stream.pipe(res)
  //   // res.setHeader("Content-Type", result?.ContentType!)
  //   // if(downloadName){
  //   //   res.setHeader("Content-Disposition", `attachment; filename=${downloadName}`)
  //   // }

  //   // return res.status(200).json({message:"success" ,stream})
  // })
  //____________________________________________________________-

  app.use('{/*demo}', (req: Request, res: Response, next: NextFunction) => {
    throw new AppError(`Url Not Found ${req.originalUrl} 😝`, 404);
  })

  app.use((err: AppError, req: Request, res: Response, next: NextFunction) => {
    return res.status(err.statusCode as unknown as number || 500).json({ message: err.message, stack: err.stack, });
  })

  const server = app.listen(port, () => {
    console.log(`server is running on port ${port} 👻🔪`)
  })

  initializationIO(server)
  
}

export default bootstrap