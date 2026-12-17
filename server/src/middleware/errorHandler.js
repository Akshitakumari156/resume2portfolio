import { AppError } from '../utils/AppError.js';

export const notFound = (req, _res, next) => {
  next(new AppError(`Route not found: ${req.method} ${req.originalUrl}`, { status: 404, code: 'NOT_FOUND' }));
};

/**
 * Single place where errors become HTTP responses. Known (AppError) errors
 * are returned as-is; anything unexpected is logged and hidden behind a
 * generic message so internals never leak to the client.
 */
// eslint-disable-next-line no-unused-vars
export const errorHandler = (err, _req, res, _next) => {
  if (err instanceof AppError) {
    return res.status(err.status).json({
      success: false,
      error: { code: err.code, message: err.message, ...(err.details ? { details: err.details } : {}) },
    });
  }

  // Malformed JSON bodies etc.
  if (err?.type === 'entity.parse.failed') {
    return res.status(400).json({ success: false, error: { code: 'BAD_JSON', message: 'Malformed JSON body.' } });
  }

  console.error('[unhandled]', err);
  return res.status(500).json({
    success: false,
    error: { code: 'INTERNAL_ERROR', message: 'Something went wrong while processing your resume. Please try again.' },
  });
};
