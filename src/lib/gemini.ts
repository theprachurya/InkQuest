import { GoogleGenAI } from "@google/genai";
import clientPromise from "@/lib/db";
import { toLocalYyyyMmDd } from "@/lib/dates";

export const GEMINI_MODEL = process.env.GEMINI_MODEL || "gemini-2.5-flash";
export const DAILY_SERVER_AI_LIMIT = 40;

const FALLBACK_MODELS = Array.from(
  new Set([GEMINI_MODEL, "gemini-2.5-flash", "gemini-2.5-flash-lite", "gemini-3-flash"]),
);

export interface UserAiRecord {
  _id?: string;
  geminiApiKey?: string;
}

export interface UsageCounterDoc {
  _id?: string;
  userId: string;
  date: string;
  geminiCalls: number;
}

export interface ResolvedGeminiConfig {
  apiKey: string | null;
  source: "personal" | "server" | "offline";
}

export function isGeminiConfigured(): boolean {
  return Boolean(process.env.GEMINI_API_KEY?.trim());
}

export async function resolveGeminiConfig(userId?: string): Promise<ResolvedGeminiConfig> {
  if (userId) {
    try {
      const client = await clientPromise;
      const user = await client
        .db()
        .collection<UserAiRecord>("users")
        .findOne({ _id: userId });
      const personalKey = user?.geminiApiKey?.trim();
      if (personalKey) {
        return { apiKey: personalKey, source: "personal" };
      }
    } catch {
      // Fallback safely to env configuration
    }
  }

  const serverKey = process.env.GEMINI_API_KEY?.trim();
  if (serverKey) {
    return { apiKey: serverKey, source: "server" };
  }

  return { apiKey: null, source: "offline" };
}

export function getGeminiClient(overrideKey?: string): GoogleGenAI | null {
  const apiKey = (overrideKey ?? process.env.GEMINI_API_KEY)?.trim();
  if (!apiKey) {
    return null;
  }
  return new GoogleGenAI({ apiKey });
}

export async function getTodayServerAiUsage(userId: string): Promise<number> {
  if (!userId) return 0;
  try {
    const client = await clientPromise;
    const today = toLocalYyyyMmDd(new Date());
    const doc = await client
      .db()
      .collection<UsageCounterDoc>("usageCounters")
      .findOne({ userId, date: today });
    return doc?.geminiCalls ?? 0;
  } catch {
    return 0;
  }
}

async function consumeServerQuotaIfNeeded(userId: string | undefined, source: "personal" | "server"): Promise<boolean> {
  if (source !== "server" || !userId) return true;
  try {
    const client = await clientPromise;
    const col = client.db().collection<UsageCounterDoc>("usageCounters");
    const today = toLocalYyyyMmDd(new Date());
    const existing = await col.findOne({ userId, date: today });
    if ((existing?.geminiCalls ?? 0) >= DAILY_SERVER_AI_LIMIT) {
      return false;
    }
    await col.updateOne(
      { userId, date: today },
      { $inc: { geminiCalls: 1 } },
      { upsert: true },
    );
    return true;
  } catch {
    return true;
  }
}

export async function generateContent(
  prompt: string,
  systemInstruction?: string,
  options?: {
    userId?: string;
    apiKey?: string;
    responseMimeType?: string;
  },
): Promise<string> {
  let apiKey = options?.apiKey?.trim() || null;
  let source: "personal" | "server" | "offline" = apiKey ? "personal" : "offline";

  if (!apiKey) {
    const resolved = await resolveGeminiConfig(options?.userId);
    apiKey = resolved.apiKey;
    source = resolved.source;
  }

  if (!apiKey || source === "offline") {
    throw new Error("GEMINI_API_KEY is not configured.");
  }

  const allowed = await consumeServerQuotaIfNeeded(options?.userId, source);
  if (!allowed) {
    throw new Error(
      `Daily shared AI limit (${DAILY_SERVER_AI_LIMIT} calls) reached. Add your personal Gemini key in Config or wait until tomorrow.`,
    );
  }

  const client = new GoogleGenAI({ apiKey });
  let lastErr: unknown = null;

  for (const modelName of FALLBACK_MODELS) {
    try {
      const response = await client.models.generateContent({
        model: modelName,
        contents: prompt,
        config: {
          systemInstruction,
          ...(options?.responseMimeType ? { responseMimeType: options.responseMimeType } : {}),
        },
      });
      return response.text ?? "";
    } catch (error) {
      lastErr = error;
      const msg = error instanceof Error ? error.message.toLowerCase() : String(error).toLowerCase();
      // Retry next model only for model-not-found / unsupported model errors
      if (msg.includes("not found") || msg.includes("404") || msg.includes("unsupported")) {
        continue;
      }
      break;
    }
  }

  console.error("Gemini API Error:", lastErr);
  throw new Error("Failed to generate content with Gemini.");
}

export async function testGeminiConnection(apiKey: string): Promise<{ ok: boolean; model?: string; error?: string }> {
  const cleanKey = apiKey.trim();
  if (!cleanKey) return { ok: false, error: "API key is empty." };

  const client = new GoogleGenAI({ apiKey: cleanKey });
  for (const modelName of FALLBACK_MODELS) {
    try {
      const res = await client.models.generateContent({
        model: modelName,
        contents: "Reply with OK.",
      });
      if (typeof res.text === "string") {
        return { ok: true, model: modelName };
      }
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      if (msg.toLowerCase().includes("not found") || msg.includes("404")) {
        continue;
      }
      return { ok: false, error: msg };
    }
  }
  return { ok: false, error: "Unable to verify Gemini model access with that key." };
}
