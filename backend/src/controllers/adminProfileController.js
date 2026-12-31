import { z } from 'zod';
import { readProfile, updateProfile } from '../services/profileService.js';

const localizedText = (max) => z.object({
  en: z.string().trim().min(1).max(max),
  am: z.string().trim().min(1).max(max),
}).strict();

const localizedList = z.object({
  en: z.array(z.string().trim().min(1).max(100)).min(1).max(20),
  am: z.array(z.string().trim().min(1).max(100)).min(1).max(20),
}).strict();

const profileSchema = z.object({
  name: z.string().trim().min(2).max(100),
  title: z.string().trim().min(2).max(100),
  email: z.string().trim().email().max(254),
  phone: z.string().trim().min(5).max(32),
  gpa: z.string().trim().min(1).max(12),
  university: localizedText(150),
  degree: localizedText(180),
  location: localizedText(100),
  aboutIntro: localizedText(1200),
  aboutBody: localizedText(2000),
  skills: localizedList,
  interests: localizedList,
}).strict();

export async function getProfile(_req, res, next) {
  try {
    return res.json({ data: await readProfile() });
  } catch (error) {
    return next(error);
  }
}

export async function putProfile(req, res, next) {
  const parsed = profileSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({
      error: {
        code: 'VALIDATION_ERROR',
        message: 'Please check the profile fields.',
        details: parsed.error.issues.map(({ path, message }) => ({ field: path.join('.'), message })),
      },
    });
  }
  try {
    await updateProfile(parsed.data);
    return res.json({ data: await readProfile() });
  } catch (error) {
    return next(error);
  }
}
