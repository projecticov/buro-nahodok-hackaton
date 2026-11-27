CREATE TABLE IF NOT EXISTS content_packs (
  pack_id TEXT PRIMARY KEY,
  title TEXT NOT NULL,
  version TEXT NOT NULL,
  language TEXT NOT NULL DEFAULT 'ru',
  lesson_count INTEGER NOT NULL DEFAULT 0,
  published INTEGER NOT NULL DEFAULT 0,
  updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE TABLE IF NOT EXISTS content_items (
  item_id TEXT PRIMARY KEY,
  pack_id TEXT NOT NULL REFERENCES content_packs(pack_id),
  lesson_id TEXT NOT NULL,
  item_type TEXT NOT NULL,
  payload_json TEXT NOT NULL,
  sort_order INTEGER NOT NULL DEFAULT 0
);
CREATE INDEX IF NOT EXISTS idx_content_items_pack_lesson ON content_items(pack_id, lesson_id, sort_order);
INSERT OR IGNORE INTO content_packs(pack_id,title,version,language,lesson_count,published)
VALUES ('ru-core','Детектив смыслов · Стартовый архив','1.0.0','ru',3,1);
