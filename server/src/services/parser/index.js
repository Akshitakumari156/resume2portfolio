import { config, isAiConfigured } from '../../config.js';
import { AppError } from '../../utils/AppError.js';
import { parseWithAi } from './ai.parser.js';
import { parseWithHeuristics } from './heuristic.parser.js';
import { isProfileEmpty, normalizeProfile } from './normalize.js';

/**
 * Chooses the parsing strategy and guarantees a usable result:
 *
 *   AI configured? ──yes──▶ Claude (PDF + text) ──fails──▶ heuristic parser
 *         │
 *         no ──────────────────────────────────────────▶ heuristic parser
 *
 * The response tells the client which parser produced the data and lists
 * any warnings (e.g. "AI unavailable, used offline parser").
 *
 * @param {{ buffer: Buffer, text: string, links: string[] }} input
 */
export const parseResume = async (input) => {
  const warnings = [];
  const wantAi = config.parserMode === 'ai' || (config.parserMode === 'auto' && isAiConfigured());

  let raw = null;
  let parser = 'heuristic';

  if (wantAi && isAiConfigured()) {
    try {
      raw = await parseWithAi(input);
      parser = 'ai';
    } catch (err) {
      console.warn(`[parser] AI parsing failed, falling back to heuristic parser: ${err.message}`);
      warnings.push(`AI parsing unavailable (${err.message}) — used the built-in offline parser instead.`);
    }
  } else if (config.parserMode === 'ai') {
    warnings.push('PARSER_MODE=ai but ANTHROPIC_API_KEY is not set — used the built-in offline parser.');
  }

  if (!raw) raw = parseWithHeuristics(input);

  const profile = normalizeProfile(raw, { links: input.links });

  if (isProfileEmpty(profile)) {
    throw new AppError(
      "We couldn't find resume content in this PDF. Please make sure it's a resume with sections like Education, Experience or Skills.",
      { status: 422, code: 'NOT_A_RESUME' },
    );
  }
  if (!profile.name) warnings.push('Could not detect a name on the resume.');

  return { profile, parser, warnings };
};
