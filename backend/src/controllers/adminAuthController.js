import bcrypt from 'bcryptjs';
import { z } from 'zod';

const credentialsSchema = z.object({
  email: z.string().trim().email().max(254),
  password: z.string().min(1).max(200),
}).strict();

export async function login(req, res, next) {
  const parsed = credentialsSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({
      error: { code: 'VALIDATION_ERROR', message: 'Enter valid admin credentials.' },
    });
  }

  try {
    const emailMatches = parsed.data.email.toLowerCase() === process.env.ADMIN_EMAIL.trim().toLowerCase();
    const passwordMatches = await bcrypt.compare(parsed.data.password, process.env.ADMIN_PASSWORD_HASH);
    if (!emailMatches || !passwordMatches) {
      return res.status(401).json({
        error: { code: 'INVALID_CREDENTIALS', message: 'Email or password is incorrect.' },
      });
    }

    await new Promise((resolve, reject) => {
      req.session.regenerate((error) => error ? reject(error) : resolve());
    });
    req.session.admin = true;
    await new Promise((resolve, reject) => {
      req.session.save((error) => error ? reject(error) : resolve());
    });
    return res.json({ data: { authenticated: true } });
  } catch (error) {
    return next(error);
  }
}

export function logout(req, res, next) {
  req.session.destroy((error) => {
    if (error) return next(error);
    res.clearCookie(process.env.NODE_ENV === 'production' ? '__Host-portfolio_admin' : 'portfolio_admin', {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: process.env.NODE_ENV === 'production' ? 'none' : 'strict',
      path: '/',
    });
    return res.status(204).end();
  });
}

export function getSession(_req, res) {
  return res.json({ data: { authenticated: true } });
}
