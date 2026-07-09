"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.getGeminiModel = void 0;
exports.initializeLocalJobs = initializeLocalJobs;
exports.refreshLocalJobs = refreshLocalJobs;
exports.normalizeJobText = normalizeJobText;
exports.extractJobFromMessage = extractJobFromMessage;
exports.classifyIntent = classifyIntent;
exports.generalReply = generalReply;
exports.isSortingOnly = isSortingOnly;
exports.generateDynamicReply = generateDynamicReply;
exports.extractProblemDescription = extractProblemDescription;
exports.extractJobAndTitle = extractJobAndTitle;
exports.extractLocationFromText = extractLocationFromText;
exports.generateAIFlowReply = generateAIFlowReply;
exports.buildServiceRequest = buildServiceRequest;
exports.extractServiceDataFromConversation = extractServiceDataFromConversation;
exports.geocodeLocation = geocodeLocation;
const generative_ai_1 = require("@google/generative-ai");
const transformers_1 = require("@xenova/transformers");
let genAI = null;
let geminiModel = null;
if (process.env.GEMINI_API_KEY) {
    try {
        genAI = new generative_ai_1.GoogleGenerativeAI(process.env.GEMINI_API_KEY);
        geminiModel = genAI.getGenerativeModel({ model: "gemini-pro" });
        console.log("✅ Gemini API initialized with gemini-pro");
    }
    catch (err) {
        console.warn("⚠️ Gemini initialization failed");
    }
}
let embedder = null;
let jobEmbeddings = [];
async function initLocalEmbedder() {
    if (!embedder) {
        embedder = await (0, transformers_1.pipeline)("feature-extraction", "Xenova/all-MiniLM-L6-v2");
        console.log("✅ Local embedder loaded");
    }
}
function cosineSimilarity(a, b) {
    let dot = 0, magA = 0, magB = 0;
    for (let i = 0; i < a.length; i++) {
        dot += a[i] * b[i];
        magA += a[i] ** 2;
        magB += b[i] ** 2;
    }
    return dot / (Math.sqrt(magA) * Math.sqrt(magB));
}
async function initializeLocalJobs(jobNames) {
    if (!jobNames.length)
        return;
    await initLocalEmbedder();
    jobEmbeddings = [];
    for (const job of jobNames) {
        const output = await embedder(job, { pooling: "mean", normalize: true });
        jobEmbeddings.push({ job, vector: output.data });
    }
    console.log(`✅ Local embeddings initialized for ${jobNames.length} jobs`);
}
async function refreshLocalJobs(jobNames) {
    if (!jobNames.length)
        return;
    await initLocalEmbedder();
    jobEmbeddings = [];
    for (const job of jobNames) {
        const output = await embedder(job, { pooling: "mean", normalize: true });
        jobEmbeddings.push({ job, vector: output.data });
    }
    console.log(`🔄 Local embeddings refreshed for ${jobNames.length} jobs`);
}
function normalizeJobText(text) {
    let normalized = text.replace(/^(ال)/, "");
    normalized = normalized.replace(/(.)\1{2,}/g, (match, char) => {
        if (char === "ا")
            return "ا";
        return char + char;
    });
    normalized = normalized.replace(/[ًٌٍَُِّْ]/g, "");
    normalized = normalized.replace(/[أإآ]/g, "ا");
    normalized = normalized.replace(/ة/g, "ه");
    normalized = normalized.replace(/ى/g, "ي");
    return normalized;
}
function levenshteinDistance(a, b) {
    const matrix = Array.from({ length: b.length + 1 }, () => Array(a.length + 1).fill(0));
    for (let i = 0; i <= a.length; i++) {
        matrix[0][i] = i;
    }
    for (let j = 0; j <= b.length; j++) {
        matrix[j][0] = j;
    }
    for (let j = 1; j <= b.length; j++) {
        for (let i = 1; i <= a.length; i++) {
            const cost = a[i - 1] === b[j - 1] ? 0 : 1;
            const deleteOp = matrix[j][i - 1] + 1;
            const insertOp = matrix[j - 1][i] + 1;
            const replaceOp = matrix[j - 1][i - 1] + cost;
            matrix[j][i] = Math.min(deleteOp, insertOp, replaceOp);
        }
    }
    return matrix[b.length][a.length];
}
function findClosestJob(input, jobList) {
    let bestMatch = null;
    let minDistance = Infinity;
    for (const job of jobList) {
        const distance = levenshteinDistance(input, job);
        if (distance < minDistance && distance <= 2) {
            minDistance = distance;
            bestMatch = job;
        }
    }
    return bestMatch;
}
function extractJobPattern(message) {
    const lower = message.toLowerCase();
    const patterns = [
        /عايز\s+([^\s]+)/,
        /عايزة\s+([^\s]+)/,
        /محتاج\s+([^\s]+)/,
        /محتاجة\s+([^\s]+)/,
        /دور\s+على\s+([^\s]+)/,
        /عندي\s+مشكلة\s+في\s+([^\s]+)/,
        /أفضل\s+([^\s]+)/,
        /أحسن\s+([^\s]+)/,
        /بدي\s+([^\s]+)/,
        /ابغى\s+([^\s]+)/,
        /يصلح\s+([^\s]+)/,
        /تصليح\s+([^\s]+)/,
    ];
    for (const pattern of patterns) {
        const match = message.match(pattern);
        if (match && match[1]) {
            let job = match[1].trim();
            job = normalizeJobText(job);
            if (job.length < 2)
                continue;
            return job;
        }
    }
    const words = lower.split(/\s+/);
    if (words.length > 0) {
        let lastWord = words[words.length - 1];
        lastWord = normalizeJobText(lastWord);
        const stopWords = [
            "مني",
            "عندي",
            "لأن",
            "بس",
            "جداً",
            "قوي",
            "شوية",
            "محتاج",
            "عايز",
            "في",
            "على",
        ];
        if (!stopWords.includes(lastWord) && lastWord.length > 2) {
            return lastWord;
        }
    }
    return null;
}
async function extractJobFromMessage(message) {
    if (!message || message.trim() === "")
        return null;
    let candidate = extractJobPattern(message);
    if (candidate) {
        console.log("Pattern extraction candidate:", candidate);
        if (jobEmbeddings.length > 0) {
            const jobList = jobEmbeddings.map((j) => j.job);
            const fuzzyMatch = findClosestJob(candidate, jobList);
            if (fuzzyMatch) {
                console.log(`Fuzzy match from pattern: "${candidate}" -> "${fuzzyMatch}"`);
                return fuzzyMatch;
            }
        }
    }
    if (geminiModel) {
        try {
            const prompt = `استخرج اسم المهنة المطلوبة من الجملة التالية. أخرج فقط اسم المهنة أو "null". الجملة: "${message}"`;
            const result = await geminiModel.generateContent(prompt);
            let job = result.response.text().trim().toLowerCase();
            if (job && job !== "null") {
                job = normalizeJobText(job);
                return job;
            }
        }
        catch (err) {
            console.warn("Gemini extraction failed", err);
        }
    }
    if (jobEmbeddings.length > 0 && embedder) {
        try {
            const msgEmbedding = await embedder(message, {
                pooling: "mean",
                normalize: true,
            });
            let bestMatch = null;
            let bestScore = -1;
            for (const jobVec of jobEmbeddings) {
                const score = cosineSimilarity(msgEmbedding.data, jobVec.vector);
                if (score > bestScore && score > 0.85) {
                    bestScore = score;
                    bestMatch = jobVec.job;
                }
            }
            if (bestMatch)
                return bestMatch;
        }
        catch (err) {
            console.warn("Local embedding matching failed", err);
        }
    }
    const words = message.split(/\s+/);
    let lastWord = words[words.length - 1];
    lastWord = normalizeJobText(lastWord);
    if (lastWord.length > 2 && jobEmbeddings.length > 0) {
        const jobList = jobEmbeddings.map((j) => j.job);
        const fuzzyMatch = findClosestJob(lastWord, jobList);
        if (fuzzyMatch) {
            console.log(`Fuzzy match on last word: "${lastWord}" -> "${fuzzyMatch}"`);
            return fuzzyMatch;
        }
    }
    return null;
}
async function classifyIntent(message) {
    if (!geminiModel)
        return "job_search";
    const prompt = `
    حدد إذا كانت الجملة التالية:
    - "general_chat" إذا كانت تحية، سؤال عن الحال، كلام عادي.
    - "job_search" إذا كان يطلب عاملاً أو حرفياً (حتى مع أخطاء).
    الجملة: "${message}"
    أخرج فقط general_chat أو job_search.
  `;
    try {
        const result = await geminiModel.generateContent(prompt);
        const intent = result.response.text().trim().toLowerCase();
        return intent === "general_chat" ? "general_chat" : "job_search";
    }
    catch {
        const lower = message.toLowerCase();
        const greetings = [
            "ازيك",
            "السلام",
            "هلا",
            "اهلا",
            "صباح",
            "مساء",
            "شكرا",
            "كيف حالك",
            "عامل ايه",
            "اخبارك",
        ];
        if (greetings.some((g) => lower.includes(g)))
            return "general_chat";
        return "job_search";
    }
}
async function generalReply(message) {
    if (geminiModel) {
        const prompt = `
      أنت مساعد ودود بالعامية المصرية.
      المستخدم قال: "${message}"
      رد عليه بلطف، وذكّره أنك هنا لمساعدته في البحث عن مرشحين للوظائف.
    `;
        try {
            const result = await geminiModel.generateContent(prompt);
            return result.response.text();
        }
        catch {
            return "أهلاً! أنا مساعد التوظيف. أخبرني عن المهنة التي تبحث عنها (مثل كهربائي، نجار، سباك) وسأبحث لك عن مرشحين. 😊";
        }
    }
    return "أهلاً! أنا مساعد التوظيف. أخبرني عن المهنة التي تبحث عنها (مثل كهربائي، نجار، سباك) وسأبحث لك عن مرشحين. 😊";
}
function isSortingOnly(message) {
    const lower = message.toLowerCase();
    const sortingKeywords = [
        "أعلى تقييم",
        "أفضل",
        "أحسن",
        "أقرب واحد",
        "أقرب",
        "قريب",
        "nearest",
        "best",
    ];
    return sortingKeywords.some((kw) => lower.includes(kw));
}
async function generateDynamicReply(count, job, location, sortBy) {
    if (geminiModel) {
        const prompt = `
      لديك ${count} مرشح لوظيفة "${job}"${location ? ` في ${location}` : ""}.
      تم ترتيبهم حسب ${sortBy === "nearest" ? "الأقرب (المسافة)" : "الخبرة (أعلى تقييم)"}.
      اكتب رداً قصيراً وودوداً بالعامية المصرية.
    `;
        try {
            const result = await geminiModel.generateContent(prompt);
            return result.response.text();
        }
        catch {
            if (count === 0)
                return `ما لقيتش مرشحين للوظيفة "${job}"${location ? ` في ${location}` : ""} 😕`;
            if (count === 1)
                return `لقيت مرشح واحد مناسب${location ? ` في ${location}` : ""} 🎯`;
            return `لقيت ${count} مرشحين${location ? ` في ${location}` : ""} 👌 تصفح الملفات بالأسفل.`;
        }
    }
    if (count === 0)
        return `ما لقيتش مرشحين للوظيفة "${job}"${location ? ` في ${location}` : ""} 😕`;
    if (count === 1)
        return `لقيت مرشح واحد مناسب${location ? ` في ${location}` : ""} 🎯`;
    return `لقيت ${count} مرشحين${location ? ` في ${location}` : ""} 👌 تصفح الملفات بالأسفل.`;
}
async function extractProblemDescription(message) {
    if (!message)
        return null;
    if (geminiModel) {
        try {
            const prompt = `
      استخرج وصف المشكلة من الجملة التالية بدون أي شرح إضافي:
      "${message}"
      `;
            const result = await geminiModel.generateContent(prompt);
            return result.response.text().trim();
        }
        catch {
            return message;
        }
    }
    return message;
}
async function extractJobAndTitle(message) {
    if (!message)
        return { job: null, title: null };
    if (geminiModel) {
        try {
            const prompt = `
      المستخدم قال: "${message}"

      1- استخرج اسم المهنة المناسبة (مثل: سباك، كهربائي، نجار)
      2- استخرج عنوان مختصر للمشكلة (title)

      رجعهم JSON بالشكل ده:
      {
        "job": "...",
        "title": "..."
      }
      `;
            const result = await geminiModel.generateContent(prompt);
            const text = result.response.text();
            const parsed = JSON.parse(text);
            return {
                job: parsed.job || null,
                title: parsed.title || null,
            };
        }
        catch {
            return { job: null, title: message };
        }
    }
    return { job: null, title: message };
}
async function extractLocationFromText(message) {
    if (!message)
        return null;
    if (geminiModel) {
        try {
            const prompt = `
      استخرج عنوان أو مكان من الجملة:
      "${message}"
      بدون أي شرح
      `;
            const result = await geminiModel.generateContent(prompt);
            return result.response.text().trim();
        }
        catch {
            return message;
        }
    }
    return message;
}
async function generateAIFlowReply(step) {
    const replies = [
        "أهلاً 👋 احكيلي مشكلتك ايه؟",
        "ممكن توصف المشكلة بالتفصيل أكتر؟ 🛠️",
        "تمام 👍 فين العنوان أو المكان؟ 📍",
        "تمام كدا؟ تحب تبعت الطلب؟ ✅",
    ];
    return replies[step] || "شكراً ليك 🙏";
}
function buildServiceRequest(data) {
    return {
        clientId: data.clientId,
        city: data.city,
        description: data.description,
        location: data.location,
        jobId: data.jobId,
        title: data.title,
        status: "pending",
    };
}
const getGeminiModel = () => {
    if (!process.env.GEMINI_API_KEY)
        return null;
    const genAI = new generative_ai_1.GoogleGenerativeAI(process.env.GEMINI_API_KEY);
    return genAI.getGenerativeModel({ model: "gemini-pro" });
};
exports.getGeminiModel = getGeminiModel;
async function extractServiceDataFromConversation(message, currentData) {
    if (!geminiModel) {
        return {
            extracted: {},
            missingFields: ['job', 'title', 'description', 'location'],
            reply: 'ممكن تحكلي بالتفصيل إيه المشكلة؟',
        };
    }
    const prompt = `
أنت مساعد ذكي لتجميع بيانات طلب خدمة.

البيانات الحالية:
${JSON.stringify(currentData, null, 2)}

الحقول المطلوبة:
- job: اسم المهنة (مثل كهربائي، نجار، سباك)
- title: عنوان مختصر للمشكلة
- description: وصف تفصيلي للمشكلة
- location: العنوان أو الموقع

رسالة المستخدم الجديدة: "${message}"

قم بالخطوات التالية:
1. استخرج أي معلومات جديدة من الرسالة للحقول المطلوبة.
2. حدد أي الحقول لا تزال مفقودة.
3. اكتب رداً بالعامية المصرية يسأل المستخدم عن الحقل المفقود التالي.
   - إذا كانت هناك تحية أو كلام عام، رد بلطف واسأل عن أول حقل مفقود.
   - كن طبيعياً ومختلفاً في كل مرة.

أخرج JSON فقط بالصيغة:
{
  "extracted": { "job": "...", "title": "...", "description": "...", "location": "..." },
  "missingFields": ["job", "title"],
  "reply": "ردك هنا"
}
`;
    try {
        const result = await geminiModel.generateContent(prompt);
        const text = result.response.text();
        const parsed = JSON.parse(text);
        return {
            extracted: parsed.extracted || {},
            missingFields: parsed.missingFields || [],
            reply: parsed.reply || 'تمام، ممكن توضح أكثر؟',
        };
    }
    catch (err) {
        console.error('extractServiceDataFromConversation error:', err);
        return {
            extracted: {},
            missingFields: ['job', 'title', 'description', 'location'],
            reply: 'ممكن تشرح المشكلة بالتفصيل؟',
        };
    }
}
async function geocodeLocation(address) {
    return null;
}
