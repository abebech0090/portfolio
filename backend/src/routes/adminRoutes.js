import express, { Router } from 'express';
import rateLimit from 'express-rate-limit';
import { login, logout, getSession } from '../controllers/adminAuthController.js';
import { getDashboard, getMessages, uploadAsset, deleteAsset } from '../controllers/adminController.js';
import { deleteProject, listAdminProjects, saveProject } from '../controllers/adminProjectController.js';
import { getProfile, putProfile } from '../controllers/adminProfileController.js';
import { adminConfigurationReady, requireAdmin, requireSameOrigin } from '../middleware/adminAuth.js';
import { readAnalytics } from '../services/analyticsService.js';
import { deleteCertificate, listAdminCertificates, saveCertificate } from '../controllers/certificateController.js';

const router = Router();
const origins = (process.env.CORS_ORIGIN || 'http://localhost:5173')
  .split(',')
  .map((origin) => origin.trim())
  .filter(Boolean);
const sameOrigin = requireSameOrigin(origins);
const loginLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 5,
  standardHeaders: 'draft-7',
  legacyHeaders: false,
});
const analyticsLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 120,
  standardHeaders: 'draft-7',
  legacyHeaders: false,
});
const rawUpload = (req, res, next) => {
  const contentType = req.get('content-type')?.split(';')[0].trim().toLowerCase();
  if (!['image/jpeg', 'image/png', 'image/webp', 'application/pdf'].includes(contentType)) {
    return res.status(415).json({
      error: { code: 'UNSUPPORTED_MEDIA_TYPE', message: 'Upload a JPEG, PNG, WebP image, or PDF.' },
    });
  }
  return next();
};

router.use(adminConfigurationReady);
router.post('/login', loginLimiter, sameOrigin, login);
router.get('/session', requireAdmin, getSession);
router.post('/logout', sameOrigin, requireAdmin, logout);
router.get('/dashboard', requireAdmin, getDashboard);
router.get('/analytics', requireAdmin, async (_req, res, next) => {
  try {
    return res.json({ data: await readAnalytics() });
  } catch (error) {
    return next(error);
  }
});
router.get('/messages', requireAdmin, getMessages);
router.get('/profile', requireAdmin, getProfile);
router.put('/profile', sameOrigin, requireAdmin, putProfile);
router.get('/projects', requireAdmin, listAdminProjects);
router.post('/projects', sameOrigin, requireAdmin, saveProject);
router.put('/projects/:id', sameOrigin, requireAdmin, saveProject);
router.delete('/projects/:id', sameOrigin, requireAdmin, deleteProject);
router.get('/certificates', requireAdmin, listAdminCertificates);
router.post('/certificates', sameOrigin, requireAdmin, saveCertificate);
router.put('/certificates/:id', sameOrigin, requireAdmin, saveCertificate);
router.delete('/certificates/:id', sameOrigin, requireAdmin, deleteCertificate);
router.post('/assets/:key', sameOrigin, requireAdmin, rawUpload, express.raw({ type: () => true, limit: '8mb' }), uploadAsset);
router.delete('/assets/:key', sameOrigin, requireAdmin, deleteAsset);

export default router;
