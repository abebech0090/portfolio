import { getPool } from '../config/database.js';

export async function readProfile() {
  const { rows } = await getPool().query(`
    SELECT profile,
      EXISTS (SELECT 1 FROM portfolio_assets WHERE asset_key = 'profile-photo') AS "photoAvailable",
      EXISTS (SELECT 1 FROM portfolio_assets WHERE asset_key = 'cv') AS "cvAvailable"
    FROM portfolio_profile
    WHERE id = TRUE
  `);
  if (!rows[0]) {
    const error = new Error('Portfolio profile has not been initialized.');
    error.code = 'PROFILE_NOT_CONFIGURED';
    throw error;
  }
  return {
    ...rows[0].profile,
    photoUrl: rows[0].photoAvailable ? '/api/assets/profile-photo' : null,
    cvUrl: rows[0].cvAvailable ? '/api/assets/cv' : null,
  };
}

export async function updateProfile(profile) {
  const { rows } = await getPool().query(`
    UPDATE portfolio_profile
    SET profile = $1::jsonb, updated_at = NOW()
    WHERE id = TRUE
    RETURNING profile
  `, [JSON.stringify(profile)]);
  if (!rows[0]) {
    const error = new Error('Portfolio profile has not been initialized.');
    error.code = 'PROFILE_NOT_CONFIGURED';
    throw error;
  }
  return rows[0].profile;
}
