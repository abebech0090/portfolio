import { getPool } from '../config/database.js';

export async function saveAsset({ key, fileName, contentType, data }) {
  await getPool().query(`
    INSERT INTO portfolio_assets (asset_key, file_name, content_type, data, updated_at)
    VALUES ($1, $2, $3, $4, NOW())
    ON CONFLICT (asset_key) DO UPDATE SET
      file_name = EXCLUDED.file_name,
      content_type = EXCLUDED.content_type,
      data = EXCLUDED.data,
      updated_at = NOW()
  `, [key, fileName, contentType, data]);
}

export async function readAsset(key) {
  const { rows } = await getPool().query(`
    SELECT file_name AS "fileName", content_type AS "contentType", data
    FROM portfolio_assets
    WHERE asset_key = $1
  `, [key]);
  return rows[0] || null;
}

export async function removeAsset(key) {
  await getPool().query('DELETE FROM portfolio_assets WHERE asset_key = $1', [key]);
}
