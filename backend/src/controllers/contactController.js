import { z } from 'zod';
import { createContactMessage } from '../services/contactService.js';

const contactSchema = z.object({
  name: z.string().trim().min(2).max(100),
  email: z.string().trim().email().max(254),
  subject: z.string().trim().min(2).max(150),
  message: z.string().trim().min(10).max(5000),
}).strict();

export async function postContactMessage(req, res, next) {
  const parsed = contactSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({
      error: {
        code: 'VALIDATION_ERROR',
        message: 'Please check the submitted contact details.',
        details: parsed.error.issues.map(({ path, message }) => ({
          field: path.join('.'),
          message,
        })),
      },
    });
  }

  try {
    const record = await createContactMessage(parsed.data);
    return res.status(201).json({
      data: { id: record.id, createdAt: record.createdAt },
    });
  } catch (error) {
    return next(error);
  }
}
