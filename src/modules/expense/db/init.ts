import { db } from "@/app/db";
import { migrateExpenses } from "./migrate";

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
      INSERT INTO expenses_fts(
        expenses_fts,
        rowid,
        name,
        category,
        payment_method
      )
      VALUES ('delete', old.id, old.name, old.category, old.payment_method);

      INSERT INTO expenses_fts(rowid, name, category, payment_method)
      VALUES (new.id, new.name, new.category, new.payment_method);
    END;
    `
  );

  await db.execute(
    `
    CREATE TRIGGER IF NOT EXISTS expenses_ad
    AFTER DELETE ON expenses BEGIN
      INSERT INTO expenses_fts(
        expenses_fts,
        rowid,
        name,
        category,
        payment_method
      )
      VALUES ('delete', old.id, old.name, old.category, old.payment_method);
    END;
    `
  );

  await migrateExpenses();
}
