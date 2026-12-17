import { Router } from 'express';
import { singlePdfUpload } from '../middleware/upload.js';
import { healthHandler, parseResumeHandler, renderPortfolioHandler } from '../controllers/resume.controller.js';

// Express 5 forwards rejected promises from async handlers to the error handler automatically.
const router = Router();

router.get('/health', healthHandler);
router.post('/resume/parse', singlePdfUpload('resume'), parseResumeHandler);
router.post('/portfolio/render', renderPortfolioHandler);

export default router;
