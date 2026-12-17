import Anthropic from '@anthropic-ai/sdk';
import { betaZodOutputFormat } from '@anthropic-ai/sdk/helpers/beta/zod';
import { config } from '../../config.js';
import { ProfileSchema } from './schema.js';

const SYSTEM_PROMPT = `You are a precise resume parser. You convert a candidate's resume into structured JSON for an automatically generated portfolio website.

Rules:
- Extract only information that is actually present in the resume. Never invent, guess or embellish employers, dates, numbers, links or skills. If something is missing, use null or an empty array.
- "headline": a short professional title. Use the one written on the resume; if there is none, you may derive a plain one strictly from the content (e.g. "Computer Science Undergraduate" or "Full Stack Developer"). Do not exaggerate seniority.
- "summary": use the resume's own summary/objective/about text, lightly cleaned up. If the resume has none, write 1-2 factual sentences in first person built only from facts in the resume. Never add claims that are not supported.
- Keep bullet points close to the original wording; fix only obvious PDF extraction artefacts (broken hyphenation, stray symbols).
- Group skills into sensible categories (e.g. "Languages", "Frameworks & Libraries", "Tools & Platforms", "Databases", "Soft Skills"), keeping the resume's own categories when it has them.
- Put internships in "experience" with employmentType "Internship". Positions of responsibility and volunteering may also go in experience.
- Awards, hackathon results, competitive programming ratings and similar go in "achievements" as short sentences. Certifications go in "certifications".
- Links: return full URLs with https:// when the resume shows a URL or handle. Use the list of embedded hyperlinks provided to resolve link text such as "GitHub" or "Live Demo" to real URLs. Never fabricate a URL.
- Dates: keep the resume's format (e.g. "Jun 2024", "2021", "Present").`;

let client;
const getClient = () => {
  client ??= new Anthropic({
    apiKey: config.anthropic.apiKey,
    timeout: config.anthropic.timeoutMs,
    maxRetries: 2,
  });
  return client;
};

export class AiParseError extends Error {
  constructor(message, cause) {
    super(message);
    this.name = 'AiParseError';
    this.cause = cause;
  }
}

/**
 * Parses a resume with Claude. The PDF itself is sent (not only the
 * extracted text) so the model can use the visual layout — columns, headings
 * and bold job titles — which plain text extraction loses.
 *
 * @param {{ buffer: Buffer, text: string, links: string[] }} input
 * @returns {Promise<import('zod').infer<typeof ProfileSchema>>}
 */
export const parseWithAi = async ({ buffer, text, links }) => {
  const linkNote = links.length
    ? `Embedded hyperlinks found in the PDF:\n${links.map((l) => `- ${l}`).join('\n')}`
    : 'No embedded hyperlinks were found in the PDF.';

  let response;
  try {
    response = await getClient().beta.messages.parse({
      model: config.anthropic.model,
      max_tokens: 16000,
      // If a safety classifier ever declines, the API transparently retries on a fallback model.
      betas: ['server-side-fallback-2026-07-01'],
      fallbacks: 'default',
      system: SYSTEM_PROMPT,
      output_config: {
        effort: 'low', // straightforward extraction — low effort keeps it fast and cheap
        format: betaZodOutputFormat(ProfileSchema),
      },
      messages: [
        {
          role: 'user',
          content: [
            {
              type: 'document',
              source: { type: 'base64', media_type: 'application/pdf', data: buffer.toString('base64') },
            },
            {
              type: 'text',
              text: `${linkNote}\n\nFor reference, this is the raw text extracted from the PDF:\n<resume_text>\n${text}\n</resume_text>\n\nExtract the structured profile from this resume.`,
            },
          ],
        },
      ],
    });
  } catch (err) {
    if (err instanceof Anthropic.AuthenticationError) {
      throw new AiParseError('Anthropic API key is invalid or missing.', err);
    }
    if (err instanceof Anthropic.RateLimitError) {
      throw new AiParseError('Anthropic API rate limit reached.', err);
    }
    if (err instanceof Anthropic.APIConnectionError) {
      throw new AiParseError('Could not reach the Anthropic API.', err);
    }
    if (err instanceof Anthropic.APIError) {
      throw new AiParseError(`Anthropic API error (${err.status ?? 'unknown'}).`, err);
    }
    throw new AiParseError('Unexpected error while calling the AI parser.', err);
  }

  if (response.stop_reason === 'refusal') {
    throw new AiParseError('The AI model declined to process this document.');
  }
  if (response.stop_reason === 'max_tokens') {
    throw new AiParseError('The AI response was truncated.');
  }
  if (!response.parsed_output) {
    throw new AiParseError('The AI response could not be parsed into a profile.');
  }
  return response.parsed_output;
};
