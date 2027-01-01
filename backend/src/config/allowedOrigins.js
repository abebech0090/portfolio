const productionFrontendOrigin = 'https://portfolio-eta-lac-90wv0jy8fa.vercel.app';
const defaultOrigin = process.env.RENDER || process.env.NODE_ENV === 'production'
  ? productionFrontendOrigin
  : 'http://localhost:5173';
const configuredOrigins = (process.env.CORS_ORIGIN || '')
  .split(',')
  .map((origin) => origin.trim())
  .filter(Boolean);

export const allowedOrigins = [...new Set([defaultOrigin, ...configuredOrigins])];
