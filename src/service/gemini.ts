// src/service/gemini.ts
import { GoogleGenerativeAI } from "@google/generative-ai";
import { pipeline } from "@xenova/transformers";

// ================= Gemini API (اختياري) =================
let genAI: GoogleGenerativeAI | null = null;
let geminiModel: any = null;

if (process.env.GEMINI_API_KEY) {
  try {
    genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);
    geminiModel = genAI.getGenerativeModel({ model: "gemini-pro" });
    console.log("✅ Gemini API initialized with gemini-pro");
  } catch (err) {
    console.warn("⚠️ Gemini initialization failed");
  }
}

// ================= Local Embeddings (Fallback) =================
let embedder: any = null;
let jobEmbeddings: { job: string; vector: number[] }[] = [];

async function initLocalEmbedder() {
  if (!embedder) {
    embedder = await pipeline("feature-extraction", "Xenova/all-MiniLM-L6-v2");
    console.log("✅ Local embedder loaded");
  }
}

function cosineSimilarity(a: number[], b: number[]): number {
  let dot = 0,
    magA = 0,
    magB = 0;
  for (let i = 0; i < a.length; i++) {
    dot += a[i]! * b[i]!;
    magA += a[i]! ** 2;
    magB += b[i]! ** 2;
  }
  return dot / (Math.sqrt(magA) * Math.sqrt(magB));
}

// تهيئة embeddings من قائمة المهن (مرة واحدة عند بدء التشغيل)
export async function initializeLocalJobs(jobNames: string[]) {
  if (!jobNames.length) return;
  await initLocalEmbedder();
  jobEmbeddings = [];
  for (const job of jobNames) {
    const output = await embedder(job, { pooling: "mean", normalize: true });
    jobEmbeddings.push({ job, vector: output.data });
  }
  console.log(`✅ Local embeddings initialized for ${jobNames.length} jobs`);
}

// تحديث embeddings من قاعدة البيانات (لاستدعاء دوري)
export async function refreshLocalJobs(jobNames: string[]) {
  if (!jobNames.length) return;
  await initLocalEmbedder();
  jobEmbeddings = [];
  for (const job of jobNames) {
    const output = await embedder(job, { pooling: "mean", normalize: true });
    jobEmbeddings.push({ job, vector: output.data });
  }
  console.log(`🔄 Local embeddings refreshed for ${jobNames.length} jobs`);
}

// ================= تطبيع النص (لتصحيح الأخطاء الإملائية) =================
export function normalizeJobText(text: string): string {
  let normalized = text.replace(/^(ال)/, "");
  normalized = normalized.replace(/(.)\1{2,}/g, (match, char) => {
    if (char === "ا") return "ا";
    return char + char;
  });
  normalized = normalized.replace(/[ًٌٍَُِّْ]/g, "");
  normalized = normalized.replace(/[أإآ]/g, "ا");
  normalized = normalized.replace(/ة/g, "ه");
  normalized = normalized.replace(/ى/g, "ي"); // توحيد الألف المقصورة
  return normalized;
}

// ================= حساب المسافة اللغوية (Levenshtein) =================
function levenshteinDistance(a: string, b: string): number {
  const matrix: number[][] = Array.from({ length: b.length + 1 }, () =>
    Array(a.length + 1).fill(0),
  );

  for (let i = 0; i <= a.length; i++) {
    matrix[0]![i] = i;
  }

  for (let j = 0; j <= b.length; j++) {
    matrix[j]![0] = j;
  }

  for (let j = 1; j <= b.length; j++) {
    for (let i = 1; i <= a.length; i++) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;

      const deleteOp = matrix[j]![i - 1]! + 1;
      const insertOp = matrix[j - 1]![i]! + 1;
      const replaceOp = matrix[j - 1]![i - 1]! + cost;

      matrix[j]![i] = Math.min(deleteOp, insertOp, replaceOp);
    }
  }

  return matrix[b.length]![a.length]!;
}

