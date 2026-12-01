import { DB } from "@op-engineering/op-sqlite";
import { SqliteExpenseRepository } from "../expense.repository.impl";
import { Expense } from "../../db";

describe("SqliteExpenseRepository", () => {
  it("creates an expense", async () => {
    // Arrange
    const txExecute = jest.fn();
    const fakeDb = {
      transaction: jest.fn(async (callback) => {
        return callback({
          execute: txExecute,
        });
      }),
    } as unknown as DB;

    const repository = new SqliteExpenseRepository(fakeDb);
    const expense: Omit<Expense, "id"> = {
      name: "Makan",
      amount: 20000,
      date: "2025-01-01",
      type: "expense",
      category: "Lainnya",
      paymentMethod: "Cash",
    };

    // Act
     await repository.create(expense);

    // Assert
    expect(txExecute).toHaveBeenCalledWith({
        
    })
  });
});
