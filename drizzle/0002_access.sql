CREATE TABLE IF NOT EXISTS players (
  id TEXT PRIMARY KEY NOT NULL,
  login_hash TEXT UNIQUE NOT NULL,
  credential TEXT UNIQUE,
  public_key TEXT,
  counter INTEGER NOT NULL DEFAULT 0
);
CREATE TABLE IF NOT EXISTS sessions (
  digest TEXT PRIMARY KEY NOT NULL,
  player TEXT NOT NULL REFERENCES players(id),
  expires INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS by_expiry ON sessions (expires);
CREATE INDEX IF NOT EXISTS by_player ON sessions (player);
CREATE TABLE IF NOT EXISTS challenges (
  digest TEXT PRIMARY KEY NOT NULL,
  challenge TEXT NOT NULL,
  mode TEXT NOT NULL,
  origin TEXT NOT NULL,
  expires INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS by_deadline ON challenges (expires);
