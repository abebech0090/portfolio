import { getPool } from '../config/database.js';

const projectFields = `
  id,
  title,
  title_am AS "titleAm",
  description,
  description_am AS "descriptionAm",
  project_type AS "projectType",
  project_type_am AS "projectTypeAm",
  technologies,
  github_url AS "githubUrl",
  live_url AS "liveUrl",
  theme,
  display_order AS "displayOrder",
  EXISTS (SELECT 1 FROM portfolio_assets a WHERE a.asset_key = 'project-' || projects.id || '-screenshot') AS "imageAvailable"
`;

export async function listProjects() {
  const { rows } = await getPool().query(`
    SELECT ${projectFields}
    FROM projects
    WHERE published = TRUE
    ORDER BY display_order ASC, created_at ASC
  `);
  return rows;
}

export async function findProjectById(id) {
  const { rows } = await getPool().query(`
    SELECT ${projectFields}
    FROM projects
    WHERE id = $1 AND published = TRUE
    LIMIT 1
  `, [id]);
  return rows[0] || null;
}
