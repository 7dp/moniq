import { open } from "@op-engineering/op-sqlite";
import { Storage } from "@op-engineering/op-sqlite";

export const MAIN_DB_NAME = "mainDb.sqlite";

export const db = open({
  name: MAIN_DB_NAME,
});

export const storage = new Storage({});

export async function initExpenses() {
  await db.execute(`
    CREATE TABLE IF NOT EXISTS expenses (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      amount INTEGER NOT NULL,
      date TEXT NOT NULL,
      type TEXT NOT NULL,
      category TEXT NOT NULL,
      payment_method TEXT NOT NULL
    )
  `);
}