function findClosestJob(input: string, jobList: string[]): string | null {
  let bestMatch: string | null = null;
  let minDistance = Infinity;
  for (const job of jobList) {
    const distance = levenshteinDistance(input, job);
    if (distance < minDistance && distance <= 2) {
      // مسافة 2 كحد أقصى
      minDistance = distance;
      bestMatch = job;
    }
  }
  return bestMatch;
}

// ================= استخراج المهنة من أنماط الجمل (ديناميكي) =================
function extractJobPattern(message: string): string | null {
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
      if (job.length < 2) continue;
      return job;
    }
  }
  const words = lower.split(/\s+/);
  if (words.length > 0) {
    let lastWord = words[words.length - 1];
    lastWord = normalizeJobText(lastWord!);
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

// ================= استخراج المهنة الرئيسي (مع أولويات + Fuzzy Matching) =================
export async function extractJobFromMessage(
  message: string,
): Promise<string | null> {
  if (!message || message.trim() === "") return null;

  // 1. Pattern extraction (جلب كلمة مرشحة)
  let candidate = extractJobPattern(message);
  if (candidate) {
    console.log("Pattern extraction candidate:", candidate);
    // محاولة fuzzy matching على هذه الكلمة المرشحة
    if (jobEmbeddings.length > 0) {
      const jobList = jobEmbeddings.map((j) => j.job);
      const fuzzyMatch = findClosestJob(candidate, jobList);
      if (fuzzyMatch) {
        console.log(
          `Fuzzy match from pattern: "${candidate}" -> "${fuzzyMatch}"`,
        );
        return fuzzyMatch;
      }
    }
    // إذا لم يجد تطابقاً، لا نعيد candidate مباشرة، بل نستمر للمراحل التالية
  }

  // 2. Gemini API
  if (geminiModel) {
    try {
      const prompt = `استخرج اسم المهنة المطلوبة من الجملة التالية. أخرج فقط اسم المهنة أو "null". الجملة: "${message}"`;
      const result = await geminiModel.generateContent(prompt);
      let job = result.response.text().trim().toLowerCase();
      if (job && job !== "null") {
        job = normalizeJobText(job);
        return job;
      }
    } catch (err) {
      console.warn("Gemini extraction failed", err);
    }
  }

  // 3. Local Embeddings (semantic similarity)
  if (jobEmbeddings.length > 0 && embedder) {
    try {
      const msgEmbedding = await embedder(message, {
        pooling: "mean",
        normalize: true,
      });
      let bestMatch: string | null = null;
      let bestScore = -1;
      for (const jobVec of jobEmbeddings) {
        const score = cosineSimilarity(msgEmbedding.data, jobVec.vector);
        if (score > bestScore && score > 0.85) {
          bestScore = score;
          bestMatch = jobVec.job;
        }
      }
      if (bestMatch) return bestMatch;
    } catch (err) {
      console.warn("Local embedding matching failed", err);
    }
  }

  // 4. Fallback fuzzy على آخر كلمة في الجملة
  const words = message.split(/\s+/);
  let lastWord = words[words.length - 1];
  lastWord = normalizeJobText(lastWord!);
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

// ================= تصنيف نية المستخدم =================
export async function classifyIntent(
  message: string,
): Promise<"general_chat" | "job_search"> {
  if (!geminiModel) return "job_search";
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
  } catch {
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
    if (greetings.some((g) => lower.includes(g))) return "general_chat";
    return "job_search";
  }
}

// ================= الرد على المحادثة العامة =================
export async function generalReply(message: string): Promise<string> {
  if (geminiModel) {
    const prompt = `
      أنت مساعد ودود بالعامية المصرية.
      المستخدم قال: "${message}"
      رد عليه بلطف، وذكّره أنك هنا لمساعدته في البحث عن مرشحين للوظائف.
    `;
    try {
      const result = await geminiModel.generateContent(prompt);
      return result.response.text();
    } catch {
      return "أهلاً! أنا مساعد التوظيف. أخبرني عن المهنة التي تبحث عنها (مثل كهربائي، نجار، سباك) وسأبحث لك عن مرشحين. 😊";
    }
  }
  return "أهلاً! أنا مساعد التوظيف. أخبرني عن المهنة التي تبحث عنها (مثل كهربائي، نجار، سباك) وسأبحث لك عن مرشحين. 😊";
}

// ================= دوال مساعدة للترتيب =================
export function isSortingOnly(message: string): boolean {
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

// ================= توليد ردود نتائج البحث =================
export async function generateDynamicReply(
  count: number,
  job: string,
  location: string | null,
  sortBy: string,
): Promise<string> {
  if (geminiModel) {
    const prompt = `
      لديك ${count} مرشح لوظيفة "${job}"${location ? ` في ${location}` : ""}.
      تم ترتيبهم حسب ${sortBy === "nearest" ? "الأقرب (المسافة)" : "الخبرة (أعلى تقييم)"}.
      اكتب رداً قصيراً وودوداً بالعامية المصرية.
    `;
    try {
      const result = await geminiModel.generateContent(prompt);
      return result.response.text();
    } catch {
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

// ================= استخراج وصف المشكلة من الرسالة =================
export async function extractProblemDescription(message: string): Promise<string | null> {
  if (!message) return null;

  if (geminiModel) {
    try {
      const prompt = `
      استخرج وصف المشكلة من الجملة التالية بدون أي شرح إضافي:
      "${message}"
      `;
      const result = await geminiModel.generateContent(prompt);
      return result.response.text().trim();
    } catch {
      return message;
    }
  }

  return message;
}

//================== Quick Serve =====================
//******** Extract Job and Title ********
export async function extractJobAndTitle(message: string): Promise<{
  job: string | null;
  title: string | null;
}> {
  if (!message) return { job: null, title: null };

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
    } catch {
      return { job: null, title: message };
    }
  }

  return { job: null, title: message };
}

//********* 
export async function extractLocationFromText(message: string): Promise<string | null> {
  if (!message) return null;

  if (geminiModel) {
    try {
      const prompt = `
      استخرج عنوان أو مكان من الجملة:
      "${message}"
      بدون أي شرح
      `;
      const result = await geminiModel.generateContent(prompt);
      return result.response.text().trim();
    } catch {
      return message;
    }
  }

  return message;
}

//**********
export async function generateAIFlowReply(step: number): Promise<string> {
  const replies = [
    "أهلاً 👋 احكيلي مشكلتك ايه؟",
    "ممكن توصف المشكلة بالتفصيل أكتر؟ 🛠️",
    "تمام 👍 فين العنوان أو المكان؟ 📍",
    "تمام كدا؟ تحب تبعت الطلب؟ ✅",
  ];

  return replies[step] || "شكراً ليك 🙏";
}

//***********
export function buildServiceRequest(data: {
  clientId: string;
  city: string;
  description: string;
  location: string;
  jobId: string;
  title: string;
}) {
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

//***********
export const getGeminiModel = () => {
  if (!process.env.GEMINI_API_KEY) return null;

  const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);
  return genAI.getGenerativeModel({ model: "gemini-pro" });
};

//================================
// ================= استخراج البيانات من المحادثة التدريجية =================
export async function extractServiceDataFromConversation(
  message: string,
  currentData: {
    job?: string;
    title?: string;
    description?: string;
    location?: string;
  },
): Promise<{
  extracted: { job?: string; title?: string; description?: string; location?: string };
  missingFields: string[];
  reply: string;
}> {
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
  } catch (err) {
    console.error('extractServiceDataFromConversation error:', err);
    return {
      extracted: {},
      missingFields: ['job', 'title', 'description', 'location'],
      reply: 'ممكن تشرح المشكلة بالتفصيل؟',
    };
  }
}

// ================= تحويل عنوان نصي إلى إحداثيات (Mock - استبدلها بخدمة حقيقية) =================
export async function geocodeLocation(address: string): Promise<{ lat: number; lng: number } | null> {
  // مؤقتاً: استخدم Gemini لاستخراج المدينة فقط، أو ارجع null
  // في الحقيقة تحتاج إلى خدمة مثل Google Maps Geocoding API
  return null;
}
