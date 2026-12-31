import { z } from 'zod';
import { getPool } from '../config/database.js';

const nullableUrl = z.union([
  z.literal(''),
  z.string().url().max(2048).refine((value) => /^https?:\/\//i.test(value)),
]).transform((value) => value || null);

const certificateSchema = z.object({
  id: z.string().regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/).max(100),
  title: z.string().trim().min(2).max(180),
  titleAm: z.string().trim().min(2).max(180),
  issuer: z.string().trim().min(2).max(150),
  issuerAm: z.string().trim().min(2).max(150),
  description: z.string().trim().max(1500),
  descriptionAm: z.string().trim().max(1500),
  issuedOn: z.union([z.literal(''), z.string().date()]).transform((value) => value || null),
  credentialUrl: nullableUrl,
  displayOrder: z.number().int().min(0).max(999),
  published: z.boolean(),
}).strict();

const certificateFields = `
  c.id, c.title, c.title_am AS "titleAm", c.issuer, c.issuer_am AS "issuerAm",
  c.description, c.description_am AS "descriptionAm", c.issued_on::text AS "issuedOn",
  c.credential_url AS "credentialUrl", c.display_order AS "displayOrder",
  c.published, (a.asset_key IS NOT NULL) AS "assetAvailable",
  a.content_type AS "assetContentType"
`;

export async function listPublicCertificates(_req, res, next) {
  try {
    const { rows } = await getPool().query(`
      SELECT ${certificateFields}
      FROM certificates c
      LEFT JOIN portfolio_assets a ON a.asset_key = 'certificate-' || c.id || '-asset'
      WHERE c.published = TRUE
      ORDER BY c.display_order ASC, c.created_at ASC
    `);
    return res.json({ data: rows });
  } catch (error) {
    return next(error);
  }
}

export async function listAdminCertificates(_req, res, next) {
  try {
    const { rows } = await getPool().query(`
      SELECT ${certificateFields}
      FROM certificates c
      LEFT JOIN portfolio_assets a ON a.asset_key = 'certificate-' || c.id || '-asset'
      ORDER BY c.display_order ASC, c.created_at ASC
    `);
    return res.json({ data: rows });
  } catch (error) {
    return next(error);
  }
}

export async function saveCertificate(req, res, next) {
  const parsed = certificateSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({
      error: {
        code: 'VALIDATION_ERROR',
        message: 'Please check the certificate fields.',
        details: parsed.error.issues.map(({ path, message }) => ({ field: path.join('.'), message })),
      },
    });
  }
  const certificate = parsed.data;
  if (req.method === 'PUT' && req.params.id !== certificate.id) {
    return res.status(400).json({
      error: { code: 'CERTIFICATE_ID_MISMATCH', message: 'Certificate ID in the path must match the submitted certificate.' },
    });
  }

  try {
    const { rows } = await getPool().query(`
      INSERT INTO certificates (
        id, title, title_am, issuer, issuer_am, description, description_am,
        issued_on, credential_url, display_order, published, updated_at
      )
      VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, NOW())
      ON CONFLICT (id) DO UPDATE SET
        title = EXCLUDED.title,
        title_am = EXCLUDED.title_am,
        issuer = EXCLUDED.issuer,
        issuer_am = EXCLUDED.issuer_am,
        description = EXCLUDED.description,
        description_am = EXCLUDED.description_am,
        issued_on = EXCLUDED.issued_on,
        credential_url = EXCLUDED.credential_url,
        display_order = EXCLUDED.display_order,
        published = EXCLUDED.published,
        updated_at = NOW()
      RETURNING id, title, title_am AS "titleAm", issuer, issuer_am AS "issuerAm",
        description, description_am AS "descriptionAm", issued_on::text AS "issuedOn",
        credential_url AS "credentialUrl", display_order AS "displayOrder", published
    `, [
      certificate.id, certificate.title, certificate.titleAm, certificate.issuer,
      certificate.issuerAm, certificate.description, certificate.descriptionAm,
      certificate.issuedOn, certificate.credentialUrl, certificate.displayOrder,
      certificate.published,
    ]);
    return res.status(200).json({ data: rows[0] });
  } catch (error) {
    return next(error);
  }
}

export async function deleteCertificate(req, res, next) {
  if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(req.params.id)) {
    return res.status(400).json({ error: { code: 'VALIDATION_ERROR', message: 'Certificate ID is invalid.' } });
  }
  let client;
  try {
    client = await getPool().connect();
    await client.query('BEGIN');
    const result = await client.query('DELETE FROM certificates WHERE id = $1', [req.params.id]);
    await client.query('DELETE FROM portfolio_assets WHERE asset_key = $1', [`certificate-${req.params.id}-asset`]);
    await client.query('COMMIT');
    if (!result.rowCount) {
      return res.status(404).json({ error: { code: 'CERTIFICATE_NOT_FOUND', message: 'Certificate not found.' } });
    }
    return res.status(204).end();
  } catch (error) {
    if (client) await client.query('ROLLBACK').catch(() => undefined);
    return next(error);
  } finally {
    client?.release();
  }
}
