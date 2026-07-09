import { Request, Response, NextFunction } from "express";
import { chatbotModel } from "../../DB/models/chatbot.model";
import userModel, {
  AccountStatus,
  genderType,
  ILocation,
  IUser,
  Role,
  UserTypeEum,
} from "../../DB/models/user.model";
import { userRepository } from "../../DB/repositories/user.repository";
import seekerModel, { ISeeker, SeekerType } from "../../DB/models/seeker.model";
import { chatbotRepository } from "../../DB/repositories/chatbot.repository";
import { seekerRepository } from "../../DB/repositories/seeker.repository";
import { seekerJobsRepository } from "../../DB/repositories/seekerJobs.repository";
import seekerJobsModel from "../../DB/models/seekerJobs.model";
import jobsModel, { JobType } from "../../DB/models/jobs.model";
import { JobsRepository } from "../../DB/repositories/Jobs.repository";
import { employerRepository } from "../../DB/repositories/employer.repository";
import employerModel, { IEmployer } from "../../DB/models/employer.model";
import {
  classifyIntent,
  extractJobFromMessage,
  extractProblemDescription,
  extractServiceDataFromConversation,
  generalReply,
  generateDynamicReply,
  getGeminiModel,
  isSortingOnly,
  normalizeJobText,
  refreshLocalJobs,
} from "../../service/gemini";
import mongoose, { Types } from "mongoose";
import { initializeLocalJobs } from "../../service/gemini";
import { requestRepository } from "../../DB/repositories/request.repository";
import requestModel from "../../DB/models/request.model";
import { getIo } from "../Gateway/gateway";
import { offerRepository } from "../../DB/repositories/offers.repository";
import offerModel from "../../DB/models/offers.model";
import {
  chatbotFieldsValidation,
  clientFieldsValidation,
  employerFieldsValidation,
} from "./chatbot.validation";
import { uploadToCloudinary } from "../../middleware/multer.cloud";
import { chatRepository } from "../../DB/repositories/chat.repository";
import chatModel, { ChatType } from "../../DB/models/chat.model";
import { MessageRepository } from "../../DB/repositories/message.repository";
import messageModel from "../../DB/models/message.model";

