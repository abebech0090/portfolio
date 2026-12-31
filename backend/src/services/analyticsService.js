import { getPool } from '../config/database.js';

export async function recordAnalyticsEvent(eventType, pagePath) {
  await getPool().query(`
    INSERT INTO analytics_daily (day, event_type, page_path, hits)
    VALUES ((NOW() AT TIME ZONE 'Africa/Addis_Ababa')::date, $1, $2, 1)
    ON CONFLICT (day, event_type, page_path)
    DO UPDATE SET hits = analytics_daily.hits + 1
  `, [eventType, pagePath]);
}

export async function readAnalytics() {
  const pool = getPool();
  const [totalResult, dailyResult] = await Promise.all([
    pool.query(`
      SELECT event_type AS "eventType", SUM(hits) AS hits
      FROM analytics_daily
      GROUP BY event_type
    `),
    pool.query(`
      SELECT day::text AS day, event_type AS "eventType", page_path AS "pagePath", hits
      FROM analytics_daily
      WHERE day >= ((NOW() AT TIME ZONE 'Africa/Addis_Ababa')::date - 29)
      ORDER BY day ASC
    `),
  ]);
  const totals = totalResult.rows.reduce((result, row) => {
    result[row.eventType] = Number(row.hits);
    return result;
  }, { page_view: 0, contact_click: 0 });

  return { totals, daily: dailyResult.rows };
}
