import { z } from 'zod';
import { readProfile } from '../services/profileService.js';
import { recordAnalyticsEvent } from '../services/analyticsService.js';
import { readAsset } from '../services/assetService.js';

const analyticsSchema = z.object({
  event: z.enum(['page_view', 'contact_click']),
  page: z.string().regex(/^\/[a-zA-Z0-9/_-]{0,100}$/),
}).strict();

export async function getPublicProfile(_req, res, next) {
  try {
    const profile = await readProfile();
    return res.json({ data: profile });
  } catch (error) {
    return next(error);
  }
}

export async function postAnalyticsEvent(req, res, next) {
  const parsed = analyticsSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({
      error: { code: 'VALIDATION_ERROR', message: 'The analytics event is invalid.' },
    });
  }
  try {
    await recordAnalyticsEvent(parsed.data.event, parsed.data.page);
    return res.status(204).end();
  } catch (error) {
    return next(error);
  }
}

export async function getPublicAsset(req, res, next) {
  const key = req.params.key;
  if (!/^(profile-photo|cv|project-[a-z0-9-]+-screenshot|certificate-[a-z0-9-]+-asset)$/.test(key)) {
    return res.status(404).json({ error: { code: 'ASSET_NOT_FOUND', message: 'Asset not found.' } });
  }

  try {
    const asset = await readAsset(key);
    if (!asset) {
      return res.status(404).json({ error: { code: 'ASSET_NOT_FOUND', message: 'Asset not found.' } });
    }
    res.set({
      'Content-Type': asset.contentType,
      'Content-Disposition': `${key === 'cv' || asset.contentType === 'application/pdf' ? 'attachment' : 'inline'}; filename="${asset.fileName.replace(/["\\\r\n]/g, '_')}"`,
      'Cache-Control': key === 'cv' ? 'no-store' : 'public, max-age=300, stale-while-revalidate=60',
      'Cross-Origin-Resource-Policy': 'cross-origin',
      'X-Content-Type-Options': 'nosniff',
    });
    return res.send(asset.data);
  } catch (error) {
    return next(error);
  }
}
