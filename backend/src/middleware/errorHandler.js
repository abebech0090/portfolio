export function errorHandler(error, _req, res, _next) {
  if (error.code === 'CORS_ORIGIN_DENIED') {
    return res.status(403).json({
      error: { code: error.code, message: 'This origin is not allowed.' },
    });
  }

  if (error.type === 'entity.too.large') {
    return res.status(413).json({
      error: { code: 'PAYLOAD_TOO_LARGE', message: 'Request body exceeds the allowed size.' },
    });
  }

  if (error instanceof SyntaxError && 'body' in error) {
    return res.status(400).json({
      error: { code: 'INVALID_JSON', message: 'Request body must be valid JSON.' },
    });
  }

  const databaseError = error.code === 'DATABASE_NOT_CONFIGURED' || error.code?.startsWith('08') || error.code?.startsWith('23') || error.code?.startsWith('42');
  console.error('Request failed:', _req.method, _req.route?.path || 'unmatched route', error.code || error.name);

  if (databaseError || error.code) {
    return res.status(503).json({
      error: {
        code: error.code === 'DATABASE_NOT_CONFIGURED' ? error.code : 'SERVICE_UNAVAILABLE',
        message: error.code === 'DATABASE_NOT_CONFIGURED' ? 'Database is not configured.' : 'The service is temporarily unavailable.',
      },
    });
  }

  return res.status(500).json({
    error: { code: 'INTERNAL_SERVER_ERROR', message: 'An unexpected error occurred.' },
  });
}
