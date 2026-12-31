import { z } from 'zod';
import { getPool } from '../config/database.js';
import { readAnalytics } from '../services/analyticsService.js';
import { readAsset, removeAsset, saveAsset } from '../services/assetService.js';

export async function getDashboard(_req, res, next) {
  try {
    const [analytics, messages, projects] = await Promise.all([
      readAnalytics(),
      getPool().query('SELECT COUNT(*)::int AS total FROM contact_messages'),
      getPool().query('SELECT COUNT(*)::int AS total FROM projects WHERE published = TRUE'),
    ]);
    return res.json({
      data: {
        analytics,
        totalMessages: messages.rows[0].total,
        publishedProjects: projects.rows[0].total,
      },
    });
  } catch (error) {
    return next(error);
  }
}

export async function getMessages(_req, res, next) {
  try {
    const { rows } = await getPool().query(`
      SELECT id, name, email, subject, message, created_at AS "createdAt"
      FROM contact_messages
      ORDER BY created_at DESC
      LIMIT 200
    `);
    return res.json({ data: rows });
  } catch (error) {
    return next(error);
  }
}

const uploadRateLimit = 8 * 1024 * 1024;
const allowedTypes = new Set(['image/jpeg', 'image/png', 'image/webp', 'application/pdf']);
const uploadNameSchema = z.string().trim().min(1).max(255);

function isAllowedFile(key, contentType, data) {
  if (!allowedTypes.has(contentType)) return false;
  if (key === 'cv') return contentType === 'application/pdf' && data.subarray(0, 5).toString() === '%PDF-';
  if (contentType === 'application/pdf') return key.startsWith('certificate-') && data.subarray(0, 5).toString() === '%PDF-';
  if (contentType === 'image/png') return data.subarray(0, 8).equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]));
  if (contentType === 'image/jpeg') return data[0] === 0xff && data[1] === 0xd8 && data[2] === 0xff;
  if (contentType === 'image/webp') return data.subarray(0, 4).toString() === 'RIFF' && data.subarray(8, 12).toString() === 'WEBP';
  return false;
}

export async function uploadAsset(req, res, next) {
  const { key } = req.params;
  if (!/^(profile-photo|cv|project-[a-z0-9-]+-screenshot|certificate-[a-z0-9-]+-asset)$/.test(key)) {
    return res.status(400).json({ error: { code: 'VALIDATION_ERROR', message: 'Asset key is invalid.' } });
  }
  if (!Buffer.isBuffer(req.body) || req.body.length === 0 || req.body.length > uploadRateLimit) {
    return res.status(400).json({ error: { code: 'INVALID_UPLOAD', message: 'Upload must be a non-empty file under 8 MB.' } });
  }

  const contentType = req.get('content-type')?.split(';')[0].trim().toLowerCase();
  const name = uploadNameSchema.safeParse(req.get('x-file-name') || (key === 'cv' ? 'cv.pdf' : 'image'));
  if (!name.success || !isAllowedFile(key, contentType, req.body)) {
    return res.status(400).json({
      error: { code: 'INVALID_UPLOAD', message: 'Upload a valid JPEG, PNG, WebP image, or PDF CV.' },
    });
  }

  try {
    await saveAsset({
      key,
      fileName: name.data.replace(/[^\w.-]/g, '_'),
      contentType,
      data: req.body,
    });
    return res.json({ data: { key, url: `/api/assets/${key}` } });
  } catch (error) {
    return next(error);
  }
}

export async function deleteAsset(req, res, next) {
  const { key } = req.params;
  if (!/^(profile-photo|cv|project-[a-z0-9-]+-screenshot|certificate-[a-z0-9-]+-asset)$/.test(key)) {
    return res.status(400).json({ error: { code: 'VALIDATION_ERROR', message: 'Asset key is invalid.' } });
  }
  try {
    const existing = await readAsset(key);
    if (!existing) {
      return res.status(404).json({ error: { code: 'ASSET_NOT_FOUND', message: 'Asset not found.' } });
    }
    await removeAsset(key);
    return res.status(204).end();
  } catch (error) {
    return next(error);
  }
}
