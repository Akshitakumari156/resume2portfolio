import { PDFParse } from 'pdf-parse';
import { config } from '../config.js';
import { AppError } from '../utils/AppError.js';

const PDF_MAGIC = Buffer.from('%PDF-');

/**
 * Checks the actual file bytes, not just the extension / MIME type the
 * browser claims — a renamed .docx or image is rejected here.
 */
export const assertIsPdf = (buffer) => {
  if (!buffer || buffer.length === 0) {
    throw new AppError('The uploaded file is empty.', { status: 400, code: 'EMPTY_FILE' });
  }
  // The header must appear within the first 1 KB per the PDF spec.
  const head = buffer.subarray(0, 1024);
  if (head.indexOf(PDF_MAGIC) === -1) {
    throw new AppError('This file is not a valid PDF. Please upload a genuine PDF resume.', {
      status: 415,
      code: 'INVALID_PDF',
    });
  }
};

const URL_RE = /^(https?:|mailto:|tel:)/i;

/**
 * Extracts plain text plus any embedded hyperlinks (resumes often hide the
 * real LinkedIn/GitHub URL behind the word "LinkedIn").
 *
 * @returns {{ text: string, pages: number, links: string[] }}
 */
export const extractPdf = async (buffer) => {
  assertIsPdf(buffer);

  const parser = new PDFParse({ data: buffer });
  try {
    let textResult;
    try {
      textResult = await parser.getText();
    } catch (err) {
      const msg = String(err?.message ?? err);
      if (/password/i.test(msg)) {
        throw new AppError('This PDF is password-protected. Please upload an unlocked copy.', {
          status: 422,
          code: 'PDF_ENCRYPTED',
        });
      }
      throw new AppError('We could not read this PDF. It may be corrupted — try re-exporting it.', {
        status: 422,
        code: 'PDF_UNREADABLE',
      });
    }

    const pages = textResult.total ?? textResult.pages?.length ?? 0;
    if (pages > config.maxPages) {
      throw new AppError(
        `This PDF has ${pages} pages. Resumes should be at most ${config.maxPages} pages.`,
        { status: 422, code: 'TOO_MANY_PAGES' },
      );
    }

    // Join pages ourselves so page-footer markers from the library don't leak in.
    const text = (textResult.pages?.length ? textResult.pages.map((p) => p.text).join('\n') : textResult.text ?? '')
      .replace(/\r\n?/g, '\n')
      .replace(/[ \t]+\n/g, '\n')
      .replace(/\n{3,}/g, '\n\n')
      .trim();

    // A scanned (image-only) resume has no text layer.
    if (text.replace(/\s/g, '').length < 40) {
      throw new AppError(
        'No readable text found. This looks like a scanned/image-only PDF — please upload a text-based PDF.',
        { status: 422, code: 'NO_TEXT_FOUND' },
      );
    }

    let links = [];
    try {
      const info = await parser.getInfo({ parsePageInfo: true });
      links = (info.pages ?? [])
        .flatMap((p) => p.links ?? [])
        .map((l) => String(l.url ?? '').trim())
        .filter((u) => URL_RE.test(u));
    } catch {
      // Link extraction is a nice-to-have; never fail the request for it.
    }

    return { text, pages, links: [...new Set(links)] };
  } finally {
    await parser.destroy().catch(() => {});
  }
};
