import { db } from "@/app/db";

const FTS_REBUILD_METADATA_KEY = "expenses_fts_rebuilt";

export async function initExpenses() {
  // table utama
  await db.execute(`
    CREATE TABLE IF NOT EXISTS expenses (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      amount INTEGER NOT NULL,
      date TEXT NOT NULL,
      type TEXT NOT NULL,
      category TEXT NOT NULL,
      payment_method TEXT NOT NULL
    );
  `);

  await db.execute(`
    CREATE INDEX IF NOT EXISTS idx_expenses_date_desc
    ON expenses(date DESC);
  `);

  await db.execute(`
    CREATE TABLE IF NOT EXISTS app_metadata (
      key TEXT PRIMARY KEY,
      value TEXT NOT NULL
    );
  `);

  // FTS table (content-linked)
  await db.execute(`
    CREATE VIRTUAL TABLE IF NOT EXISTS expenses_fts
    USING fts5(
      name,
      category,
      payment_method,
      content='expenses',
      content_rowid='id'
    );
  `);

  // trigger sync
  await db.execute(`
    CREATE TRIGGER IF NOT EXISTS expenses_ai
    AFTER INSERT ON expenses BEGIN
      INSERT INTO expenses_fts(rowid, name, category, payment_method)
      VALUES (new.id, new.name, new.category, new.payment_method);
    END;
  `);

  await db.execute(
    `
    CREATE TRIGGER IF NOT EXISTS expenses_au
    AFTER UPDATE ON expenses BEGIN
      UPDATE expenses_fts
      SET
        name = new.name,
        category = new.category,
        payment_method = new.payment_method
      WHERE rowid = new.id;
    END;
    `
  );

  await db.execute(
    `
    CREATE TRIGGER IF NOT EXISTS expenses_ad
    AFTER DELETE ON expenses BEGIN
      DELETE FROM expenses_fts WHERE rowid = old.id;
    END;
    `
  );

  const rebuildState = await db.execute(
    `SELECT value FROM app_metadata WHERE key = ?`,
    [FTS_REBUILD_METADATA_KEY]
  );

  if (!rebuildState.rows[0]) {
    await db.execute(`
      INSERT INTO expenses_fts(expenses_fts) VALUES ('rebuild');
    `);
    await db.execute(
      `INSERT OR REPLACE INTO app_metadata (key, value) VALUES (?, ?)`,
      [FTS_REBUILD_METADATA_KEY, "true"]
    );
  }
}