const formatLocation = (loc: any) => {
  if (!loc || typeof loc !== "object") return undefined;

  const lat = Number(loc.lat);
  const lng = Number(loc.lng);

  if (isNaN(lat) || isNaN(lng)) return undefined;

  // ✅ optional validation (مهم جدًا)
  if (lat < -90 || lat > 90) return undefined;
  if (lng < -180 || lng > 180) return undefined;

  return {
    type: "Point",
    coordinates: [lng, lat], // ⚠️ MongoDB format
  };
};
function calculateDistance(
  lat1: number,
  lon1: number,
  lat2: number,
  lon2: number,
): number {
  const R = 6371; // Earth's radius in km
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLon = ((lon2 - lon1) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos((lat1 * Math.PI) / 180) *
      Math.cos((lat2 * Math.PI) / 180) *
      Math.sin(dLon / 2) *
      Math.sin(dLon / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return R * c;
}

class ChatbotService {
  private _chatbotModel = new chatbotRepository(chatbotModel);
  private _userModel = new userRepository(userModel);
  private _seekerModel = new seekerRepository(seekerModel);
  private _seekerJobsModel = new seekerJobsRepository(seekerJobsModel);
  private _jobsModel = new JobsRepository(jobsModel);
  private _chatModel = new chatRepository(chatModel);
  private _messageModel = new MessageRepository(messageModel);
  private _employerModel = new employerRepository(employerModel);
  private refreshInterval: NodeJS.Timeout | null = null; // 👈 أضف هذا السطر
  private _requestModel = new requestRepository(requestModel);
  private _offerModel = new offerRepository(offerModel);
  

  constructor() {
    this.initLocalEmbeddings();
    this.startPeriodicRefresh(5 * 60 * 1000); // كل 5 دقائق
  }
  //====================================
  private async generateAIReply(prompt: string): Promise<string> {
    try {
      if (!getGeminiModel()) {
        return "تمام 👍 احكيلي أكتر عن المشكلة";
      }

      const result = await getGeminiModel()!.generateContent(prompt);

      return result.response.text();
    } catch {
      return "أهلا بيك 😊 قولي مشكلتك يمكن اقدر اساعك";
    }
  }
  //=====================================
  private async getJobFromDB(message: string) {
    let jobName = await extractJobFromMessage(message);
    if (!jobName) return null;

    jobName = normalizeJobText(jobName);

    let job = await this._jobsModel.findOne({
      jobName: { $regex: new RegExp(`^${jobName}$`, "i") },
    });

    if (!job) {
      job = await this._jobsModel.findOne({
        jobName: { $regex: jobName, $options: "i" },
      });
    }

    if (!job) return null;

    return {
      jobId: job._id,
      jobName: job.jobName,
    };
  }
  // ================= تهيئة embeddings عند بدء التشغيل =================
  private async initLocalEmbeddings() {
    try {
      const allJobNames = await this._jobsModel.find({}).distinct("jobName");
      if (allJobNames.length > 0) {
        await refreshLocalJobs(allJobNames);
        console.log(
          `✅ Loaded ${allJobNames.length} jobs for local embeddings`,
        );
      } else {
        console.warn(
          "⚠️ No jobs found in database, local embeddings not initialized",
        );
      }
    } catch (err) {
      console.error("Failed to initialize local embeddings:", err);
    }
  }

  // ================= تحديث embeddings دورياً =================
  private startPeriodicRefresh(intervalMs: number) {
    if (this.refreshInterval) clearInterval(this.refreshInterval);
    this.refreshInterval = setInterval(async () => {
      try {
        console.log("🔄 Periodic refresh of job embeddings started...");
        const allJobNames = await this._jobsModel.find({}).distinct("jobName");
        if (allJobNames.length > 0) {
          await refreshLocalJobs(allJobNames);
          console.log(
            `✅ Periodic refresh completed: ${allJobNames.length} jobs`,
          );
        } else {
          console.warn("⚠️ No jobs found during periodic refresh");
        }
      } catch (err) {
        console.error("Failed to refresh local embeddings:", err);
      }
    }, intervalMs);
  }
  public stopPeriodicRefresh() {
    if (this.refreshInterval) {
      clearInterval(this.refreshInterval);
      this.refreshInterval = null;
    }
  }

  private async getOrCreateAIUser(): Promise<mongoose.Types.ObjectId> {
    const AI_PHONE = "system_ai_assistant";
    let aiUser = await this._userModel.findOne({ phone: AI_PHONE });
    if (!aiUser) {
      aiUser = await this._userModel.create({
        phone: AI_PHONE,
        firstName: "AI",
        lastName: "Assistant",
        userType: UserTypeEum.client,
        accountStatus: AccountStatus.completed,
        role: Role.user,
      });
    }
    return aiUser._id;
  }

  // ================= REGISTER USER =================
  // askNextQuestion = async (req: Request, res: Response, next: NextFunction) => {
  //   try {
  //     let { sessionId, answer } = req.body;
  //     const phone = req.decoded?.phone;

  //     if (!phone) {
  //       return res
  //         .status(401)
  //         .json({ success: false, message: "Unauthorized" });
  //     }

  //     // ===== SESSION =====
  //     let session = sessionId
  //       ? await this._chatbotModel.findById(sessionId)
  //       : null;

  //     if (!session) {
  //       session = await this._chatbotModel.create({
  //         phone,
  //         answers: {},
  //         step: 0,
  //       });
  //     }

  //     // ===== USER =====
  //     const user = await this._userModel.findOne({ phone });
  //     if (!user) {
  //       return res
  //         .status(404)
  //         .json({ success: false, message: "User not found" });
  //     }

  //     // ===== QUESTIONS =====
  //     const questions = [
  //       { key: "firstName", question: "ما اسمك الأول؟", type: "text" },
  //       { key: "lastName", question: "ما اسم العائلة؟", type: "text" },
  //       { key: "age", question: "ما عمرك؟", type: "text" },

  //       {
  //         key: "gender",
  //         question: "اختر النوع",
  //         type: "select",
  //         options: ["male", "female"],
  //       },

  //       {
  //         key: "city",
  //         question: "اختر مدينتك",
  //         type: "select",
  //         options: ["القاهرة", "الإسكندرية", "الجيزة", "أخرى"],
  //       },

  //       {
  //         key: "customCity",
  //         question: "اكتب اسم مدينتك",
  //         type: "text",
  //       },

  //       {
  //         key: "location",
  //         question: "حدد موقعك 📍",
  //         type: "map",
  //       },

  //       {
  //         key: "type",
  //         question: "اختر نوع الحساب",
  //         type: "select",
  //         options: ["normal", "technical"],
  //       },

  //       {
  //         key: "bio",
  //         question: "اكتب نبذة عنك",
  //         type: "text",
  //       },

  //       {
  //         key: "job",
  //         question: "اختر وظيفتك المفضلة",
  //         type: "select",
  //         options: ["نجار", "كهربائي", "سباك", "أخرى"],
  //       },

  //       {
  //         key: "customJob",
  //         question: "اكتب اسم الوظيفة",
  //         type: "text",
  //       },
  //     ];

  //     // ===== INIT ANSWERS =====
  //     if (!session.answers) session.answers = {};
  //     const updateAnswers = { ...session.answers };

  //     if (answer !== undefined) {
  //       const current = questions[session.step];

  //       if (current) {
  //         // ✅ STEP VALIDATION
  //         try {
  //           const fieldSchema = chatbotFieldsValidation[current.key];

  //           if (fieldSchema) {
  //             answer = fieldSchema.parse(answer);
  //           }
  //         } catch (err: any) {
  //           return res.status(400).json({
  //             success: false,
  //             message: err.errors?.[0]?.message || "Invalid input",
  //           });
  //         }

  //         const updateUser: any = {};
  //         updateAnswers[current.key] = answer;

  //         switch (current.key) {
  //           case "firstName":
  //             updateUser.firstName = answer;
  //             break;

  //           case "lastName":
  //             updateUser.lastName = answer;
  //             break;

  //           case "age":
  //             updateUser.age = answer; // already transformed
  //             break;

  //           case "gender":
  //             updateUser.gender = answer;
  //             break;

  //           case "city":
  //             if (answer !== "أخرى") {
  //               updateUser.city = answer;
  //             }
  //             break;

  //           case "customCity":
  //             updateUser.city = answer;
  //             break;

  //           case "location":
  //             const loc = formatLocation(answer);
  //             if (!loc) {
  //               return res.status(400).json({
  //                 success: false,
  //                 message: "Invalid location",
  //               });
  //             }
  //             updateUser.location = loc;
  //             break;
  //         }
  //         // ===== SAVE USER =====
  //         if (Object.keys(updateUser).length > 0) {
  //           await this._userModel.findOneAndUpdate(
  //             { phone },
  //             { $set: updateUser },
  //             { new: true },
  //           );
  //         }

  //         // ===== JOB HANDLING 🔥 =====
  //         if (current.key === "job" || current.key === "customJob") {
  //           let jobName = "";

  //           if (current.key === "job" && answer !== "أخرى") {
  //             jobName = answer;
  //           }

  //           if (current.key === "customJob") {
  //             jobName = answer;
  //           }

  //           if (jobName) {
  //             let job = await this._jobsModel.findOne({ jobName });

  //             if (!job) {
  //               job = await this._jobsModel.create({ jobName });
  //             }

  //             await this._seekerJobsModel.findOneAndUpdate(
  //               { userId: user._id, jobId: job._id },
  //               { userId: user._id, jobId: job._id },
  //               { upsert: true, new: true },
  //             );
  //           }
  //         }

  //         // ===== UPDATE SESSION STEP 🔥 =====
  //         if (current.key === "city" && answer !== "أخرى") {
  //           session.step += 2; // skip customCity
  //         } else if (current.key === "job" && answer !== "أخرى") {
  //           session.step += 2; // skip customJob
  //         } else {
  //           session.step += 1;
  //         }

  //         session.answers = updateAnswers;
  //         await session.save();
  //       }
  //     }

  //     // ===== NEXT QUESTION =====
  //     const nextQuestion = questions[session.step];

  //     if (!nextQuestion) {
  //       // 🔥 UPDATE ACCOUNT STATUS
  //       await this._userModel.findOneAndUpdate(
  //         { phone },
  //         { $set: { accountStatus: AccountStatus.completed } },
  //         { new: true },
  //       );

  //       // 🔥🔥🔥 ADD THIS PART 🔥🔥🔥
  //       const existingSeeker = await this._seekerModel.findOne({
  //         userId: user._id,
  //       });

  //       if (!existingSeeker) {
  //         await this._seekerModel.create({
  //           userId: user._id,
  //           isWorker: session.answers.type === "technical",
  //           experience: 0, // أو خليها من user لو عندك
  //           bio: session.answers.bio || "",
  //           type: session.answers.type,
  //           is_available: true,
  //           is_verified: false,
  //         });
  //       }

  //       return res.json({
  //         success: true,
  //         done: true,
  //         message: "Registration completed successfully💃💃💃🎉🎉✨✨",
  //       });
  //     }

  //     return res.json({
  //       success: true,
  //       done: false,
  //       question: nextQuestion.question,
  //       type: nextQuestion.type,
  //       options: nextQuestion.options || null,
  //       sessionId: session._id,
  //     });
  //   } catch (error) {
  //     next(error);
  //   }
  // };

// askNextQuestion = async (req: Request, res: Response, next: NextFunction) => {
//   try {
//     let { sessionId, answer } = req.body;
//     const phone = req.decoded?.phone;

//     if (!phone) {
//       return res.status(401).json({ success: false, message: "Unauthorized" });
//     }

//     // ===== SESSION =====
//     let session = sessionId
//       ? await this._chatbotModel.findById(sessionId)
//       : null;

//     if (!session) {
//       session = await this._chatbotModel.create({
//         phone,
//         answers: {},
//         step: 0,
//       });
//     }

//     // ===== USER =====
//     const user = await this._userModel.findOne({ phone });
//     if (!user) {
//       return res.status(404).json({ success: false, message: "User not found" });
//     }

//     // ===== FETCH JOBS FROM DB (for job step options) =====
//     const allJobs = await this._jobsModel.find({});
//     const jobOptions = [...allJobs.map((j) => j.jobName)];

//     // ===== QUESTIONS =====
//     // ⚠️  "type" question removed — يُحدَّد تلقائياً من نوع الوظيفة في الـDB
//     const questions = [
//       { key: "firstName", question: "ما اسمك الأول؟", type: "text" },
//       { key: "lastName",  question: "ما اسم العائلة؟", type: "text" },
//       { key: "age",       question: "ما عمرك؟",        type: "text" },

//       {
//         key: "gender",
//         question: "اختر النوع",
//         type: "select",
//         options: ["male", "female"],
//       },

//       {
//         key: "city",
//         question: "اختر مدينتك",
//         type: "select",
//         options: ["القاهرة", "الإسكندرية", "الجيزة", "أخرى"],
//       },

//       { key: "customCity", question: "اكتب اسم مدينتك", type: "text" },

//       { key: "location", question: "حدد موقعك 📍", type: "map" },

//       { key: "bio", question: "اكتب نبذة عنك", type: "text" },

//       {
//         key: "job",
//         question: "اختر وظيفتك",
//         type: "select",
//         options: jobOptions, // ✅ ديناميكي من الـDB
//       },

//       { key: "customJob", question: "اكتب اسم الوظيفة", type: "text" },
//     ];

//     // ===== INIT ANSWERS =====
//     if (!session.answers) session.answers = {};
//     const updateAnswers = { ...session.answers };

//     if (answer !== undefined) {
//       const current = questions[session.step];

//       if (current) {
//         // ✅ STEP VALIDATION
//         try {
//           const fieldSchema = chatbotFieldsValidation[current.key];
//           if (fieldSchema) {
//             answer = fieldSchema.parse(answer);
//           }
//         } catch (err: any) {
//           return res.status(400).json({
//             success: false,
//             message: err.errors?.[0]?.message || "Invalid input",
//           });
//         }

//         const updateUser: any = {};
//         updateAnswers[current.key] = answer;

//         switch (current.key) {
//           case "firstName":
//             updateUser.firstName = answer;
//             break;

//           case "lastName":
//             updateUser.lastName = answer;
//             break;

//           case "age":
//             updateUser.age = answer;
//             break;

//           case "gender":
//             updateUser.gender = answer;
//             break;

//           case "city":
//             if (answer !== "أخرى") {
//               updateUser.city = answer;
//             }
//             break;

//           case "customCity":
//             updateUser.city = answer;
//             break;

//           case "location":
//             const loc = formatLocation(answer);
//             if (!loc) {
//               return res.status(400).json({
//                 success: false,
//                 message: "Invalid location",
//               });
//             }
//             updateUser.location = loc;
//             break;
//         }

//         // ===== SAVE USER =====
//         if (Object.keys(updateUser).length > 0) {
//           await this._userModel.findOneAndUpdate(
//             { phone },
//             { $set: updateUser },
//             { new: true }
//           );
//         }

//         // ===== JOB HANDLING 🔥 =====
//         if (current.key === "job" || current.key === "customJob") {
//           let jobName = "";

//           if (current.key === "job" && answer !== "أخرى") {
//             jobName = answer;
//           }
//           if (current.key === "customJob") {
//             jobName = answer;
//           }

//           if (jobName) {
//             // ✅ ابحث عن الوظيفة في الـDB لتحديد نوعها
//             let jobDoc = await this._jobsModel.findOne({ jobName });

//             if (!jobDoc) {
//               // وظيفة مخصصة غير موجودة → أنشئها كـ normal افتراضياً
//               // (يمكن للأدمن تعديل نوعها لاحقاً)
//               jobDoc = await this._jobsModel.create({
//                 jobName,
//                 type: JobType.normal,
//               });
//             }

//             // ✅ احفظ نوع الحساب من نوع الوظيفة تلقائياً
//             updateAnswers.type = jobDoc.type;
//             session.answers = updateAnswers;

//             // ربط الوظيفة بالـseeker
//             await this._seekerJobsModel.findOneAndUpdate(
//               { userId: user._id, jobId: jobDoc._id },
//               { userId: user._id, jobId: jobDoc._id },
//               { upsert: true, new: true }
//             );
//           }
//         }

//         // ===== UPDATE SESSION STEP 🔥 =====
//         if (current.key === "city" && answer !== "أخرى") {
//           session.step += 2; // skip customCity
//         } else if (current.key === "job" && answer !== "أخرى") {
//           session.step += 2; // skip customJob
//         } else {
//           session.step += 1;
//         }

//         session.answers = updateAnswers;
//         await session.save();
//       }
//     }

//     // ===== NEXT QUESTION =====
//     const nextQuestion = questions[session.step];

//     if (!nextQuestion) {
//       // ===== DETERMINE SEEKER TYPE FROM JOB 🔥 =====
//       // session.answers.type مُحدَّد تلقائياً عند اختيار الوظيفة
//       const seekerType: SeekerType =
//         session.answers.type === JobType.technical
//           ? SeekerType.technical
//           : SeekerType.normal;

//       // 🔥 UPDATE ACCOUNT STATUS
//       await this._userModel.findOneAndUpdate(
//         { phone },
//         { $set: { accountStatus: AccountStatus.completed } },
//         { new: true }
//       );

//       // 🔥 CREATE OR UPDATE SEEKER RECORD
//       // دايمًا نعمل update عشان نضمن إن الـtype والـisWorker صح
//       await this._seekerModel.findOneAndUpdate(
//         { userId: user._id },
//         {
//           $set: {
//             isWorker: seekerType === SeekerType.technical,
//             type: seekerType, // ✅ دايمًا يتحدث من نوع الوظيفة
//             bio: session.answers.bio || "",
//             is_available: true,
//           },
//           $setOnInsert: {
//             userId: user._id,
//             experience: 0,
//             is_verified: false,
//           },
//         },
//         { upsert: true, new: true }
//       );

//       return res.json({
//         success: true,
//         done: true,
//         message: "Registration completed successfully 🎉✨",
//       });
//     }

//     return res.json({
//       success: true,
//       done: false,
//       question: nextQuestion.question,
//       type: nextQuestion.type,
//       options: nextQuestion.options || null,
//       sessionId: session._id,
//     });
//   } catch (error) {
//     next(error);
//   }
// };

askNextQuestion = async (req: Request, res: Response, next: NextFunction) => {
  try {
    let { sessionId, answer } = req.body;
    const phone = req.decoded?.phone;

    if (!phone) {
      return res.status(401).json({ success: false, message: "Unauthorized" });
    }

    // ===== SESSION =====
    let session = sessionId
      ? await this._chatbotModel.findById(sessionId)
      : null;

    if (!session) {
      session = await this._chatbotModel.create({
        phone,
        answers: {},
        step: 0,
      });
    }

    // ===== USER =====
    const user = await this._userModel.findOne({ phone });
    if (!user) {
      return res.status(404).json({ success: false, message: "User not found" });
    }

    // ===== FETCH JOBS FROM DB (for job step options) =====
    const allJobs = await this._jobsModel.find({});
    const jobOptions = [...allJobs.map((j) => j.jobName)];

    // ===== QUESTIONS =====
    const questions = [
      { key: "firstName", question: "ما اسمك الأول؟",   type: "text" },
      { key: "lastName",  question: "ما اسم العائلة؟",  type: "text" },
      { key: "age",       question: "ما عمرك؟",          type: "text" },

      {
        key: "gender",
        question: "اختر النوع",
        type: "select",
        options: ["male", "female"],
      },

      {
        key: "city",
        question: "اختر مدينتك",
        type: "select",
        options: ["القاهرة", "الإسكندرية", "الجيزة", "أخرى"],
      },

      { key: "customCity", question: "اكتب اسم مدينتك", type: "text" },

      { key: "location", question: "حدد موقعك 📍", type: "map" },

      { key: "bio", question: "اكتب نبذة عنك", type: "text" },

      {
        key: "job",
        question: "اختر وظيفتك",
        type: "select",
        options: jobOptions, // ديناميكي من الـDB
      },

      // ⬇️ يظهر فقط لو اختار "أخرى"
      { key: "customJob", question: "اكتب اسم الوظيفة", type: "text" },

      // ⬇️ يظهر فقط بعد customJob — لتحديد نوع الوظيفة المخصصة
      {
        key: "customJobType",
        question: "اختر نوع الوظيفة",
        type: "select",
        options: [JobType.technical, JobType.normal],
      },
    ];

    // ===== INIT ANSWERS =====
    if (!session.answers) session.answers = {};
    const updateAnswers = { ...session.answers };

    if (answer !== undefined) {
      const current = questions[session.step];

      if (current) {
        // ===== VALIDATION =====
        try {
          const fieldSchema = chatbotFieldsValidation[current.key];
          if (fieldSchema) {
            answer = fieldSchema.parse(answer);
          }
        } catch (err: any) {
          return res.status(400).json({
            success: false,
            message: err.errors?.[0]?.message || "Invalid input",
          });
        }

        const updateUser: any = {};
        updateAnswers[current.key] = answer;

        switch (current.key) {
          case "firstName":
            updateUser.firstName = answer;
            break;

          case "lastName":
            updateUser.lastName = answer;
            break;

          case "age":
            updateUser.age = answer;
            break;

          case "gender":
            updateUser.gender = answer;
            break;

          case "city":
            if (answer !== "أخرى") updateUser.city = answer;
            break;

          case "customCity":
            updateUser.city = answer;
            break;

          case "location":
            const loc = formatLocation(answer);
            if (!loc) {
              return res.status(400).json({
                success: false,
                message: "Invalid location",
              });
            }
            updateUser.location = loc;
            break;
        }

        // ===== SAVE USER =====
        if (Object.keys(updateUser).length > 0) {
          await this._userModel.findOneAndUpdate(
            { phone },
            { $set: updateUser },
            { new: true }
          );
        }

        // ===== JOB HANDLING =====

        // حالة 1️⃣ — اختار وظيفة من القائمة (مش "أخرى")
        if (current.key === "job" && answer !== "أخرى") {
          const jobDoc = await this._jobsModel.findOne({ jobName: answer });

          if (jobDoc) {
            // نوع الوظيفة محدد من الـDB مباشرة
            updateAnswers.type = jobDoc.type;

            await this._seekerJobsModel.findOneAndUpdate(
              { userId: user._id, jobId: jobDoc._id },
              { userId: user._id, jobId: jobDoc._id },
              { upsert: true, new: true }
            );
          }
        }

        // حالة 2️⃣ — أدخل اسم وظيفة مخصصة → هنسأله عن النوع في الخطوة الجاية
        // لا نفعل شيء هنا، customJobType هيكمل

        // حالة 3️⃣ — اختار نوع الوظيفة المخصصة
        if (current.key === "customJobType") {
          const jobName = updateAnswers.customJob as string;
          const jobType  = answer as JobType; // technical | normal

          // أنشئ الوظيفة في الـDB بالنوع اللي اختاره المستخدم
          let jobDoc = await this._jobsModel.findOne({ jobName });
          if (!jobDoc) {
            jobDoc = await this._jobsModel.create({ jobName, type: jobType });
          }

          // احفظ النوع في الـsession
          updateAnswers.type = jobDoc.type;

          // اربط الوظيفة بالـseeker
          await this._seekerJobsModel.findOneAndUpdate(
            { userId: user._id, jobId: jobDoc._id },
            { userId: user._id, jobId: jobDoc._id },
            { upsert: true, new: true }
          );
        }

        // ===== STEP NAVIGATION =====
        if (current.key === "city" && answer !== "أخرى") {
          session.step += 2; // تخطي customCity
        } else if (current.key === "job" && answer !== "أخرى") {
          session.step += 3; // تخطي customJob + customJobType
        } else {
          session.step += 1;
        }

        session.answers = updateAnswers;
        await session.save();
      }
    }

    // ===== NEXT QUESTION =====
    const nextQuestion = questions[session.step];

    if (!nextQuestion) {
      // ===== DETERMINE SEEKER TYPE FROM JOB =====
      const seekerType: SeekerType =
        session.answers.type === JobType.technical
          ? SeekerType.technical
          : SeekerType.normal;

      // UPDATE ACCOUNT STATUS
      await this._userModel.findOneAndUpdate(
        { phone },
        { $set: { accountStatus: AccountStatus.completed } },
        { new: true }
      );

      // CREATE OR UPDATE SEEKER
      await this._seekerModel.findOneAndUpdate(
        { userId: user._id },
        {
          $set: {
            isWorker:     seekerType === SeekerType.technical,
            type:         seekerType,
            bio:          session.answers.bio || "",
            is_available: true,
          },
          $setOnInsert: {
            userId:      user._id,
            experience:  0,
            is_verified: false,
          },
        },
        { upsert: true, new: true }
      );

      return res.json({
        success: true,
        done: true,
        message: "Registration completed successfully 🎉✨",
      });
    }

    return res.json({
      success: true,
      done: false,
      question: nextQuestion.question,
      type:     nextQuestion.type,
      options:  nextQuestion.options || null,
      sessionId: session._id,
    });
  } catch (error) {
    next(error);
  }
};


  // ================= EMPLOYER CHATBOT ================
//   askNextQuestionEmployer = async (
//     req: Request,
//     res: Response,
//     next: NextFunction,
//   ) => {
//     try {
//       const { sessionId } = req.body;
//       let answer = req.body.answer; // 👈 بدل const

//       const userPhone = req.decoded?.phone;

//       if (!userPhone) {
//         return res.status(401).json({
//           success: false,
//           message: "Unauthorized",
//         });
//       }

//       // ===== SESSION =====
//       let session = sessionId
//         ? await this._chatbotModel.findById(sessionId)
//         : null;

//       if (!session) {
//         session = await this._chatbotModel.create({
//           phone: userPhone,
//           answers: {},
//           step: 0,
//         });
//       }

//       // ===== USER =====
//       const user = await this._userModel.findOne({ phone: userPhone });

//       if (!user) {
//         return res.status(404).json({
//           success: false,
//           message: "User not found",
//         });
//       }

//       // ===== QUESTIONS =====
//       const employerQuestions = [
//         { key: "firstName", question: "ما اسمك الأول؟", type: "text" },
//         { key: "lastName", question: "ما اسم العائلة؟", type: "text" },
//         { key: "age", question: "ما عمرك؟", type: "text" },
//         {
//           key: "gender",
//           question: "اختر النوع",
//           type: "select",
//           options: ["male", "female"],
//         },
//         {
//           key: "city",
//           question: "اختر مدينتك",
//           type: "select",
//           options: ["القاهرة", "الإسكندرية", "الجيزة", "أخرى"],
//         },
//         { key: "customCity", question: "اكتب اسم مدينتك", type: "text" },
//         { key: "location", question: "حدد موقعك 📍", type: "map" },
//         { key: "companyName", question: "اسم الشركة", type: "text" },
//         { key: "bio", question: "نبذة عن الشركة", type: "text" },
//       ];

//       // ===== INIT =====
//       if (!session.answers) session.answers = {};
//       const updateAnswers = { ...session.answers };

//       // ===== SAVE ANSWER =====
// if (answer !== undefined) {
//   const current = employerQuestions[session.step];

//   if (current) {
//     const updateUser: any = {};

//     // 🔥 VALIDATION
//     try {
//       const schema = employerFieldsValidation[current.key];
//       if (schema) {
//         answer = schema.parse(answer);
//       }
//     } catch (err: any) {
//       return res.status(400).json({
//         success: false,
//         message: err.errors?.[0]?.message || "Invalid input",
//       });
//     }

//     updateAnswers[current.key] = answer;

//     // ===== USER UPDATE =====
//     switch (current.key) {
//       case "firstName":
//         updateUser.firstName = answer;
//         break;
//       case "lastName":
//         updateUser.lastName = answer;
//         break;
//       case "age":
//         updateUser.age = answer;
//         break;
//       case "gender":
//         updateUser.gender = answer;
//         break;
//       case "city":
//         if (answer !== "أخرى") updateUser.city = answer;
//         break;
//       case "customCity":
//         updateUser.city = answer;
//         break;
//       case "location":
//         const loc = formatLocation(answer);
//         if (loc) updateUser.location = loc;
//         break;
//       case "companyName":
//         updateUser.companyName = answer;
//         break;
//       case "bio":
//         updateUser.bio = answer;
//         break;
//     }

//     // ===== SAVE USER =====
//     if (Object.keys(updateUser).length > 0) {
//       const updated = await this._userModel.findOneAndUpdate(
//         { phone: userPhone },
//         { $set: updateUser },
//         { new: true },
//       );

//       // ✅ تأكدي إن الحفظ اشتغل
//       if (!updated) {
//         return res.status(500).json({
//           success: false,
//           message: `Failed to update user at step: ${current.key}`,
//         });
//       }
//     }

//     // ===== STEP UPDATE =====
//     if (current.key === "city" && answer !== "أخرى") {
//       session.step += 2;
//     } else {
//       session.step += 1;
//     }

//     session.answers = updateAnswers;
//     session.markModified("answers"); // ✅ الإصلاح الأساسي
//     await session.save();
//   }
// }

      

//       // ===== NEXT QUESTION =====
//       const nextQuestion = employerQuestions[session.step];

//       if (!nextQuestion) {
//         await this._userModel.findOneAndUpdate(
//           { phone: userPhone },
//           { $set: { accountStatus: AccountStatus.completed } },
//           { new: true },
//         );

//         return res.json({
//           success: true,
//           done: true,
//           message: "Employer registration completed 🎉🔥",
//         });
//       }

//       return res.json({
//         success: true,
//         done: false,
//         question: nextQuestion.question,
//         type: nextQuestion.type,
//         options: nextQuestion.options || null,
//         sessionId: session._id,
//       });
//     } catch (error) {
//       next(error);
//     }
//   };





askNextQuestionEmployer = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { sessionId } = req.body;
    let answer = req.body.answer;
    const userPhone = req.decoded?.phone;

    if (!userPhone) {
      return res.status(401).json({ success: false, message: "Unauthorized" });
    }

    // ===== SESSION =====
    let session = sessionId ? await this._chatbotModel.findById(sessionId) : null;
    if (!session) {
      session = await this._chatbotModel.create({ phone: userPhone, answers: {}, step: 0 });
    }

    // ===== USER =====
    const user = await this._userModel.findOne({ phone: userPhone });
    if (!user) {
      return res.status(404).json({ success: false, message: "User not found" });
    }

    // ===== QUESTIONS =====
    const employerQuestions = [
      { key: "firstName",   question: "ما اسمك الأول؟",      type: "text" },
      { key: "lastName",    question: "ما اسم العائلة؟",      type: "text" },
      { key: "age",         question: "ما عمرك؟",             type: "text" },
      { key: "gender",      question: "اختر النوع",           type: "select", options: ["male", "female"] },
      { key: "city",        question: "اختر مدينتك",          type: "select", options: ["القاهرة", "الإسكندرية", "الجيزة", "أخرى"] },
      { key: "customCity",  question: "اكتب اسم مدينتك",      type: "text" },
      { key: "location",    question: "حدد موقعك 📍",          type: "map" },
      { key: "companyName", question: "اسم الشركة",           type: "text" },
      { key: "bio",         question: "نبذة عن الشركة",       type: "text" },
    ];

    if (!session.answers) session.answers = {};
    const updateAnswers = { ...session.answers };

    // ===== SAVE ANSWER =====
    if (answer !== undefined) {
      const current = employerQuestions[session.step];

      if (current) {
        // 🔥 VALIDATION
        try {
          const schema = employerFieldsValidation[current.key];
          if (schema) answer = schema.parse(answer);
        } catch (err: any) {
          return res.status(400).json({
            success: false,
            message: err.errors?.[0]?.message || "Invalid input",
          });
        }

        updateAnswers[current.key] = answer;

        // ✅ fields تروح لـ User
        const updateUser: any = {};

        // ✅ fields تروح لـ Employer
        const updateEmployer: any = {};

        switch (current.key) {
          case "firstName":
            updateUser.firstName = answer;
            break;
          case "lastName":
            updateUser.lastName = answer;
            break;
          case "age":
            updateUser.age = answer;
            break;
          case "gender":
            updateUser.gender = answer;
            break;
          case "city":
            if (answer !== "أخرى") updateUser.city = answer;
            break;
          case "customCity":
            updateUser.city = answer;
            break;
          case "location":
            const loc = formatLocation(answer);
            if (loc) updateUser.location = loc;
            break;

          // ✅ دول بيروحوا Employer مش User
          case "companyName":
            updateEmployer.companyName = answer;
            break;
          case "bio":
            updateEmployer.bio = answer;
            break;
        }

        // ===== SAVE USER =====
        if (Object.keys(updateUser).length > 0) {
          const updated = await this._userModel.findOneAndUpdate(
            { phone: userPhone },
            { $set: updateUser },
            { new: true },
          );
          if (!updated) {
            return res.status(500).json({
              success: false,
              message: `Failed to update user at step: ${current.key}`,
            });
          }
        }

        // ✅ SAVE EMPLOYER
        if (Object.keys(updateEmployer).length > 0) {
          await this._employerModel.findOneAndUpdate(
            { userID: user._id },
            { $set: updateEmployer },
            { upsert: true, new: true }, // ✅ ينشئه لو مش موجود
          );
        }

        // ===== STEP UPDATE =====
        if (current.key === "city" && answer !== "أخرى") {
          session.step += 2;
        } else {
          session.step += 1;
        }

        session.answers = updateAnswers;
        session.markModified("answers");
        await session.save();
      }
    }

    // ===== NEXT QUESTION =====
    const nextQuestion = employerQuestions[session.step];

    if (!nextQuestion) {
      // ✅ خلّصنا — حدّثي الـ accountStatus
      await this._userModel.findOneAndUpdate(
        { phone: userPhone },
        { $set: { accountStatus: AccountStatus.completed } },
        { new: true },
      );

      // ✅ تأكدي إن الـ Employer document موجود
      await this._employerModel.findOneAndUpdate(
        { userID: user._id },
        { $setOnInsert: { userID: user._id } },
        { upsert: true, new: true },
      );

      return res.json({
        success: true,
        done: true,
        message: "Employer registration completed 🎉🔥",
      });
    }

    return res.json({
      success: true,
      done: false,
      question: nextQuestion.question,
      type: nextQuestion.type,
      options: nextQuestion.options || null,
      sessionId: session._id,
    });

  } catch (error) {
    next(error);
  }
};

  // ================= SMART AI ASSISTANT ===============
  askAssistant = async (req: Request, res: Response, next: NextFunction) => {
    try {
      const { message, chatId: requestedChatId } = req.body;
      const phone = req.decoded?.phone;

      if (!phone)
        return res
          .status(401)
          .json({ success: false, message: "Unauthorized" });
      if (!message?.trim()) {
        return res.json({
          success: true,
          reply:
            "الرجاء كتابة المهنة التي تبحث عنها (مثل كهربائي، نجار، سباك).",
          suggestions: ["نجار", "كهربائي", "سباك", "كاشير"],
        });
      }

      const realUser = await this._userModel.findOne({ phone });
      if (!realUser) throw new Error("User not found");

      const aiUserId = await this.getOrCreateAIUser();

      let aiChatId: mongoose.Types.ObjectId;
      if (requestedChatId) {
        const chat = await this._chatModel.findOne({
          _id: requestedChatId,
          participants: { $all: [realUser._id, aiUserId] },
        });
        if (!chat) {
          return res.status(404).json({
            success: false,
            message: "Chat not found or unauthorized",
          });
        }
        aiChatId = chat._id;
      } else {
        const newChat = await this._chatModel.create({
          participants: [realUser._id, aiUserId],
          chatType: ChatType.dm,
        });
        aiChatId = newChat._id;
      }

      // Save user message
      await this._messageModel.create({
        chatID: aiChatId,
        senderID: realUser._id,
        message,
      });

      const intent = await classifyIntent(message);
      console.log("Intent:", intent);

      if (intent === "general_chat") {
        const reply = await generalReply(message);
        await this._messageModel.create({
          chatID: aiChatId,
          senderID: aiUserId,
          message: reply,
        });
        return res.json({
          success: true,
          reply,
          suggestions: ["نجار", "كهربائي", "سباك", "كاشير"],
          chatId: aiChatId,
        });
      }

      // Extract job
      let extractedJob = await extractJobFromMessage(message);
      if (extractedJob) extractedJob = normalizeJobText(extractedJob);
      console.log("Extracted job:", extractedJob);

      const isSortingCommand = isSortingOnly(message);
      let job: string | null = null;

      let session = await this._chatbotModel.findOne({ phone });
      if (!session)
        session = await this._chatbotModel.create({
          phone,
          answers: {},
          step: 0,
        });

      if (extractedJob) {
        job = extractedJob;
      } else if (isSortingCommand && session.lastJob) {
        job = session.lastJob;
        console.log("Using lastJob for sorting command:", job);
      }

      if (!job) {
        const reply = "ممكن توضح المهنة اللي بتدور عليها؟ 😊";
        await this._messageModel.create({
          chatID: aiChatId,
          senderID: aiUserId,
          message: reply,
        });
        return res.json({
          success: true,
          reply,
          suggestions: ["نجار", "كهربائي", "سباك", "كاشير"],
          chatId: aiChatId,
        });
      }

      // Find job in DB
      let matchedJob = await this._jobsModel.findOne({
        jobName: { $regex: new RegExp(`^${job}$`, "i") },
      });

      if (!matchedJob) {
        const partialMatches = await this._jobsModel.find({
          jobName: { $regex: new RegExp(job, "i") },
        });
        if (partialMatches.length === 0) {
          await this._chatbotModel.findOneAndUpdate(
            { phone },
            { $set: { lastJob: null } },
          );
          const reply = `المهنة "${job}" غير موجودة أو غير متاحة حالياً. 😕 جرب واحدة من هذه:`;
          await this._messageModel.create({
            chatID: aiChatId,
            senderID: aiUserId,
            message: reply,
          });
          return res.json({
            success: true,
            reply,
            suggestions: ["نجار", "كهربائي", "سباك", "كاشير"],
            chatId: aiChatId,
          });
        }
        matchedJob = partialMatches[0]!;
        job = matchedJob.jobName;
        console.log(`Partial match accepted: ${job}`);
      }

      await this._chatbotModel.findOneAndUpdate(
        { phone },
        { $set: { lastJob: job } },
      );

      // Get seekers
      const seekerJobs = await this._seekerJobsModel.find({
        jobId: matchedJob._id,
      });
      const userIds = [
        ...new Set(seekerJobs.map((sj) => sj.userId.toString())),
      ].map((id) => new mongoose.Types.ObjectId(id));

      if (userIds.length === 0) {
        const reply = `لا يوجد مرشحين لوظيفة "${job}" حالياً. 🧑‍🔧`;
        await this._messageModel.create({
          chatID: aiChatId,
          senderID: aiUserId,
          message: reply,
        });
        return res.json({
          success: true,
          reply,
          suggestions: ["جرب مهنة تانية", "عرض الكل"],
          chatId: aiChatId,
        });
      }

      let seekersWithUsers = await this._seekerModel.aggregate([
        { $match: { userId: { $in: userIds } } },
        {
          $addFields: {
            is_available: { $ifNull: ["$is_available", true] },
            experienceNum: { $toInt: { $ifNull: ["$experience", "0"] } },
          },
        },
        { $match: { is_available: true } },
        {
          $lookup: {
            from: "users",
            localField: "userId",
            foreignField: "_id",
            as: "user",
          },
        },
        { $unwind: "$user" },
      ]);

      if (!seekersWithUsers.length) {
        const reply = `لا يوجد مرشحين متاحين لوظيفة "${job}" حالياً.`;
        await this._messageModel.create({
          chatID: aiChatId,
          senderID: aiUserId,
          message: reply,
        });
        return res.json({ success: true, reply, chatId: aiChatId });
      }

      // Distance calculation
      const currentUser = await this._userModel.findOne({ phone });
      let currentCoords: { lat: number; lng: number } | null = null;
      if (currentUser?.location?.coordinates) {
        const [lng, lat] = currentUser.location.coordinates;
        currentCoords = { lat, lng };
      }

      const resultsWithDistance = seekersWithUsers.map((item) => {
        let distance = null;
        if (currentCoords && item.user.location?.coordinates) {
          const [lng2, lat2] = item.user.location.coordinates;
          distance = calculateDistance(
            currentCoords.lat,
            currentCoords.lng,
            lat2,
            lng2,
          );
        }
        return {
          id: item._id,
          name: `${item.user.firstName || ""} ${item.user.lastName || ""}`,
          age: item.user.age,
          city: item.user.city,
          experience: item.experienceNum,
          bio: item.bio,
          distance,
        };
      });

      const lowerMsg = message.toLowerCase();
      let sortBy: "nearest" | "best_rating" = "nearest";
      if (
        lowerMsg.includes("أعلى تقييم") ||
        lowerMsg.includes("أفضل") ||
        lowerMsg.includes("أحسن")
      ) {
        sortBy = "best_rating";
        resultsWithDistance.sort(
          (a, b) => (b.experience || 0) - (a.experience || 0),
        );
      } else {
        sortBy = "nearest";
        resultsWithDistance.sort(
          (a, b) => (a.distance ?? Infinity) - (b.distance ?? Infinity),
        );
      }

      const resultsList = resultsWithDistance.map((item) => ({
        ...item,
        distance:
          item.distance !== null
            ? `${Math.round(item.distance)} كم`
            : "غير محدد",
      }));

      let reply = await generateDynamicReply(
        resultsList.length,
        job,
        null,
        sortBy,
      );

      if (sortBy === "nearest" && currentCoords && resultsList.length) {
        const nearest = resultsList[0];
        const farthest = resultsList[resultsList.length - 1];
        if (nearest?.distance !== "غير محدد") {
          reply += ` 🔹 أقربهم: ${nearest?.name} (${nearest?.distance})`;
          if (
            farthest?.distance !== "غير محدد" &&
            nearest?.name !== farthest?.name
          ) {
            reply += ` 🔹 أبعدهم: ${farthest?.name} (${farthest?.distance})`;
          }
        }
      }

      // Save AI reply
      await this._messageModel.create({
        chatID: aiChatId,
        senderID: aiUserId,
        message: reply,
      });

      return res.json({
        success: true,
        reply,
        seekers: resultsList,
        suggestions: ["أقرب واحد", "أعلى تقييم", "تعديل البحث"],
        chatId: aiChatId,
      });
    } catch (error) {
      console.error("AI Assistant Error:", error);
      next(error);
    }
  };
  //========================= GET ALL AI CHATS =========================
  getAllAIChats = async (req: Request, res: Response, next: NextFunction) => {
    try {
      const phone = req.decoded?.phone;
      const realUser = await this._userModel.findOne({ phone });
      if (!realUser) throw new Error("User not found");

      const aiUserId = await this.getOrCreateAIUser();

      const chats = await this._chatModel
        .find({
          participants: { $all: [realUser._id, aiUserId] },
          chatType: ChatType.dm,
        })
        .sort({ updatedAt: -1 })
        .lean();

      const enrichedChats = await Promise.all(
        chats.map(async (chat) => {
          const lastMessage = await this._messageModel
            .findOne({ chatID: chat._id })
            .sort({ createdAt: -1 })
            .lean();
          const messageCount = await this._messageModel.countDocuments({
            chatID: chat._id,
          });
          return {
            _id: chat._id,
            participants: chat.participants,
            createdAt: (chat as any).createdAt, // ✅ TypeScript now accepts
            updatedAt: (chat as any).updatedAt, // ✅ TypeScript now accepts
            lastMessage: lastMessage?.message || null,
            messageCount,
          };
        }),
      );

      return res.json({ success: true, chats: enrichedChats });
    } catch (error) {
      next(error);
    }
  };
  //========================= GET CHAT MESSAGES =========================
  getChatMessages = async (req: Request, res: Response, next: NextFunction) => {
    try {
      const { chatId } = req.params;
      const phone = req.decoded?.phone;
      const realUser = await this._userModel.findOne({ phone });
      if (!realUser) throw new Error("User not found");

      const aiUserId = await this.getOrCreateAIUser();

      // التحقق من صلاحية المستخدم لهذه المحادثة
      const chat = await this._chatModel.findOne({
        _id: chatId,
        participants: { $all: [realUser._id, aiUserId] },
      });
      if (!chat) {
        return res
          .status(404)
          .json({ success: false, message: "Chat not found or unauthorized" });
      }

      // جلب جميع الرسائل مرتبة تصاعدياً (الأقدم أولاً)
      const messages = await this._messageModel
        .find({ chatID: chatId })
        .populate("senderID", "firstName lastName")
        .sort({ createdAt: 1 })
        .exec();

      return res.json({ success: true, messages });
    } catch (error) {
      next(error);
    }
  };
  // ================= RENAME CHAT =================
  renameChat = async (req: Request, res: Response, next: NextFunction) => {
    try {
      const { chatId } = req.params;
      const { name } = req.body;
      const phone = req.decoded?.phone;

      if (!name?.trim()) {
        return res
          .status(400)
          .json({ success: false, message: "اسم المحادثة مطلوب" });
      }

      const realUser = await this._userModel.findOne({ phone });
      if (!realUser) throw new Error("User not found");

      const aiUserId = await this.getOrCreateAIUser();

      const chat = await this._chatModel.findOne({
        _id: chatId,
        participants: { $all: [realUser._id, aiUserId] },
      });
      if (!chat) {
        return res
          .status(404)
          .json({ success: false, message: "Chat not found or unauthorized" });
      }

      chat.name = name.trim();
      await chat.save();

      return res.json({
        success: true,
        message: "تم تغيير اسم المحادثة بنجاح",
        chat,
      });
    } catch (error) {
      next(error);
    }
  };
  // ================= DELETE SINGLE CHAT =================
  deleteChat = async (req: Request, res: Response, next: NextFunction) => {
    try {
      const { chatId } = req.params;
      const phone = req.decoded?.phone;

      const realUser = await this._userModel.findOne({ phone });
      if (!realUser) throw new Error("User not found");

      const aiUserId = await this.getOrCreateAIUser();

      const chat = await this._chatModel.findOne({
        _id: chatId,
        participants: { $all: [realUser._id, aiUserId] },
      });
      if (!chat) {
        return res
          .status(404)
          .json({ success: false, message: "Chat not found or unauthorized" });
      }

      // حذف جميع الرسائل المرتبطة
      await this._messageModel.deleteMany({ chatID: chat._id });
      // حذف المحادثة نفسها
      await this._chatModel.deleteOne({ _id: chat._id });

      return res.json({ success: true, message: "تم حذف المحادثة بنجاح" });
    } catch (error) {
      next(error);
    }
  };
  // ================= DELETE ALL CHATS =================
  deleteAllChats = async (req: Request, res: Response, next: NextFunction) => {
    try {
      const phone = req.decoded?.phone;
      const realUser = await this._userModel.findOne({ phone });
      if (!realUser) throw new Error("User not found");

      const aiUserId = await this.getOrCreateAIUser();

      const chats = await this._chatModel.find({
        participants: { $all: [realUser._id, aiUserId] },
        chatType: ChatType.dm,
      });

      if (chats.length === 0) {
        return res.json({ success: true, message: "لا توجد محادثات للحذف" });
      }

      const chatIds = chats.map((chat) => chat._id);
      await this._messageModel.deleteMany({ chatID: { $in: chatIds } });
      await this._chatModel.deleteMany({ _id: { $in: chatIds } });

      return res.json({
        success: true,
        message: `تم حذف ${chatIds.length} محادثة بنجاح`,
      });
    } catch (error) {
      next(error);
    }
  };

  //================= CLIENT CHATBOT =================
  askNextQuestionClient = async (
  req: Request,
  res: Response,
  next: NextFunction,
) => {
  try {
    let { sessionId, answer } = req.body;
    const userPhone = req.decoded?.phone;

    if (!userPhone) {
      return res.status(401).json({
        success: false,
        message: "Unauthorized",
      });
    }

    // ===== USER =====
    let user = await this._userModel.findOne({ phone: userPhone });

    // لو مش موجود → create
    if (!user) {
      user = await this._userModel.create({
        phone: userPhone,
        role: Role.user,
        accountStatus: AccountStatus.pending_profile,
      });
    }

    // ❌ لو completed → امنعه
    if (user.accountStatus === AccountStatus.completed) {
      return res.status(403).json({
        success: false,
        message: "الحساب مكتمل بالفعل، لا يمكن الدخول إلى الشات بوت ❌",
      });
    }

    // ===== SESSION =====
    let session: any = null;

    if (sessionId && mongoose.Types.ObjectId.isValid(sessionId)) {
      session = await this._chatbotModel.findById(sessionId);
    }

    if (!session) {
      session = await this._chatbotModel.create({
        phone: userPhone,
        answers: {},
        step: 0,
      });
    }

    // ===== QUESTIONS =====
    const clientQuestions = [
      { key: "firstName", question: "ما اسمك الأول؟", type: "text" },
      { key: "lastName", question: "ما اسم العائلة؟", type: "text" },
      { key: "age", question: "ما عمرك؟", type: "text" },
      {
        key: "gender",
        question: "اختر النوع",
        type: "select",
        options: ["male", "female"],
      },
      {
        key: "city",
        question: "اختر مدينتك",
        type: "select",
        options: ["القاهرة", "الإسكندرية", "الجيزة", "أخرى"],
      },
      {
        key: "customCity",
        question: "اكتب اسم مدينتك",
        type: "text",
      },
      {
        key: "location",
        question: "حدد موقعك 📍",
        type: "map",
      },
    ];

    // ===== INIT =====
    if (!session.answers) session.answers = {};
    const updatedAnswers = { ...session.answers };

    // ===== SAVE ANSWER =====
    if (answer !== undefined) {
      const current = clientQuestions[session.step];

      if (current) {
        // 🔥 ZOD VALIDATION
        try {
          const schema = clientFieldsValidation[current.key];
          if (schema) {
            answer = schema.parse(answer);
          }
        } catch (err: any) {
          return res.status(400).json({
            success: false,
            message: err.errors?.[0]?.message || "Invalid input",
          });
        }

        updatedAnswers[current.key] = answer;

        const updateUser: any = {};

        // ===== MAP DATA TO USER =====
        switch (current.key) {
          case "firstName":
            updateUser.firstName = answer;
            break;

          case "lastName":
            updateUser.lastName = answer;
            break;

          case "age":
            updateUser.age = Number(answer);
            break;

          case "gender":
            updateUser.gender = answer;
            break;

          case "city":
            if (answer !== "أخرى") {
              updateUser.city = answer;
            }
            break;

          case "customCity":
            updateUser.city = answer;
            break;

          case "location":
            const loc = formatLocation(answer);
            if (loc) updateUser.location = loc;
            break;
        }

        // ===== SAVE USER =====
        if (Object.keys(updateUser).length > 0) {
          await this._userModel.findOneAndUpdate(
            { phone: userPhone },
            { $set: updateUser },
            { new: true, upsert: true },
          );
        }

        // ===== STEP CONTROL =====
        if (current.key === "city" && answer !== "أخرى") {
          session.step += 2;
        } else {
          session.step += 1;
        }

        session.answers = updatedAnswers;
        await session.save();
      }
    }

    // ===== NEXT QUESTION =====
    const nextQuestion = clientQuestions[session.step];

    if (!nextQuestion) {
      // ✅ COMPLETE ACCOUNT
      await this._userModel.findOneAndUpdate(
        { phone: userPhone },
        {
          $set: { accountStatus: AccountStatus.completed },
        },
        { new: true },
      );

      return res.json({
        success: true,
        done: true,
        message: "تم تسجيل البيانات بنجاح 🎉",
        sessionId: session._id,
      });
    }

    return res.json({
      success: true,
      done: false,
      question: nextQuestion.question,
      type: nextQuestion.type,
      options: nextQuestion.options || null,
      sessionId: session._id,
    });

  } catch (error) {
    next(error);
  }
};
  //================ Quick Service =================
  askClient = async (req: any, res: any, next: any) => {
    try {
      const message: string = req.body.message || "";
      const phone = req.decoded?.phone;
      const uploadedFiles = req.files as Express.Multer.File[]; // هنا بقى buffer مش path
      const uploadedFile = uploadedFiles?.[0] || null;

      if (!phone) return res.status(401).json({ message: "Unauthorized" });

      const user = await this._userModel.findOne({ phone });
      if (!user) return res.status(404).json({ message: "User not found" });

      let session = await this._chatbotModel.findOne({ phone });
      if (!session) {
        session = await this._chatbotModel.create({
          phone,
          step: 0,
          answers: {},
        });
      }

      let { step } = session;
      const answers = { ...(session.answers || {}) };

      const normalizeText = (text: string): string => {
        return text
          .replace(/[أإآ]/g, "ا")
          .replace(/ة/g, "ه")
          .replace(/ى/g, "ي")
          .replace(/[ًٌٍَُِّْ]/g, "")
          .replace(/(.)\1{3,}/g, "$1$1") // كهرابااءي → كهراباءي
          .toLowerCase()
          .trim();
      };

      // ===== FALLBACKS =====
      const knownFallbacks = [
        "أهلا بيك 😊 قولي مشكلتك يمكن اقدر اساعك",
        "تمام 👍 احكيلي أكتر عن المشكلة",
      ];

      const getReply = async (
        prompt: string,
        localOptions: string[],
      ): Promise<string> => {
        const aiReply = await this.generateAIReply(prompt);
        const isFallback = knownFallbacks.some((f) =>
          aiReply.trim().includes(f.trim()),
        );
        if (isFallback) {
          return localOptions[Math.floor(Math.random() * localOptions.length)]!;
        }
        return aiReply;
      };

      // ===== GENERAL CHAT CHECK =====
      const isGeneralChat = (msg: string): boolean => {
        const normalized = normalizeText(msg);
        const original = msg.trim().toLowerCase();

        const generalPhrases = [
          "صباح",
          "مساء",
          "سلام",
          "هلو",
          "هاي",
          "hi",
          "hello",
          "عامل ايه",
          "عامل اي",
          "عامله ايه",
          "كيف حالك",
          "كيفك",
          "ازيك",
          "ازيكي",
          "اخبارك",
          "ايه الاخبار",
          "شكرا",
          "شكرا",
          "يسلمو",
          "هلا",
          "اهلا",
          "مرحبا",
        ];

        // ✅ بيشيك على الأصلي والـ normalized مع بعض
        return generalPhrases.some(
          (p) => original.includes(p) || normalized.includes(normalizeText(p)),
        );
      };

      // ================= STEP 0: ترحيب =================
      if (step === 0) {
        const greetings = [
          "أهلاً وسهلاً! 👋 أنا هنا أساعدك تلاقي الحرفي المناسب. إيه المشكلة اللي عندك؟",
          "يا هلا بيك! 😊 قولي بتحتاج إيه وهنلاقيلك أحسن حد.",
          "مرحباً! 🙌 إيه اللي محتاج تصلحه أو تعمله؟",
          "أهلاً! 😄 حكيلي عن مشكلتك وأنا هساعدك.",
          "يسعدك! 👋 إيه اللي ممكن أساعدك فيه النهارده؟",
        ];

        const reply = greetings[Math.floor(Math.random() * greetings.length)]!;
        session.step = 1;
        await session.save();
        return res.json({ success: true, reply });
      }

      // ================= GENERAL CHAT في أي step =================
      if (step >= 1 && isGeneralChat(message)) {
        const lower = message.toLowerCase();

        const generalReplies: Record<string, string[]> = {
          howAreYou: [
            "تمام والحمد لله! 😄 إنت عامل إيه؟ في حاجة أقدر أساعدك فيها؟",
            "بخير يا صديقي! 😊 لو عندك أي حاجة محتاج تصلحها قولي.",
            "الحمد لله كويس! 🙏 إيه أخبارك؟ في حاجة تحتاجها؟",
          ],
          morning: [
            "صباح النور! ☀️ يوم سعيد. في حاجة أقدر أساعدك فيها؟",
            "صباح الفل! 🌸 إيه اللي ممكن أعمله ليك النهارده؟",
          ],
          evening: [
            "مساء النور! 🌙 في حاجة أقدر أساعدك فيها؟",
            "مساء الفل! ✨ إيه اللي تحتاجه؟",
          ],
          thanks: [
            "العفو! 😊 في حاجة تانية؟",
            "أي خدمة! 🙏 لو احتجت حاجة أنا هنا.",
          ],
          greeting: [
            "أهلاً بيك! 😊 لما تحتاج حاجة قولي وأنا هنا.",
            "هلا! 👋 أنا جاهز أساعدك في أي وقت.",
            "يسعدك! 😄 لو عندك أي مشكلة أنا موجود.",
          ],
        };

        let options = generalReplies.greeting;
        if (
          lower.includes("عامل") ||
          lower.includes("كيف") ||
          lower.includes("ازيك") ||
          lower.includes("اخبار")
        ) {
          options = generalReplies.howAreYou;
        } else if (lower.includes("صباح")) {
          options = generalReplies.morning;
        } else if (lower.includes("مساء")) {
          options = generalReplies.evening;
        } else if (lower.includes("شكر") || lower.includes("يسلمو")) {
          options = generalReplies.thanks;
        }

        const reply = options![Math.floor(Math.random() * options!.length)]!;
        return res.json({ success: true, reply });
      }

      // ================= STEP 1: فهم المشكلة =================
      if (step === 1) {
        // استخراج الوظيفة من المشكلة مباشرة
        const jobData = await this.getJobFromDB(message);
        if (jobData) {
          answers.jobName = jobData.jobName;
          answers.jobId = jobData.jobId;
        }

        answers.problem = message;

        // اسأل عن عنوان الطلب
        const titleOptions = [
          `فاهم إن عندك مشكلة 🔧 ممكن تديني عنوان مختصر للطلب؟ زي مثلاً "تصليح كهرباء" أو "سباكة حمام".`,
          `أوك هنساعدك! 😊 بس محتاج عنوان قصير للطلب، إيه اسم المشكلة بكلمة أو اتنين؟`,
          `تمام فاهم قصدك. 👍 دي إيه بالظبط؟ ممكن تكتبلي عنوان مختصر للمشكلة؟`,
          `حلو! 🙌 عشان أقدر أساعدك، قولي عنوان بسيط للطلب بتاعك.`,
        ];

        const reply = await getReply(
          `المستخدم عنده مشكلة: "${message}". ${jobData ? `الوظيفة: "${jobData.jobName}".` : ""} اطلب منه عنوان مختصر للطلب بالعامية المصرية. الرقم: ${Math.random()}`,
          titleOptions,
        );

        session.step = 2;
        session.answers = answers;
        await session.save();
        return res.json({ success: true, reply });
      }

      // ================= STEP 2: عنوان الطلب =================
      if (step === 2) {
        answers.title = message;

        // لو لسه مش لاقي jobId، نحاول من العنوان
        if (!answers.jobId) {
          const jobData = await this.getJobFromDB(message);
          if (jobData) {
            answers.jobName = jobData.jobName;
            answers.jobId = jobData.jobId;
          }
        }

        const descOptions = [
          `تمام "${answers.title}" 📝 دلوقتي وصفلي المشكلة بتفصيل أكتر عشان الحرفي يجي مستعد.`,
          `أوك! 👍 ممكن توضحلي أكتر إيه اللي بيحصل بالظبط في "${answers.title}"؟`,
          `حلوة! 🙌 محتاج وصف أكتر عن "${answers.title}" عشان نبعت الحرفي المناسب.`,
          `ممتاز! 😊 قولي تفاصيل أكتر عن المشكلة عشان الحرفي يفهم المطلوب.`,
        ];

        const reply = await getReply(
          `المستخدم كتب العنوان: "${message}". اطلب وصف تفصيلي بالعامية المصرية. الرقم: ${Math.random()}`,
          descOptions,
        );

        session.step = 3;
        session.answers = answers;
        await session.save();
        return res.json({ success: true, reply });
      }

      // ================= STEP 3: وصف الطلب =================
      if (step === 3) {
        answers.description = message;

        // لو لسه مش لاقي jobId، نحاول من الوصف
        if (!answers.jobId) {
          const jobData = await this.getJobFromDB(message);
          if (jobData) {
            answers.jobName = jobData.jobName;
            answers.jobId = jobData.jobId;
          }
        }

        const locationOptions = [
          "تمام كده! 👍 محتاج موقعك عشان نلاقيلك أقرب حرفي. ابعتلي الـ location من التطبيق. 📍",
          "ممتاز! 🙌 ابعتلي موقعك عشان نوصلك بأقرب متخصص. 📍",
          "حلو كده! 😊 محتاج موقعك الجغرافي عشان أكمل. ابعت الـ location. 🗺️",
          "أوك فاهم كل حاجة! 👌 ابعتلي موقعك وهنلاقيلك أحسن حرفي قريب منك. 📍",
        ];

        const reply = await getReply(
          `المستخدم وصف المشكلة. اطلب الموقع بلطف بالعامية. الرقم: ${Math.random()}`,
          locationOptions,
        );

        session.step = 4;
        session.answers = answers;
        await session.save();
        return res.json({ success: true, reply, needsLocation: true });
      }

      // ================= STEP 4: اللوكيشن =================
      if (step === 4) {
        let locationInput = message;

        if (typeof message === "string") {
          try {
            locationInput = JSON.parse(message);
          } catch {
            // مش JSON
          }
        }

        const loc = formatLocation(locationInput);

        if (!loc) {
          const retryOptions = [
            "محتاج موقعك الجغرافي صح 📍 ابعتلي lat و lng من التطبيق.",
            "اللوكيشن مش وصلني صح 🗺️ جرب تشارك الموقع من خريطة جوجل.",
            "مش قادر أحدد موقعك 😅 ممكن تبعت الـ location من التطبيق مباشرة؟",
          ];

          const reply =
            retryOptions[Math.floor(Math.random() * retryOptions.length)]!;
          return res.json({ success: true, reply, needsLocation: true });
        }

        answers.location = loc;
        answers.city = user.city || answers.city || null;

        // ✅ بعد اللوكيشن، اسأل عن الصورة أو الفيديو
        const mediaOptions = [
          "تمام! 📍 موقعك اتسجل. عندك صورة أو فيديو للمشكلة؟ تقدر ترفعها دلوقتي أو تعدي. 📸",
          'ممتاز! 🙌 لو عندك صورة أو فيديو بيوضح المشكلة ارفعها دلوقتي، هتساعد الحرفي يجي مستعد. أو قول "تعدي" لو مش عندك. 📸',
          'حلو! ✅ موقعك اتحدد. في صورة أو فيديو للمشكلة؟ لو ايوه ارفعها، لو لأ قول "لأ" ونكمل. 🎥',
          'أوك! 👌 خطوة أخيرة اختيارية، تقدر ترفع صورة أو فيديو للمشكلة عشان الحرفي يشوفها. لو مش عندك قول "تعدي". 📸',
        ];

        const reply =
          mediaOptions[Math.floor(Math.random() * mediaOptions.length)]!;

        session.step = 5;
        session.answers = answers;
        await session.save();
        return res.json({ success: true, reply, canUploadMedia: true });
      }

      // ================= STEP 5: الصورة أو الفيديو =================
      if (step === 5) {
        const lower = (message || "").toLowerCase();
        const skipWords = [
          "لا",
          "لأ",
          "لا شكرا",
          "تعدي",
          "skip",
          "no",
          "مش عندي",
          "مفيش",
        ];
        const isSkipped = skipWords.some((w) => lower.includes(w));

        if (uploadedFiles && uploadedFiles.length > 0) {
          // ✅ رفع كل الملفات على Cloudinary
          const mediaUrls = await Promise.all(
            uploadedFiles.map(async (file) => {
              const url = await uploadToCloudinary(file);
              return {
                mediaURL: url, // رابط cloudinary
                mediaType: file.mimetype.startsWith("video/") ? "video" : "img",
              };
            }),
          );

          answers.media = mediaUrls;
        } else if (isSkipped) {
          answers.media = [];
        } else {
          const waitOptions = [
            'ارفع الصورة أو الفيديو، أو قول "تعدي" لو مش عندك. 📸',
            'بعتلي الصورة أو الفيديو أو قول "لأ" عشان نكمل. 🎥',
            'لو عندك صورة ارفعها، أو اكتب "تعدي" ونكمل. 📸',
          ];
          const reply =
            waitOptions[Math.floor(Math.random() * waitOptions.length)]!;
          return res.json({ success: true, reply, canUploadMedia: true });
        }

        const mediaCount = answers.media?.length || 0;

        const confirmOptions = [
          `تمام! 🎉 ملخص طلبك:\n📌 العنوان: ${answers.title}\n📝 الوصف: ${answers.description}\n🔧 المهنة: ${answers.jobName || "غير محدد"}\n🏙️ المدينة: ${answers.city || "غير محدد"}${mediaCount > 0 ? `\n📸 تم رفع ${mediaCount} ملف` : ""}\nنبعت الطلب؟`,
          `ممتاز! ✅ خليني أعرضلك الطلب:\n🔧 ${answers.title}\n📋 ${answers.description}\n🏙️ ${answers.city || "غير محدد"}${mediaCount > 0 ? `\n📸 ${mediaCount} ملف مرفق` : ""}\nموافق نكمل؟`,
          `أوك كل حاجة جاهزة! 💪\nالطلب: ${answers.title}\nالتفاصيل: ${answers.description}\nالمدينة: ${answers.city || "غير محدد"}${mediaCount > 0 ? `\nميديا: ${mediaCount} ملف مرفق ✅` : ""}\nنبعت؟`,
        ];

        const reply = await getReply(
          `اعرض ملخص الطلب وأسأل عن التأكيد بالعامية. الرقم: ${Math.random()}`,
          confirmOptions,
        );

        session.step = 6;
        session.answers = answers;
        await session.save();
        return res.json({ success: true, reply, confirm: true });
      }

      // ================= STEP 6: التأكيد النهائي =================
      if (step === 6) {
        const lower = message.toLowerCase();

        const confirmWords = [
          "نعم",
          "تمام",
          "آه",
          "أيوه",
          "اوك",
          "ok",
          "yes",
          "موافق",
          "اعمل",
          "يلا",
          "ابعت",
          "أرسل",
        ];
        const cancelWords = [
          "لا",
          "مش",
          "عدل",
          "غير",
          "no",
          "cancel",
          "بدل",
          "تعديل",
        ];

        const isConfirmed = confirmWords.some((w) => lower.includes(w));
        const isCanceled = cancelWords.some((w) => lower.includes(w));

        if (isConfirmed) {
          const requestData = {
            clientID: user._id,
            jobID: answers.jobId || null,
            jobName: answers.jobName || null,
            title: answers.title || null,
            description: answers.description || null,
            location: answers.location || null,
            city: answers.city || user.city || null,
            media:
              answers.media && answers.media.length > 0 ? answers.media : null, // ✅ الميديا جوه الداتا
          };

          session.step = 0;
          session.answers = {};
          await session.save();

          return res.json({
            success: true,
            done: true,
            data: requestData, // now contains media inside
          });
        }
        if (isCanceled) {
          const editOptions = [
            "تمام! إيه اللي عايز تعدله؟ 🔧",
            "لا مشكلة 😊 قولي إيه اللي مش مظبوط.",
            "أوك، ممكن تعدل أي حاجة. قولي.",
          ];

          const reply =
            editOptions[Math.floor(Math.random() * editOptions.length)]!;

          session.step = 1;
          session.answers = answers;
          await session.save();
          return res.json({ success: true, reply });
        }

        const unclearOptions = [
          "مش فاهم قصدك كويس 😅 تقول نبعت الطلب ولا لأ؟",
          "قولي بوضوح: موافق على الإرسال ولا عايز تعدل؟ 🤔",
          "آه ولا لأ؟ 😄 لو موافق قول تمام ولو عايز تعدل قول لأ.",
        ];

        const reply =
          unclearOptions[Math.floor(Math.random() * unclearOptions.length)]!;
        return res.json({ success: true, reply, confirm: true });
      }
    } catch (error) {
      next(error);
    }
  };
}

export default new ChatbotService();
