/**
 * Centralized environment variable reads.
 * Server-only — never imported from client code.
 */

export const env = {
  openrouterKey: () => process.env.OPENROUTER_API_KEY?.trim() || "",
  githubToken: () => process.env.GITHUB_TOKEN?.trim() || "",
  
  // OpenRouter free-tier per-request token cap is ~189 tokens.
  // Default conservatively to 180 (Pro/VL) and 100 (Flash).
  maxTokensPro: () => Number(process.env.MIMO_MAX_TOKENS_PRO || 180),
  maxTokensFlash: () => Number(process.env.MIMO_MAX_TOKENS_FLASH || 100),
  maxTokensVL: () => Number(process.env.MIMO_MAX_TOKENS_VL || 180),
  
  modelPro: () => process.env.MIMO_MODEL_PRO || "xiaomi/mimo-v2.5-pro",
  modelFlash: () => process.env.MIMO_MODEL_FLASH || "xiaomi/mimo-v2.5-flash",
  modelVL: () => process.env.MIMO_MODEL_VL || "xiaomi/mimo-v2.5-vl",
  
  appUrl: () => process.env.NEXT_PUBLIC_APP_URL || "https://infralens.vercel.app",
  appName: () => "InfraLens",
} as const;
