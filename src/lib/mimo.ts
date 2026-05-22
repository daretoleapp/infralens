/**
 * MiMo (Xiaomi) client via OpenRouter.
 * Three tiers: Pro (reasoning), Flash (fast/cheap), VL (multimodal).
 */
import { env } from "./env";

const OR_BASE = "https://openrouter.ai/api/v1";

export class MimoUnavailableError extends Error {
  constructor() { super("OPENROUTER_API_KEY not configured"); this.name = "MimoUnavailableError"; }
}
export class MimoUpstreamError extends Error {
  constructor(public status: number, message: string) {
    super(message); this.name = "MimoUpstreamError";
  }
}
export const isMimoFallback = (e: unknown): boolean =>
  e instanceof MimoUnavailableError || e instanceof MimoUpstreamError;

export type MimoTier = "pro" | "flash" | "vl";

export interface MimoMessage {
  role: "system" | "user" | "assistant";
  content: string | Array<
    | { type: "text"; text: string }
    | { type: "image_url"; image_url: { url: string } }
  >;
}

export interface MimoCallOptions {
  tier: MimoTier;
  messages: MimoMessage[];
  responseFormat?: "json_object" | "text";
  maxTokens?: number;
  temperature?: number;
}

export interface MimoCallResult {
  content: string;
  source: "mimo";
  model: string;
  tokensUsed: { prompt: number; completion: number; total: number };
}

export async function callMimo(opts: MimoCallOptions): Promise<MimoCallResult> {
  const key = env.openrouterKey();
  if (!key) throw new MimoUnavailableError();
  
  const model =
    opts.tier === "pro" ? env.modelPro() :
    opts.tier === "vl" ? env.modelVL() :
    env.modelFlash();
  
  const maxTokens = opts.maxTokens ?? (
    opts.tier === "pro" ? env.maxTokensPro() :
    opts.tier === "vl" ? env.maxTokensVL() :
    env.maxTokensFlash()
  );
  
  const body: Record<string, unknown> = {
    model,
    messages: opts.messages,
    max_tokens: maxTokens,
    temperature: opts.temperature ?? 0.3,
  };
  if (opts.responseFormat === "json_object") {
    body.response_format = { type: "json_object" };
  }
  
  const res = await fetch(`${OR_BASE}/chat/completions`, {
    method: "POST",
    headers: {
      "Authorization": `Bearer ${key}`,
      "Content-Type": "application/json",
      "HTTP-Referer": env.appUrl(),
      "X-Title": env.appName(),
    },
    body: JSON.stringify(body),
  });
  
  if (!res.ok) {
    const text = await res.text();
    throw new MimoUpstreamError(res.status, text.slice(0, 400));
  }
  
  const data = await res.json();
  const choice = data.choices?.[0];
  const content: string = choice?.message?.content || "";
  if (!content) throw new MimoUpstreamError(500, `Empty content from ${model}`);
  
  return {
    content,
    source: "mimo",
    model,
    tokensUsed: {
      prompt: data.usage?.prompt_tokens || 0,
      completion: data.usage?.completion_tokens || 0,
      total: data.usage?.total_tokens || 0,
    },
  };
}

export function extractJson<T>(content: string): T | null {
  // Try direct parse
  try { return JSON.parse(content) as T; } catch {}
  // Strip markdown code fences
  const fenced = content.match(/```(?:json)?\s*([\s\S]*?)```/);
  if (fenced) {
    try { return JSON.parse(fenced[1]) as T; } catch {}
  }
  // Find first { ... } balanced span
  const start = content.indexOf("{");
  const end = content.lastIndexOf("}");
  if (start >= 0 && end > start) {
    try { return JSON.parse(content.slice(start, end + 1)) as T; } catch {}
  }
  return null;
}
