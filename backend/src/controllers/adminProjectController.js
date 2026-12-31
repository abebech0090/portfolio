import { z } from 'zod';
import { getPool } from '../config/database.js';

const nullableUrl = z.union([
  z.literal(''),
  z.string().url().max(2048).refine((value) => /^https?:\/\//i.test(value)),
]).transform((value) => value || null);

const projectSchema = z.object({
  id: z.string().regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/).max(100),
  title: z.string().trim().min(2).max(180),
  titleAm: z.string().trim().min(2).max(180),
  description: z.string().trim().min(10).max(2500),
  descriptionAm: z.string().trim().min(10).max(2500),
  projectType: z.string().trim().min(2).max(100),
  projectTypeAm: z.string().trim().min(2).max(100),
  technologies: z.array(z.string().trim().min(1).max(50)).min(1).max(20),
  githubUrl: nullableUrl,
  liveUrl: nullableUrl,
  theme: z.enum(['violet', 'blue']),
  displayOrder: z.number().int().min(0).max(999),
  published: z.boolean(),
}).strict();

export async function listAdminProjects(_req, res, next) {
  try {
    const { rows } = await getPool().query(`
      SELECT id, title, title_am AS "titleAm", description, description_am AS "descriptionAm",
        project_type AS "projectType", project_type_am AS "projectTypeAm", technologies,
        github_url AS "githubUrl", live_url AS "liveUrl", theme,
        display_order AS "displayOrder", published,
        EXISTS (SELECT 1 FROM portfolio_assets a WHERE a.asset_key = 'project-' || projects.id || '-screenshot') AS "imageAvailable"
      FROM projects
      ORDER BY display_order ASC, created_at ASC
    `);
    return res.json({ data: rows });
  } catch (error) {
    return next(error);
  }
}

export async function saveProject(req, res, next) {
  const parsed = projectSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({
      error: {
        code: 'VALIDATION_ERROR',
        message: 'Please check the project fields.',
        details: parsed.error.issues.map(({ path, message }) => ({ field: path.join('.'), message })),
      },
    });
  }

  const project = parsed.data;
  if (req.method === 'PUT' && req.params.id !== project.id) {
    return res.status(400).json({
      error: { code: 'PROJECT_ID_MISMATCH', message: 'Project ID in the path must match the submitted project.' },
    });
  }
  try {
    const { rows } = await getPool().query(`
      INSERT INTO projects (
        id, title, title_am, description, description_am, project_type, project_type_am,
        technologies, github_url, live_url, theme, display_order, published, updated_at
      )
      VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, NOW())
      ON CONFLICT (id) DO UPDATE SET
        title = EXCLUDED.title,
        title_am = EXCLUDED.title_am,
        description = EXCLUDED.description,
        description_am = EXCLUDED.description_am,
        project_type = EXCLUDED.project_type,
        project_type_am = EXCLUDED.project_type_am,
        technologies = EXCLUDED.technologies,
        github_url = EXCLUDED.github_url,
        live_url = EXCLUDED.live_url,
        theme = EXCLUDED.theme,
        display_order = EXCLUDED.display_order,
        published = EXCLUDED.published,
        updated_at = NOW()
      RETURNING id, title, title_am AS "titleAm", description, description_am AS "descriptionAm",
        project_type AS "projectType", project_type_am AS "projectTypeAm", technologies,
        github_url AS "githubUrl", live_url AS "liveUrl", theme,
        display_order AS "displayOrder", published
    `, [
      project.id, project.title, project.titleAm, project.description, project.descriptionAm,
      project.projectType, project.projectTypeAm, project.technologies, project.githubUrl,
      project.liveUrl, project.theme, project.displayOrder, project.published,
    ]);
    return res.status(200).json({ data: rows[0] });
  } catch (error) {
    return next(error);
  }
}

export async function deleteProject(req, res, next) {
  if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(req.params.id)) {
    return res.status(400).json({ error: { code: 'VALIDATION_ERROR', message: 'Project ID is invalid.' } });
  }
  try {
    const pool = getPool();
    const client = await pool.connect();
    let result;
    try {
      await client.query('BEGIN');
      result = await client.query('DELETE FROM projects WHERE id = $1', [req.params.id]);
      await client.query('DELETE FROM portfolio_assets WHERE asset_key = $1', [`project-${req.params.id}-screenshot`]);
      await client.query('COMMIT');
    } catch (error) {
      await client.query('ROLLBACK');
      throw error;
    } finally {
      client.release();
    }
    if (!result.rowCount) {
      return res.status(404).json({ error: { code: 'PROJECT_NOT_FOUND', message: 'Project not found.' } });
    }
    return res.status(204).end();
  } catch (error) {
    return next(error);
  }
}
