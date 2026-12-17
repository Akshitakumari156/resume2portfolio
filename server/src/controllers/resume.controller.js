import { z } from 'zod';
import { AppError } from '../utils/AppError.js';
import { extractPdf } from '../services/pdf.service.js';
import { parseResume } from '../services/parser/index.js';
import { normalizeProfile } from '../services/parser/normalize.js';
import { ACCENTS, DEFAULT_ACCENT, renderPortfolio } from '../services/portfolio/template.js';
import { config, isAiConfigured } from '../config.js';

const pickAccent = (value) => (typeof value === 'string' && value in ACCENTS ? value : DEFAULT_ACCENT);

/**
 * POST /api/resume/parse   (multipart/form-data, field "resume")
 * Full pipeline: PDF → text → structured profile → static portfolio HTML.
 */
export const parseResumeHandler = async (req, res) => {
  if (!req.file) {
    throw new AppError('No file uploaded. Attach your resume PDF in the "resume" field.', {
      status: 400,
      code: 'NO_FILE',
    });
  }

  const startedAt = Date.now();
  const { text, pages, links } = await extractPdf(req.file.buffer);
  const { profile, parser, warnings } = await parseResume({ buffer: req.file.buffer, text, links });
  const accent = pickAccent(req.body?.accent);

  res.json({
    success: true,
    data: {
      profile,
      html: renderPortfolio(profile, { accent }),
      meta: {
        parser,
        accent,
        pages,
        fileName: req.file.originalname,
        processingMs: Date.now() - startedAt,
        warnings,
      },
    },
  });
};

const RenderBody = z.object({ profile: z.unknown(), accent: z.string().optional() });

/**
 * POST /api/portfolio/render   (JSON { profile, accent })
 * Re-renders an already-parsed profile, e.g. when the user picks a new
 * accent colour — no need to re-upload or re-parse the PDF.
 */
export const renderPortfolioHandler = (req, res) => {
  const body = RenderBody.safeParse(req.body);
  if (!body.success || !body.data.profile || typeof body.data.profile !== 'object') {
    throw new AppError('Request body must be JSON: { "profile": {...}, "accent"?: string }.', {
      status: 400,
      code: 'INVALID_BODY',
    });
  }
  let profile;
  try {
    profile = normalizeProfile(body.data.profile);
  } catch (err) {
    throw new AppError('Profile data is not in the expected format.', {
      status: 422,
      code: 'INVALID_PROFILE',
      details: err?.issues?.slice(0, 5),
    });
  }
  const accent = pickAccent(body.data.accent);
  res.json({ success: true, data: { profile, html: renderPortfolio(profile, { accent }), meta: { accent } } });
};

/** GET /api/health */
export const healthHandler = (_req, res) => {
  res.json({
    success: true,
    data: {
      status: 'ok',
      parser: config.parserMode === 'heuristic' || !isAiConfigured() ? 'heuristic' : 'ai',
      maxFileSizeMb: config.maxFileSizeMb,
      accents: Object.fromEntries(Object.entries(ACCENTS).map(([k, [a]]) => [k, a])),
    },
  });
};
