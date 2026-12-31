CREATE TABLE IF NOT EXISTS certificates (
  id TEXT PRIMARY KEY,
  title TEXT NOT NULL,
  title_am TEXT NOT NULL,
  issuer TEXT NOT NULL,
  issuer_am TEXT NOT NULL,
  description TEXT NOT NULL,
  description_am TEXT NOT NULL,
  issued_on DATE,
  credential_url TEXT,
  display_order INTEGER NOT NULL DEFAULT 0,
  published BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
