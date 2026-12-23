/**
 * Kâmûs — Gelecekteki cihaz derlemeleri (expo-sqlite + FTS5) için şema ve sorgu yardımcıları.
 *
 * 3.000–5.000 kelimede bellek içi ön-hesaplanmış arama indeksi (< 5 ms) yeterlidir.
 * Topluluk katkıları 50.000+ kelimeye ulaştığında AsyncStorage delta katmanı yerine
 * `expo-sqlite` + FTS5 tam metin dizini bu şemayla doğrudan devreye alınabilir.
 */

export const KAMUS_SQLITE_SCHEMA_VERSION = 1;

export const CREATE_TABLES_SQL = `
CREATE TABLE IF NOT EXISTS entries (
  id TEXT PRIMARY KEY NOT NULL,
  arabic TEXT NOT NULL,
  arabic_plain TEXT NOT NULL,
  translit TEXT NOT NULL DEFAULT '',
  root TEXT NOT NULL DEFAULT '—',
  pos TEXT NOT NULL CHECK (pos IN ('İsim', 'Fiil', 'Harf', 'Bilmiyorum')),
  dialect TEXT NOT NULL CHECK (dialect IN ('Fasih', 'Mısır', 'Şam', 'Körfez', 'Mağrip')),
  primary_meaning TEXT NOT NULL,
  votes INTEGER NOT NULL DEFAULT 0,
  verified INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_entries_dialect ON entries(dialect);
CREATE INDEX IF NOT EXISTS idx_entries_pos ON entries(pos);
CREATE INDEX IF NOT EXISTS idx_entries_votes ON entries(verified DESC, votes DESC);

CREATE TABLE IF NOT EXISTS meanings (
  id TEXT PRIMARY KEY NOT NULL,
  entry_id TEXT NOT NULL REFERENCES entries(id) ON DELETE CASCADE,
  text TEXT NOT NULL,
  note TEXT,
  author TEXT NOT NULL,
  votes INTEGER NOT NULL DEFAULT 0,
  user_vote INTEGER NOT NULL DEFAULT 0,
  verified INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS examples (
  id TEXT PRIMARY KEY NOT NULL,
  entry_id TEXT NOT NULL REFERENCES entries(id) ON DELETE CASCADE,
  arabic TEXT NOT NULL,
  turkish TEXT NOT NULL,
  context TEXT NOT NULL,
  author TEXT NOT NULL,
  votes INTEGER NOT NULL DEFAULT 0,
  user_vote INTEGER NOT NULL DEFAULT 0
);

CREATE TABLE IF NOT EXISTS comments (
  id TEXT PRIMARY KEY NOT NULL,
  entry_id TEXT NOT NULL REFERENCES entries(id) ON DELETE CASCADE,
  author TEXT NOT NULL,
  text TEXT NOT NULL,
  created_at TEXT NOT NULL
);

-- Harekeden arındırılmış hızlı tam metin dizini (FTS5)
CREATE VIRTUAL TABLE IF NOT EXISTS entries_fts USING fts5(
  entry_id UNINDEXED,
  arabic_plain,
  translit_norm,
  root_norm,
  meanings_norm,
  tokenize = 'unicode61 remove_diacritics 2'
);
`;

export const SEARCH_FTS_SQL = `
SELECT e.*
FROM entries_fts f
JOIN entries e ON e.id = f.entry_id
WHERE entries_fts MATCH ?
  AND (e.dialect = 'Fasih' OR e.dialect IN (/* indirilen lehçeler */))
ORDER BY e.verified DESC, e.votes DESC
LIMIT ? OFFSET ?;
`;

/**
 * Kullanıcı girdisini güvenli FTS5 önek sorgusuna dönüştürür.
 * Örnek: "kitab" -> '"kitab"*'
 */
export function buildFtsPrefixQuery(normalizedQuery: string): string {
  const tokens = normalizedQuery
    .split(/\s+/)
    .map((t) => t.replace(/["*^():-]/g, '').trim())
    .filter(Boolean);
  if (tokens.length === 0) return '';
  return tokens.map((t) => `"${t}"*`).join(' AND ');
}
