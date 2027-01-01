export function adminConfigurationReady(_req, res, next) {
  if (!process.env.ADMIN_EMAIL || !process.env.ADMIN_PASSWORD_HASH || !process.env.SESSION_SECRET || !process.env.DATABASE_URL) {
    return res.status(503).json({
      error: { code: 'ADMIN_NOT_CONFIGURED', message: 'Admin authentication is not configured.' },
    });
  }
  return next();
}

export function requireAdmin(req, res, next) {
  if (req.session?.admin === true) return next();
  return res.status(401).json({
    error: { code: 'UNAUTHENTICATED', message: 'Please sign in to access this resource.' },
  });
}

export function requireSameOrigin(configuredOrigins) {
  return (req, res, next) => {
    const origin = req.get('origin');
    if (!origin || !configuredOrigins.includes(origin)) {
      console.warn('Admin request rejected: CSRF_ORIGIN_DENIED');
      return res.status(403).json({
        error: { code: 'CSRF_ORIGIN_DENIED', message: 'This request origin is not allowed.' },
      });
    }
    return next();
  };
}
