import { getPool } from '../config/database.js';

export async function createContactMessage({ name, email, subject, message }) {
  const { rows } = await getPool().query(`
    INSERT INTO contact_messages (name, email, subject, message)
    VALUES ($1, $2, $3, $4)
    RETURNING id, created_at AS "createdAt"
  `, [name, email, subject, message]);
  return rows[0];
}
