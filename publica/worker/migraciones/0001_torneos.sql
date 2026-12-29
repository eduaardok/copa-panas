CREATE TABLE torneos (
  id TEXT PRIMARY KEY,
  secreto_hash TEXT NOT NULL,
  datos TEXT NOT NULL,
  revision INTEGER NOT NULL,
  creado INTEGER NOT NULL,
  usado INTEGER NOT NULL
) WITHOUT ROWID;
CREATE INDEX torneos_usado ON torneos (usado);
