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
const chatbot_model_1 = require("../../DB/models/chatbot.model");
const user_model_1 = __importStar(require("../../DB/models/user.model"));
const user_repository_1 = require("../../DB/repositories/user.repository");
const seeker_model_1 = __importStar(require("../../DB/models/seeker.model"));
const chatbot_repository_1 = require("../../DB/repositories/chatbot.repository");
const seeker_repository_1 = require("../../DB/repositories/seeker.repository");
const seekerJobs_repository_1 = require("../../DB/repositories/seekerJobs.repository");
const seekerJobs_model_1 = __importDefault(require("../../DB/models/seekerJobs.model"));
const jobs_model_1 = __importStar(require("../../DB/models/jobs.model"));
const Jobs_repository_1 = require("../../DB/repositories/Jobs.repository");
const employer_repository_1 = require("../../DB/repositories/employer.repository");
const employer_model_1 = __importDefault(require("../../DB/models/employer.model"));
const gemini_1 = require("../../service/gemini");
const mongoose_1 = __importDefault(require("mongoose"));
const request_repository_1 = require("../../DB/repositories/request.repository");
const request_model_1 = __importDefault(require("../../DB/models/request.model"));
const offers_repository_1 = require("../../DB/repositories/offers.repository");
const offers_model_1 = __importDefault(require("../../DB/models/offers.model"));
const chatbot_validation_1 = require("./chatbot.validation");
const multer_cloud_1 = require("../../middleware/multer.cloud");
const chat_repository_1 = require("../../DB/repositories/chat.repository");
const chat_model_1 = __importStar(require("../../DB/models/chat.model"));
const message_repository_1 = require("../../DB/repositories/message.repository");
const message_model_1 = __importDefault(require("../../DB/models/message.model"));
const formatLocation = (loc) => {
    if (!loc || typeof loc !== "object")
        return undefined;
    const lat = Number(loc.lat);
    const lng = Number(loc.lng);
    if (isNaN(lat) || isNaN(lng))
        return undefined;
    if (lat < -90 || lat > 90)
        return undefined;
    if (lng < -180 || lng > 180)
        return undefined;
    return {
        type: "Point",
        coordinates: [lng, lat],
    };
};
function calculateDistance(lat1, lon1, lat2, lon2) {
    const R = 6371;
    const dLat = ((lat2 - lat1) * Math.PI) / 180;
    const dLon = ((lon2 - lon1) * Math.PI) / 180;
    const a = Math.sin(dLat / 2) * Math.sin(dLat / 2) +
        Math.cos((lat1 * Math.PI) / 180) *
            Math.cos((lat2 * Math.PI) / 180) *
            Math.sin(dLon / 2) *
            Math.sin(dLon / 2);
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
    return R * c;
}
class ChatbotService {
    _chatbotModel = new chatbot_repository_1.chatbotRepository(chatbot_model_1.chatbotModel);
    _userModel = new user_repository_1.userRepository(user_model_1.default);
    _seekerModel = new seeker_repository_1.seekerRepository(seeker_model_1.default);
    _seekerJobsModel = new seekerJobs_repository_1.seekerJobsRepository(seekerJobs_model_1.default);
    _jobsModel = new Jobs_repository_1.JobsRepository(jobs_model_1.default);
    _chatModel = new chat_repository_1.chatRepository(chat_model_1.default);
    _messageModel = new message_repository_1.MessageRepository(message_model_1.default);
    _employerModel = new employer_repository_1.employerRepository(employer_model_1.default);
    refreshInterval = null;
    _requestModel = new request_repository_1.requestRepository(request_model_1.default);
    _offerModel = new offers_repository_1.offerRepository(offers_model_1.default);
    constructor() {
        this.initLocalEmbeddings();
        this.startPeriodicRefresh(5 * 60 * 1000);
    }
    async generateAIReply(prompt) {
        try {
            if (!(0, gemini_1.getGeminiModel)()) {
                return "تمام 👍 احكيلي أكتر عن المشكلة";
            }
            const result = await (0, gemini_1.getGeminiModel)().generateContent(prompt);
            return result.response.text();
        }
        catch {
            return "أهلا بيك 😊 قولي مشكلتك يمكن اقدر اساعك";
        }
    }
    async getJobFromDB(message) {
        let jobName = await (0, gemini_1.extractJobFromMessage)(message);
        if (!jobName)
            return null;
        jobName = (0, gemini_1.normalizeJobText)(jobName);
        let job = await this._jobsModel.findOne({
            jobName: { $regex: new RegExp(`^${jobName}$`, "i") },
        });
        if (!job) {
            job = await this._jobsModel.findOne({
                jobName: { $regex: jobName, $options: "i" },
            });
        }
        if (!job)
            return null;
        return {
            jobId: job._id,
            jobName: job.jobName,
        };
    }
    async initLocalEmbeddings() {
        try {
            const allJobNames = await this._jobsModel.find({}).distinct("jobName");
            if (allJobNames.length > 0) {
                await (0, gemini_1.refreshLocalJobs)(allJobNames);
                console.log(`✅ Loaded ${allJobNames.length} jobs for local embeddings`);
            }
            else {
                console.warn("⚠️ No jobs found in database, local embeddings not initialized");
            }
        }
        catch (err) {
            console.error("Failed to initialize local embeddings:", err);
        }
    }
    startPeriodicRefresh(intervalMs) {
        if (this.refreshInterval)
            clearInterval(this.refreshInterval);
        this.refreshInterval = setInterval(async () => {
            try {
                console.log("🔄 Periodic refresh of job embeddings started...");
                const allJobNames = await this._jobsModel.find({}).distinct("jobName");
                if (allJobNames.length > 0) {
                    await (0, gemini_1.refreshLocalJobs)(allJobNames);
                    console.log(`✅ Periodic refresh completed: ${allJobNames.length} jobs`);
                }
                else {
                    console.warn("⚠️ No jobs found during periodic refresh");
                }
            }
            catch (err) {
                console.error("Failed to refresh local embeddings:", err);
            }
        }, intervalMs);
    }
    stopPeriodicRefresh() {
        if (this.refreshInterval) {
            clearInterval(this.refreshInterval);
            this.refreshInterval = null;
        }
    }
    async getOrCreateAIUser() {
        const AI_PHONE = "system_ai_assistant";
        let aiUser = await this._userModel.findOne({ phone: AI_PHONE });
        if (!aiUser) {
            aiUser = await this._userModel.create({
                phone: AI_PHONE,
                firstName: "AI",
                lastName: "Assistant",
                userType: user_model_1.UserTypeEum.client,
                accountStatus: user_model_1.AccountStatus.completed,
                role: user_model_1.Role.user,
            });
        }
        return aiUser._id;
    }
    askNextQuestion = async (req, res, next) => {
        try {
            let { sessionId, answer } = req.body;
            const phone = req.decoded?.phone;
            if (!phone) {
                return res.status(401).json({ success: false, message: "Unauthorized" });
            }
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
            const user = await this._userModel.findOne({ phone });
            if (!user) {
                return res.status(404).json({ success: false, message: "User not found" });
            }
            const allJobs = await this._jobsModel.find({});
            const jobOptions = [...allJobs.map((j) => j.jobName)];
            const questions = [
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
                { key: "customCity", question: "اكتب اسم مدينتك", type: "text" },
                { key: "location", question: "حدد موقعك 📍", type: "map" },
                { key: "bio", question: "اكتب نبذة عنك", type: "text" },
                {
                    key: "job",
                    question: "اختر وظيفتك",
                    type: "select",
                    options: jobOptions,
                },
                { key: "customJob", question: "اكتب اسم الوظيفة", type: "text" },
                {
                    key: "customJobType",
                    question: "اختر نوع الوظيفة",
                    type: "select",
                    options: [jobs_model_1.JobType.technical, jobs_model_1.JobType.normal],
                },
            ];
            if (!session.answers)
                session.answers = {};
            const updateAnswers = { ...session.answers };
            if (answer !== undefined) {
                const current = questions[session.step];
                if (current) {
                    try {
                        const fieldSchema = chatbot_validation_1.chatbotFieldsValidation[current.key];
                        if (fieldSchema) {
                            answer = fieldSchema.parse(answer);
                        }
                    }
                    catch (err) {
                        return res.status(400).json({
                            success: false,
                            message: err.errors?.[0]?.message || "Invalid input",
                        });
                    }
                    const updateUser = {};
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
                            if (answer !== "أخرى")
                                updateUser.city = answer;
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
                    if (Object.keys(updateUser).length > 0) {
                        await this._userModel.findOneAndUpdate({ phone }, { $set: updateUser }, { new: true });
                    }
                    if (current.key === "job" && answer !== "أخرى") {
                        const jobDoc = await this._jobsModel.findOne({ jobName: answer });
                        if (jobDoc) {
                            updateAnswers.type = jobDoc.type;
                            await this._seekerJobsModel.findOneAndUpdate({ userId: user._id, jobId: jobDoc._id }, { userId: user._id, jobId: jobDoc._id }, { upsert: true, new: true });
                        }
                    }
                    if (current.key === "customJobType") {
                        const jobName = updateAnswers.customJob;
                        const jobType = answer;
                        let jobDoc = await this._jobsModel.findOne({ jobName });
                        if (!jobDoc) {
                            jobDoc = await this._jobsModel.create({ jobName, type: jobType });
                        }
                        updateAnswers.type = jobDoc.type;
                        await this._seekerJobsModel.findOneAndUpdate({ userId: user._id, jobId: jobDoc._id }, { userId: user._id, jobId: jobDoc._id }, { upsert: true, new: true });
                    }
                    if (current.key === "city" && answer !== "أخرى") {
                        session.step += 2;
                    }
                    else if (current.key === "job" && answer !== "أخرى") {
                        session.step += 3;
                    }
                    else {
                        session.step += 1;
                    }
                    session.answers = updateAnswers;
                    await session.save();
                }
            }
            const nextQuestion = questions[session.step];
            if (!nextQuestion) {
                const seekerType = session.answers.type === jobs_model_1.JobType.technical
                    ? seeker_model_1.SeekerType.technical
                    : seeker_model_1.SeekerType.normal;
                await this._userModel.findOneAndUpdate({ phone }, { $set: { accountStatus: user_model_1.AccountStatus.completed } }, { new: true });
                await this._seekerModel.findOneAndUpdate({ userId: user._id }, {
                    $set: {
                        isWorker: seekerType === seeker_model_1.SeekerType.technical,
                        type: seekerType,
                        bio: session.answers.bio || "",
                        is_available: true,
                    },
                    $setOnInsert: {
                        userId: user._id,
                        experience: 0,
                        is_verified: false,
                    },
                }, { upsert: true, new: true });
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
                type: nextQuestion.type,
                options: nextQuestion.options || null,
                sessionId: session._id,
            });
        }
        catch (error) {
            next(error);
        }
    };
    askNextQuestionEmployer = async (req, res, next) => {
        try {
            const { sessionId } = req.body;
            let answer = req.body.answer;
            const userPhone = req.decoded?.phone;
            if (!userPhone) {
                return res.status(401).json({ success: false, message: "Unauthorized" });
            }
            let session = sessionId ? await this._chatbotModel.findById(sessionId) : null;
            if (!session) {
                session = await this._chatbotModel.create({ phone: userPhone, answers: {}, step: 0 });
            }
            const user = await this._userModel.findOne({ phone: userPhone });
            if (!user) {
                return res.status(404).json({ success: false, message: "User not found" });
            }
            const employerQuestions = [
                { key: "firstName", question: "ما اسمك الأول؟", type: "text" },
                { key: "lastName", question: "ما اسم العائلة؟", type: "text" },
                { key: "age", question: "ما عمرك؟", type: "text" },
                { key: "gender", question: "اختر النوع", type: "select", options: ["male", "female"] },
                { key: "city", question: "اختر مدينتك", type: "select", options: ["القاهرة", "الإسكندرية", "الجيزة", "أخرى"] },
                { key: "customCity", question: "اكتب اسم مدينتك", type: "text" },
                { key: "location", question: "حدد موقعك 📍", type: "map" },
                { key: "companyName", question: "اسم الشركة", type: "text" },
                { key: "bio", question: "نبذة عن الشركة", type: "text" },
            ];
            if (!session.answers)
                session.answers = {};
            const updateAnswers = { ...session.answers };
            if (answer !== undefined) {
                const current = employerQuestions[session.step];
                if (current) {
                    try {
                        const schema = chatbot_validation_1.employerFieldsValidation[current.key];
                        if (schema)
                            answer = schema.parse(answer);
                    }
                    catch (err) {
                        return res.status(400).json({
                            success: false,
                            message: err.errors?.[0]?.message || "Invalid input",
                        });
                    }
                    updateAnswers[current.key] = answer;
                    const updateUser = {};
                    const updateEmployer = {};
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
                            if (answer !== "أخرى")
                                updateUser.city = answer;
                            break;
                        case "customCity":
                            updateUser.city = answer;
                            break;
                        case "location":
                            const loc = formatLocation(answer);
                            if (loc)
                                updateUser.location = loc;
                            break;
                        case "companyName":
                            updateEmployer.companyName = answer;
                            break;
                        case "bio":
                            updateEmployer.bio = answer;
                            break;
                    }
                    if (Object.keys(updateUser).length > 0) {
                        const updated = await this._userModel.findOneAndUpdate({ phone: userPhone }, { $set: updateUser }, { new: true });
                        if (!updated) {
                            return res.status(500).json({
                                success: false,
                                message: `Failed to update user at step: ${current.key}`,
                            });
                        }
                    }
                    if (Object.keys(updateEmployer).length > 0) {
                        await this._employerModel.findOneAndUpdate({ userID: user._id }, { $set: updateEmployer }, { upsert: true, new: true });
                    }
                    if (current.key === "city" && answer !== "أخرى") {
                        session.step += 2;
                    }
                    else {
                        session.step += 1;
                    }
                    session.answers = updateAnswers;
                    session.markModified("answers");
                    await session.save();
                }
            }
            const nextQuestion = employerQuestions[session.step];
            if (!nextQuestion) {
                await this._userModel.findOneAndUpdate({ phone: userPhone }, { $set: { accountStatus: user_model_1.AccountStatus.completed } }, { new: true });
                await this._employerModel.findOneAndUpdate({ userID: user._id }, { $setOnInsert: { userID: user._id } }, { upsert: true, new: true });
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
        }
        catch (error) {
            next(error);
        }
    };
    askAssistant = async (req, res, next) => {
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
                    reply: "الرجاء كتابة المهنة التي تبحث عنها (مثل كهربائي، نجار، سباك).",
                    suggestions: ["نجار", "كهربائي", "سباك", "كاشير"],
                });
            }
            const realUser = await this._userModel.findOne({ phone });
            if (!realUser)
                throw new Error("User not found");
            const aiUserId = await this.getOrCreateAIUser();
            let aiChatId;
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
            }
            else {
                const newChat = await this._chatModel.create({
                    participants: [realUser._id, aiUserId],
                    chatType: chat_model_1.ChatType.dm,
                });
                aiChatId = newChat._id;
            }
            await this._messageModel.create({
                chatID: aiChatId,
                senderID: realUser._id,
                message,
            });
            const intent = await (0, gemini_1.classifyIntent)(message);
            console.log("Intent:", intent);
            if (intent === "general_chat") {
                const reply = await (0, gemini_1.generalReply)(message);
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
            let extractedJob = await (0, gemini_1.extractJobFromMessage)(message);
            if (extractedJob)
                extractedJob = (0, gemini_1.normalizeJobText)(extractedJob);
            console.log("Extracted job:", extractedJob);
            const isSortingCommand = (0, gemini_1.isSortingOnly)(message);
            let job = null;
            let session = await this._chatbotModel.findOne({ phone });
            if (!session)
                session = await this._chatbotModel.create({
                    phone,
                    answers: {},
                    step: 0,
                });
            if (extractedJob) {
                job = extractedJob;
            }
            else if (isSortingCommand && session.lastJob) {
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
            let matchedJob = await this._jobsModel.findOne({
                jobName: { $regex: new RegExp(`^${job}$`, "i") },
            });
            if (!matchedJob) {
                const partialMatches = await this._jobsModel.find({
                    jobName: { $regex: new RegExp(job, "i") },
                });
                if (partialMatches.length === 0) {
                    await this._chatbotModel.findOneAndUpdate({ phone }, { $set: { lastJob: null } });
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
                matchedJob = partialMatches[0];
                job = matchedJob.jobName;
                console.log(`Partial match accepted: ${job}`);
            }
            await this._chatbotModel.findOneAndUpdate({ phone }, { $set: { lastJob: job } });
            const seekerJobs = await this._seekerJobsModel.find({
                jobId: matchedJob._id,
            });
            const userIds = [
                ...new Set(seekerJobs.map((sj) => sj.userId.toString())),
            ].map((id) => new mongoose_1.default.Types.ObjectId(id));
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
            const currentUser = await this._userModel.findOne({ phone });
            let currentCoords = null;
            if (currentUser?.location?.coordinates) {
                const [lng, lat] = currentUser.location.coordinates;
                currentCoords = { lat, lng };
            }
            const resultsWithDistance = seekersWithUsers.map((item) => {
                let distance = null;
                if (currentCoords && item.user.location?.coordinates) {
                    const [lng2, lat2] = item.user.location.coordinates;
                    distance = calculateDistance(currentCoords.lat, currentCoords.lng, lat2, lng2);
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
            let sortBy = "nearest";
            if (lowerMsg.includes("أعلى تقييم") ||
                lowerMsg.includes("أفضل") ||
                lowerMsg.includes("أحسن")) {
                sortBy = "best_rating";
                resultsWithDistance.sort((a, b) => (b.experience || 0) - (a.experience || 0));
            }
            else {
                sortBy = "nearest";
                resultsWithDistance.sort((a, b) => (a.distance ?? Infinity) - (b.distance ?? Infinity));
            }
            const resultsList = resultsWithDistance.map((item) => ({
                ...item,
                distance: item.distance !== null
                    ? `${Math.round(item.distance)} كم`
                    : "غير محدد",
            }));
            let reply = await (0, gemini_1.generateDynamicReply)(resultsList.length, job, null, sortBy);
            if (sortBy === "nearest" && currentCoords && resultsList.length) {
                const nearest = resultsList[0];
                const farthest = resultsList[resultsList.length - 1];
                if (nearest?.distance !== "غير محدد") {
                    reply += ` 🔹 أقربهم: ${nearest?.name} (${nearest?.distance})`;
                    if (farthest?.distance !== "غير محدد" &&
                        nearest?.name !== farthest?.name) {
                        reply += ` 🔹 أبعدهم: ${farthest?.name} (${farthest?.distance})`;
                    }
                }
            }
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
        }
        catch (error) {
            console.error("AI Assistant Error:", error);
            next(error);
        }
    };
    getAllAIChats = async (req, res, next) => {
        try {
            const phone = req.decoded?.phone;
            const realUser = await this._userModel.findOne({ phone });
            if (!realUser)
                throw new Error("User not found");
            const aiUserId = await this.getOrCreateAIUser();
            const chats = await this._chatModel
                .find({
                participants: { $all: [realUser._id, aiUserId] },
                chatType: chat_model_1.ChatType.dm,
            })
                .sort({ updatedAt: -1 })
                .lean();
            const enrichedChats = await Promise.all(chats.map(async (chat) => {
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
                    createdAt: chat.createdAt,
                    updatedAt: chat.updatedAt,
                    lastMessage: lastMessage?.message || null,
                    messageCount,
                };
            }));
            return res.json({ success: true, chats: enrichedChats });
        }
        catch (error) {
            next(error);
        }
    };
    getChatMessages = async (req, res, next) => {
        try {
            const { chatId } = req.params;
            const phone = req.decoded?.phone;
            const realUser = await this._userModel.findOne({ phone });
            if (!realUser)
                throw new Error("User not found");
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
            const messages = await this._messageModel
                .find({ chatID: chatId })
                .populate("senderID", "firstName lastName")
                .sort({ createdAt: 1 })
                .exec();
            return res.json({ success: true, messages });
        }
        catch (error) {
            next(error);
        }
    };
    renameChat = async (req, res, next) => {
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
            if (!realUser)
                throw new Error("User not found");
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
        }
        catch (error) {
            next(error);
        }
    };
    deleteChat = async (req, res, next) => {
        try {
            const { chatId } = req.params;
            const phone = req.decoded?.phone;
            const realUser = await this._userModel.findOne({ phone });
            if (!realUser)
                throw new Error("User not found");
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
            await this._messageModel.deleteMany({ chatID: chat._id });
            await this._chatModel.deleteOne({ _id: chat._id });
            return res.json({ success: true, message: "تم حذف المحادثة بنجاح" });
        }
        catch (error) {
            next(error);
        }
    };
    deleteAllChats = async (req, res, next) => {
        try {
            const phone = req.decoded?.phone;
            const realUser = await this._userModel.findOne({ phone });
            if (!realUser)
                throw new Error("User not found");
            const aiUserId = await this.getOrCreateAIUser();
            const chats = await this._chatModel.find({
                participants: { $all: [realUser._id, aiUserId] },
                chatType: chat_model_1.ChatType.dm,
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
        }
        catch (error) {
            next(error);
        }
    };
    askNextQuestionClient = async (req, res, next) => {
        try {
            let { sessionId, answer } = req.body;
            const userPhone = req.decoded?.phone;
            if (!userPhone) {
                return res.status(401).json({
                    success: false,
                    message: "Unauthorized",
                });
            }
            let user = await this._userModel.findOne({ phone: userPhone });
            if (!user) {
                user = await this._userModel.create({
                    phone: userPhone,
                    role: user_model_1.Role.user,
                    accountStatus: user_model_1.AccountStatus.pending_profile,
                });
            }
            if (user.accountStatus === user_model_1.AccountStatus.completed) {
                return res.status(403).json({
                    success: false,
                    message: "الحساب مكتمل بالفعل، لا يمكن الدخول إلى الشات بوت ❌",
                });
            }
            let session = null;
            if (sessionId && mongoose_1.default.Types.ObjectId.isValid(sessionId)) {
                session = await this._chatbotModel.findById(sessionId);
            }
            if (!session) {
                session = await this._chatbotModel.create({
                    phone: userPhone,
                    answers: {},
                    step: 0,
                });
            }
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
            if (!session.answers)
                session.answers = {};
            const updatedAnswers = { ...session.answers };
            if (answer !== undefined) {
                const current = clientQuestions[session.step];
                if (current) {
                    try {
                        const schema = chatbot_validation_1.clientFieldsValidation[current.key];
                        if (schema) {
                            answer = schema.parse(answer);
                        }
                    }
                    catch (err) {
                        return res.status(400).json({
                            success: false,
                            message: err.errors?.[0]?.message || "Invalid input",
                        });
                    }
                    updatedAnswers[current.key] = answer;
                    const updateUser = {};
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
                            if (loc)
                                updateUser.location = loc;
                            break;
                    }
                    if (Object.keys(updateUser).length > 0) {
                        await this._userModel.findOneAndUpdate({ phone: userPhone }, { $set: updateUser }, { new: true, upsert: true });
                    }
                    if (current.key === "city" && answer !== "أخرى") {
                        session.step += 2;
                    }
                    else {
                        session.step += 1;
                    }
                    session.answers = updatedAnswers;
                    await session.save();
                }
            }
            const nextQuestion = clientQuestions[session.step];
            if (!nextQuestion) {
                await this._userModel.findOneAndUpdate({ phone: userPhone }, {
                    $set: { accountStatus: user_model_1.AccountStatus.completed },
                }, { new: true });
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
        }
        catch (error) {
            next(error);
        }
    };
    askClient = async (req, res, next) => {
        try {
            const message = req.body.message || "";
            const phone = req.decoded?.phone;
            const uploadedFiles = req.files;
            const uploadedFile = uploadedFiles?.[0] || null;
            if (!phone)
                return res.status(401).json({ message: "Unauthorized" });
            const user = await this._userModel.findOne({ phone });
            if (!user)
                return res.status(404).json({ message: "User not found" });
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
            const normalizeText = (text) => {
                return text
                    .replace(/[أإآ]/g, "ا")
                    .replace(/ة/g, "ه")
                    .replace(/ى/g, "ي")
                    .replace(/[ًٌٍَُِّْ]/g, "")
                    .replace(/(.)\1{3,}/g, "$1$1")
                    .toLowerCase()
                    .trim();
            };
            const knownFallbacks = [
                "أهلا بيك 😊 قولي مشكلتك يمكن اقدر اساعك",
                "تمام 👍 احكيلي أكتر عن المشكلة",
            ];
            const getReply = async (prompt, localOptions) => {
                const aiReply = await this.generateAIReply(prompt);
                const isFallback = knownFallbacks.some((f) => aiReply.trim().includes(f.trim()));
                if (isFallback) {
                    return localOptions[Math.floor(Math.random() * localOptions.length)];
                }
                return aiReply;
            };
            const isGeneralChat = (msg) => {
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
                return generalPhrases.some((p) => original.includes(p) || normalized.includes(normalizeText(p)));
            };
            if (step === 0) {
                const greetings = [
                    "أهلاً وسهلاً! 👋 أنا هنا أساعدك تلاقي الحرفي المناسب. إيه المشكلة اللي عندك؟",
                    "يا هلا بيك! 😊 قولي بتحتاج إيه وهنلاقيلك أحسن حد.",
                    "مرحباً! 🙌 إيه اللي محتاج تصلحه أو تعمله؟",
                    "أهلاً! 😄 حكيلي عن مشكلتك وأنا هساعدك.",
                    "يسعدك! 👋 إيه اللي ممكن أساعدك فيه النهارده؟",
                ];
                const reply = greetings[Math.floor(Math.random() * greetings.length)];
                session.step = 1;
                await session.save();
                return res.json({ success: true, reply });
            }
            if (step >= 1 && isGeneralChat(message)) {
                const lower = message.toLowerCase();
                const generalReplies = {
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
                if (lower.includes("عامل") ||
                    lower.includes("كيف") ||
                    lower.includes("ازيك") ||
                    lower.includes("اخبار")) {
                    options = generalReplies.howAreYou;
                }
                else if (lower.includes("صباح")) {
                    options = generalReplies.morning;
                }
                else if (lower.includes("مساء")) {
                    options = generalReplies.evening;
                }
                else if (lower.includes("شكر") || lower.includes("يسلمو")) {
                    options = generalReplies.thanks;
                }
                const reply = options[Math.floor(Math.random() * options.length)];
                return res.json({ success: true, reply });
            }
            if (step === 1) {
                const jobData = await this.getJobFromDB(message);
                if (jobData) {
                    answers.jobName = jobData.jobName;
                    answers.jobId = jobData.jobId;
                }
                answers.problem = message;
                const titleOptions = [
                    `فاهم إن عندك مشكلة 🔧 ممكن تديني عنوان مختصر للطلب؟ زي مثلاً "تصليح كهرباء" أو "سباكة حمام".`,
                    `أوك هنساعدك! 😊 بس محتاج عنوان قصير للطلب، إيه اسم المشكلة بكلمة أو اتنين؟`,
                    `تمام فاهم قصدك. 👍 دي إيه بالظبط؟ ممكن تكتبلي عنوان مختصر للمشكلة؟`,
                    `حلو! 🙌 عشان أقدر أساعدك، قولي عنوان بسيط للطلب بتاعك.`,
                ];
                const reply = await getReply(`المستخدم عنده مشكلة: "${message}". ${jobData ? `الوظيفة: "${jobData.jobName}".` : ""} اطلب منه عنوان مختصر للطلب بالعامية المصرية. الرقم: ${Math.random()}`, titleOptions);
                session.step = 2;
                session.answers = answers;
                await session.save();
                return res.json({ success: true, reply });
            }
            if (step === 2) {
                answers.title = message;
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
                const reply = await getReply(`المستخدم كتب العنوان: "${message}". اطلب وصف تفصيلي بالعامية المصرية. الرقم: ${Math.random()}`, descOptions);
                session.step = 3;
                session.answers = answers;
                await session.save();
                return res.json({ success: true, reply });
            }
            if (step === 3) {
                answers.description = message;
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
                const reply = await getReply(`المستخدم وصف المشكلة. اطلب الموقع بلطف بالعامية. الرقم: ${Math.random()}`, locationOptions);
                session.step = 4;
                session.answers = answers;
                await session.save();
                return res.json({ success: true, reply, needsLocation: true });
            }
            if (step === 4) {
                let locationInput = message;
                if (typeof message === "string") {
                    try {
                        locationInput = JSON.parse(message);
                    }
                    catch {
                    }
                }
                const loc = formatLocation(locationInput);
                if (!loc) {
                    const retryOptions = [
                        "محتاج موقعك الجغرافي صح 📍 ابعتلي lat و lng من التطبيق.",
                        "اللوكيشن مش وصلني صح 🗺️ جرب تشارك الموقع من خريطة جوجل.",
                        "مش قادر أحدد موقعك 😅 ممكن تبعت الـ location من التطبيق مباشرة؟",
                    ];
                    const reply = retryOptions[Math.floor(Math.random() * retryOptions.length)];
                    return res.json({ success: true, reply, needsLocation: true });
                }
                answers.location = loc;
                answers.city = user.city || answers.city || null;
                const mediaOptions = [
                    "تمام! 📍 موقعك اتسجل. عندك صورة أو فيديو للمشكلة؟ تقدر ترفعها دلوقتي أو تعدي. 📸",
                    'ممتاز! 🙌 لو عندك صورة أو فيديو بيوضح المشكلة ارفعها دلوقتي، هتساعد الحرفي يجي مستعد. أو قول "تعدي" لو مش عندك. 📸',
                    'حلو! ✅ موقعك اتحدد. في صورة أو فيديو للمشكلة؟ لو ايوه ارفعها، لو لأ قول "لأ" ونكمل. 🎥',
                    'أوك! 👌 خطوة أخيرة اختيارية، تقدر ترفع صورة أو فيديو للمشكلة عشان الحرفي يشوفها. لو مش عندك قول "تعدي". 📸',
                ];
                const reply = mediaOptions[Math.floor(Math.random() * mediaOptions.length)];
                session.step = 5;
                session.answers = answers;
                await session.save();
                return res.json({ success: true, reply, canUploadMedia: true });
            }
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
                    const mediaUrls = await Promise.all(uploadedFiles.map(async (file) => {
                        const url = await (0, multer_cloud_1.uploadToCloudinary)(file);
                        return {
                            mediaURL: url,
                            mediaType: file.mimetype.startsWith("video/") ? "video" : "img",
                        };
                    }));
                    answers.media = mediaUrls;
                }
                else if (isSkipped) {
                    answers.media = [];
                }
                else {
                    const waitOptions = [
                        'ارفع الصورة أو الفيديو، أو قول "تعدي" لو مش عندك. 📸',
                        'بعتلي الصورة أو الفيديو أو قول "لأ" عشان نكمل. 🎥',
                        'لو عندك صورة ارفعها، أو اكتب "تعدي" ونكمل. 📸',
                    ];
                    const reply = waitOptions[Math.floor(Math.random() * waitOptions.length)];
                    return res.json({ success: true, reply, canUploadMedia: true });
                }
                const mediaCount = answers.media?.length || 0;
                const confirmOptions = [
                    `تمام! 🎉 ملخص طلبك:\n📌 العنوان: ${answers.title}\n📝 الوصف: ${answers.description}\n🔧 المهنة: ${answers.jobName || "غير محدد"}\n🏙️ المدينة: ${answers.city || "غير محدد"}${mediaCount > 0 ? `\n📸 تم رفع ${mediaCount} ملف` : ""}\nنبعت الطلب؟`,
                    `ممتاز! ✅ خليني أعرضلك الطلب:\n🔧 ${answers.title}\n📋 ${answers.description}\n🏙️ ${answers.city || "غير محدد"}${mediaCount > 0 ? `\n📸 ${mediaCount} ملف مرفق` : ""}\nموافق نكمل؟`,
                    `أوك كل حاجة جاهزة! 💪\nالطلب: ${answers.title}\nالتفاصيل: ${answers.description}\nالمدينة: ${answers.city || "غير محدد"}${mediaCount > 0 ? `\nميديا: ${mediaCount} ملف مرفق ✅` : ""}\nنبعت؟`,
                ];
                const reply = await getReply(`اعرض ملخص الطلب وأسأل عن التأكيد بالعامية. الرقم: ${Math.random()}`, confirmOptions);
                session.step = 6;
                session.answers = answers;
                await session.save();
                return res.json({ success: true, reply, confirm: true });
            }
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
                        media: answers.media && answers.media.length > 0 ? answers.media : null,
                    };
                    session.step = 0;
                    session.answers = {};
                    await session.save();
                    return res.json({
                        success: true,
                        done: true,
                        data: requestData,
                    });
                }
                if (isCanceled) {
                    const editOptions = [
                        "تمام! إيه اللي عايز تعدله؟ 🔧",
                        "لا مشكلة 😊 قولي إيه اللي مش مظبوط.",
                        "أوك، ممكن تعدل أي حاجة. قولي.",
                    ];
                    const reply = editOptions[Math.floor(Math.random() * editOptions.length)];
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
                const reply = unclearOptions[Math.floor(Math.random() * unclearOptions.length)];
                return res.json({ success: true, reply, confirm: true });
            }
        }
        catch (error) {
            next(error);
        }
    };
}
exports.default = new ChatbotService();
