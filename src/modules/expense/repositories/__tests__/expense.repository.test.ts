import type { DB, Transaction } from "@op-engineering/op-sqlite";
import type { Expense } from "../../domain";
import { SqliteExpenseRepository } from "../expense.repository.impl";

describe("SqliteExpenseRepository", () => {
  describe("writing expenses", () => {
    it("create inserts an expense and stores paymentMethod in the payment_method column", async () => {
      // Arrange
      const txExecute = jest.fn();
      const transaction = jest.fn(
        async (callback: (tx: Transaction) => Promise<void>) => {
          await callback({ execute: txExecute } as unknown as Transaction);
        },
      );
      const mockDb = {
        transaction,
      } as unknown as DB;

      const repository = new SqliteExpenseRepository(mockDb);

      const mockExpense: Omit<Expense, "id"> = {
        name: "Kopi",
        amount: 25000,
        date: "2026-01-01",
        type: "expense",
        category: "Makan/minum",
        paymentMethod: "Cash",
      };

      // Act
      await repository.create(mockExpense);

      // Assert
      expect(transaction).toHaveBeenCalledTimes(1);
      expect(txExecute).toHaveBeenCalledWith(
        expect.stringContaining("INSERT INTO expenses"),
        ["Kopi", 25000, "2026-01-01", "expense", "Makan/minum", "Cash"],
      );
    });

    it("create throws CREATE_FAILED when the database transaction fails", async () => {
      // Arrange
      const error = new Error("Database locked");
      const transaction = jest.fn().mockRejectedValue(error);
      const mockDb = { transaction } as unknown as DB;

      const repository = new SqliteExpenseRepository(mockDb);

      const mockExpense: Omit<Expense, "id"> = {
        name: "Kopi",
        amount: 25000,
        date: "2026-01-01",
        type: "expense",
        category: "Makan/minum",
        paymentMethod: "Cash",
      };

      // Act + Assert
      await expect(repository.create(mockExpense)).rejects.toMatchObject({
        code: "CREATE_FAILED",
        cause: error,
      });
    });

    it("update writes the new name, amount, and date for the matching expense id", async () => {
      // Arrange
      const txExecute = jest.fn();
      const transaction = jest.fn(
        async (callback: (tx: Transaction) => Promise<void>) => {
          await callback({ execute: txExecute } as unknown as Transaction);
        },
      );
      const mockDb = { transaction } as unknown as DB;
      const repository = new SqliteExpenseRepository(mockDb);

      const updatedExpense: Expense = {
        id: 42,
        name: "Kopi",
        amount: 25000,
        date: "2026-01-01",
        type: "expense",
        category: "Makan/minum",
        paymentMethod: "Cash",
      };

      // Act
      await repository.update(updatedExpense);

      // Assert
      expect(transaction).toHaveBeenCalledTimes(1);
      expect(txExecute).toHaveBeenCalledWith(
        expect.stringContaining("UPDATE expenses"),
        ["Kopi", 25000, "2026-01-01", 42],
      );
    });

    it("update throws UPDATE_FAILED when the database transaction fails", async () => {
      // Arrange
      const error = new Error("Database locked");
      const transaction = jest.fn().mockRejectedValue(error);
      const mockDb = { transaction } as unknown as DB;

      const repository = new SqliteExpenseRepository(mockDb);

      const updatedExpense: Expense = {
        id: 42,
        name: "Kopi",
        amount: 25000,
        date: "2026-01-01",
        type: "expense",
        category: "Makan/minum",
        paymentMethod: "Cash",
      };

      // Act + Assert
      await expect(repository.update(updatedExpense)).rejects.toMatchObject({
        code: "UPDATE_FAILED",
        cause: error,
      });
    });

    it("remove deletes the expense with the given id", async () => {
      // Arrange
      const txExecute = jest.fn();
      const transaction = jest.fn(
        async (callback: (tx: Transaction) => Promise<void>) => {
          await callback({ execute: txExecute } as unknown as Transaction);
        },
      );
      const mockDb = { transaction } as unknown as DB;
      const repository = new SqliteExpenseRepository(mockDb);

      const mockExpense: Expense = {
        id: 42,
        name: "Kopi",
        amount: 25000,
        date: "2026-01-01",
        type: "expense",
        category: "Makan/minum",
        paymentMethod: "Cash",
      };

      // Act
      await repository.remove(mockExpense);

      // Assert
      expect(transaction).toHaveBeenCalledTimes(1);
      expect(txExecute).toHaveBeenCalledWith(
        expect.stringContaining("DELETE FROM expenses"),
        [42],
      );
    });

    it("remove throws REMOVE_FAILED when the database transaction fails", async () => {
      // Arrange
      const error = new Error("Database locked");
      const transaction = jest.fn().mockRejectedValue(error);
      const mockDb = { transaction } as unknown as DB;

      const repository = new SqliteExpenseRepository(mockDb);

      const updatedExpense: Expense = {
        id: 42,
        name: "Kopi",
        amount: 25000,
        date: "2026-01-01",
        type: "expense",
        category: "Makan/minum",
        paymentMethod: "Cash",
      };

      // Act + Assert
      await expect(repository.remove(updatedExpense)).rejects.toMatchObject({
        code: "REMOVE_FAILED",
        cause: error,
      });
    });

    it.each(["append", "replaceAll"] as const)(
      "%s preserves the database error as IMPORT_FAILED",
      async (method) => {
        const cause = new Error("database locked");
        const transaction = jest.fn().mockRejectedValue(cause);
        const repository = new SqliteExpenseRepository({
          transaction,
        } as unknown as DB);
        const expense: Expense = {
          id: 42,
          name: "Kopi",
          amount: 25000,
          date: "2026-01-01",
          type: "expense",
          category: "Makan/minum",
          paymentMethod: "Cash",
        };

        await expect(repository[method]([expense])).rejects.toMatchObject({
          code: "IMPORT_FAILED",
          cause,
        });
      },
    );
  });

  describe("reading expenses", () => {
    const range = { start: "2026-01-01", end: "2026-01-31" };
    const row = {
      id: 1,
      name: "Kopi",
      amount: 25000,
      date: "2026-01-02",
      type: "expense",
      category: "Makan/minum",
      payment_method: "Cash",
    };

    it("getAll maps exported rows and requests stable ordering", async () => {
      const execute = jest.fn().mockResolvedValue({ rows: [row] });
      const repository = new SqliteExpenseRepository({
        execute,
      } as unknown as DB);

      expect(await repository.getAll()).toEqual([
        {
          id: 1,
          name: "Kopi",
          amount: 25000,
          date: "2026-01-02",
          type: "expense",
          category: "Makan/minum",
          paymentMethod: "Cash",
        },
      ]);
      expect(execute).toHaveBeenCalledWith(
        "SELECT * FROM expenses ORDER BY date ASC, id ASC",
      );
    });

    it("count returns the SQLite count as a number", async () => {
      const execute = jest.fn().mockResolvedValue({ rows: [{ count: "3" }] });
      const repository = new SqliteExpenseRepository({
        execute,
      } as unknown as DB);

      expect(await repository.count()).toBe(3);
    });

    it.each(["getAll", "count"] as const)(
      "%s translates database failures",
      async (method) => {
        const cause = new Error("database locked");
        const execute = jest.fn().mockRejectedValue(cause);
        const repository = new SqliteExpenseRepository({
          execute,
        } as unknown as DB);

        await expect(repository[method]()).rejects.toMatchObject({
          code: "READ_FAILED",
          cause,
        });
      },
    );

    it.each([
      { rows: [{ total: "45000" }], expected: 45000 },
      { rows: [], expected: 0 },
    ])(
      "getTotalSpendingByDateRange returns $expected for $rows",
      async ({ rows, expected }) => {
        // Arrange
        const execute = jest.fn().mockResolvedValue({ rows });
        const repository = new SqliteExpenseRepository({
          execute,
        } as unknown as DB);
        // Act
        const total = await repository.getTotalSpendingByDateRange(range);
        // Assert
        expect(total).toBe(expected);
        expect(execute).toHaveBeenCalledWith(
          expect.stringContaining("SUM(amount)"),
          [range.start, range.end],
        );
      },
    );

    it("getExpensesByDateRange maps SQLite column names to domain fields", async () => {
      // Arrange
      const execute = jest.fn().mockResolvedValue({ rows: [row] });
      const repository = new SqliteExpenseRepository({
        execute,
      } as unknown as DB);
      // Act
      const result = await repository.getExpensesByDateRange(range);
      // Assert
      expect(execute).toHaveBeenCalledWith(
        expect.stringContaining("ORDER BY date DESC"),
        [range.start, range.end],
      );
      expect(result).toEqual([
        {
          id: 1,
          name: "Kopi",
          amount: 25000,
          date: "2026-01-02",
          type: "expense",
          category: "Makan/minum",
          paymentMethod: "Cash",
        },
      ]);
    });

    it("search skips SQLite for a blank query", async () => {
      // Arrange
      const execute = jest.fn();
      const repository = new SqliteExpenseRepository({
        execute,
      } as unknown as DB);
      // Act
      const result = await repository.search(range, "   ");
      // Assert
      expect(result).toEqual([]);
      expect(execute).not.toHaveBeenCalled();
    });

    it("search sends an FTS query and maps matching rows", async () => {
      // Arrange
      const execute = jest.fn().mockResolvedValue({ rows: [row] });
      const repository = new SqliteExpenseRepository({
        execute,
      } as unknown as DB);
      // Act
      const result = await repository.search(range, "kopi susu");
      // Assert
      expect(execute).toHaveBeenCalledWith(
        expect.stringContaining("expenses_fts MATCH ?"),
        ["kopi* AND susu*", range.start, range.end],
      );
      expect(result[0]).toMatchObject({ name: "Kopi", paymentMethod: "Cash" });
    });

    it.each(["getExpensesByDateRange", "search"] as const)(
      "%s translates database failures",
      async (method) => {
        // Arrange
        const error = new Error("database locked");
        const execute = jest.fn().mockRejectedValue(error);
        const repository = new SqliteExpenseRepository({
          execute,
        } as unknown as DB);
        // Act + Assert
        const operation =
          method === "search"
            ? repository.search(range, "kopi")
            : repository.getExpensesByDateRange(range);
        await expect(operation).rejects.toMatchObject({
          code: method === "search" ? "SEARCH_FAILED" : "READ_FAILED",
          cause: error,
        });
      },
    );
  });

  describe("watching expenses", () => {
    const range = { start: "2026-01-01", end: "2026-01-31" };

    it("maps changed rows and returns the unsubscribe function", () => {
      // Arrange
      const unsubscribe = jest.fn();
      const reactiveExecute = jest.fn().mockReturnValue(unsubscribe);
      const repository = new SqliteExpenseRepository({
        reactiveExecute,
      } as unknown as DB);
      const onChange = jest.fn();
      // Act
      const result = repository.watchExpensesByDateRange(range, onChange);
      const config = reactiveExecute.mock.calls[0][0];
      config.callback({
        rows: [
          {
            id: 1,
            name: "Kopi",
            amount: 25000,
            date: "2026-01-02",
            type: "expense",
            category: "Makan/minum",
            payment_method: "Cash",
          },
        ],
      });
      // Assert
      expect(result).toBe(unsubscribe);
      expect(config).toMatchObject({
        fireOn: [{ table: "expenses" }],
        arguments: [range.start, range.end],
      });
      expect(onChange).toHaveBeenCalledWith([
        {
          id: 1,
          name: "Kopi",
          amount: 25000,
          date: "2026-01-02",
          type: "expense",
          category: "Makan/minum",
          paymentMethod: "Cash",
        },
      ]);
    });

    it.each([
      { rows: [{ total: "45000" }], expected: 45000 },
      { rows: [], expected: 0 },
    ])(
      "emits total $expected from watchTotalSpendingByDateRange",
      ({ rows, expected }) => {
        // Arrange
        const unsubscribe = jest.fn();
        const reactiveExecute = jest.fn().mockReturnValue(unsubscribe);
        const repository = new SqliteExpenseRepository({
          reactiveExecute,
        } as unknown as DB);
        const onChange = jest.fn();
        // Act
        const result = repository.watchTotalSpendingByDateRange(
          range,
          onChange,
        );
        reactiveExecute.mock.calls[0][0].callback({ rows });
        // Assert
        expect(result).toBe(unsubscribe);
        expect(onChange).toHaveBeenCalledWith(expected);
      },
    );

    it("translates subscription setup failures", () => {
      // Arrange
      const error = new Error("watch unavailable");
      const reactiveExecute = jest.fn().mockImplementation(() => {
        throw error;
      });
      const repository = new SqliteExpenseRepository({
        reactiveExecute,
      } as unknown as DB);
      // Act + Assert
      expect(() =>
        repository.watchExpensesByDateRange(range, jest.fn()),
      ).toThrow(
        expect.objectContaining({ code: "WATCH_FAILED", cause: error }),
      );
    });
  });
});
