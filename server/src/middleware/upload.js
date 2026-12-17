import multer from 'multer';
import { config } from '../config.js';
import { AppError } from '../utils/AppError.js';

/**
 * Files are kept in memory only (never written to disk) — the resume is
 * processed and discarded within the request, which keeps the app stateless
 * and avoids storing personal data.
 */
const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: config.maxFileSizeMb * 1024 * 1024, files: 1 },
  fileFilter: (_req, file, cb) => {
    const isPdfMime = file.mimetype === 'application/pdf';
    const isPdfName = /\.pdf$/i.test(file.originalname ?? '');
    if (!isPdfMime && !isPdfName) {
      return cb(
        new AppError('Only PDF files are supported. Please upload your resume as a .pdf file.', {
          status: 415,
          code: 'UNSUPPORTED_FILE_TYPE',
        }),
      );
    }
    cb(null, true);
  },
});

/** Wraps multer so its errors become friendly AppErrors. */
export const singlePdfUpload = (fieldName) => (req, res, next) => {
  upload.single(fieldName)(req, res, (err) => {
    if (!err) return next();
    if (err instanceof multer.MulterError) {
      if (err.code === 'LIMIT_FILE_SIZE') {
        return next(
          new AppError(`File is too large. Maximum size is ${config.maxFileSizeMb} MB.`, {
            status: 413,
            code: 'FILE_TOO_LARGE',
          }),
        );
      }
      return next(
        new AppError(`Upload failed: ${err.message}. Send one PDF in the "${fieldName}" field.`, {
          status: 400,
          code: 'UPLOAD_ERROR',
        }),
      );
    }
    next(err);
  });
};
