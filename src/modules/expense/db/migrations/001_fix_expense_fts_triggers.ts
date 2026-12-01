import type { Transaction } from "@op-engineering/op-sqlite";

export const FIX_EXPENSE_FTS_TRIGGERS_VERSION = 1;
export const FIX_EXPENSE_FTS_TRIGGERS_NAME =
  "fix_expense_fts_triggers";

export async function fixExpenseFtsTriggers(tx: Transaction) {
  await tx.execute(`DROP TRIGGER IF EXISTS expenses_au;`);
  await tx.execute(`DROP TRIGGER IF EXISTS expenses_ad;`);

  await tx.execute(`
    CREATE TRIGGER expenses_au
    AFTER UPDATE ON expenses BEGIN
      INSERT INTO expenses_fts(
        expenses_fts,
        rowid,
        name,
        category,
        payment_method
      )
      VALUES (
        'delete',
        old.id,
        old.name,
        old.category,
        old.payment_method
      );

      INSERT INTO expenses_fts(
        rowid,
        name,
        category,
        payment_method
      )
      VALUES (
        new.id,
        new.name,
        new.category,
        new.payment_method
      );
    END;
  `);

  await tx.execute(`
    CREATE TRIGGER expenses_ad
    AFTER DELETE ON expenses BEGIN
      INSERT INTO expenses_fts(
        expenses_fts,
        rowid,
        name,
        category,
        payment_method
      )
      VALUES (
        'delete',
        old.id,
        old.name,
        old.category,
        old.payment_method
      );
    END;
  `);

  await tx.execute(`
    INSERT INTO expenses_fts(expenses_fts)
    VALUES ('rebuild');
  `);
}
