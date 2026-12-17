import 'dotenv/config';

/**
 * Centralised runtime configuration. Everything is driven by environment
 * variables so no secrets ever live in the codebase (see .env.example).
 */
const toInt = (value, fallback) => {
  const n = Number.parseInt(value ?? '', 10);
  return Number.isFinite(n) && n > 0 ? n : fallback;
};

export const config = {
  port: toInt(process.env.PORT, 5000),
  nodeEnv: process.env.NODE_ENV ?? 'development',

  /** Max upload size in MB. Resumes are small; 5 MB is generous. */
  maxFileSizeMb: toInt(process.env.MAX_FILE_SIZE_MB, 5),

  /** Max pages we accept — protects against someone uploading a book. */
  maxPages: toInt(process.env.MAX_PAGES, 10),

  /**
   * Parser selection:
   *  - "auto"      → use Claude if an API key is configured, else heuristic
   *  - "ai"        → always Claude (falls back to heuristic on failure)
   *  - "heuristic" → never call an external API
   */
  parserMode: (process.env.PARSER_MODE ?? 'auto').toLowerCase(),

  anthropic: {
    apiKey: process.env.ANTHROPIC_API_KEY ?? '',
    model: process.env.ANTHROPIC_MODEL ?? 'claude-opus-5-5',
    timeoutMs: toInt(process.env.ANTHROPIC_TIMEOUT_MS, 90_000),
  },

  corsOrigin: process.env.CORS_ORIGIN ?? '*',
};

export const isAiConfigured = () => Boolean(config.anthropic.apiKey);
