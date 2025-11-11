import { db, Expense, ExpenseRepository } from "@/app/db";
import { QueryResult } from "@op-engineering/op-sqlite";
import { useEffect, useState } from "react";

export function useExpenses() {
  const [expenses, setExpenses] = useState<Expense[]>([]);

  useEffect(() => {
    ExpenseRepository.getAll().then(setExpenses);
  }, []);

  useEffect(() => {
    const unsubscribe = db.reactiveExecute({
      query: `SELECT * FROM expenses ORDER BY date DESC`,
      fireOn: [{ table: "expenses" }],
      callback: (result: QueryResult) => {
        console.log("result:", JSON.stringify(result, null, 2));
        setExpenses(result.rows as Expense[]);
      },
      arguments: [],
    });

    return () => unsubscribe();
  }, []);

  async function create(expense: Omit<Expense, "id">) {
    await ExpenseRepository.create(expense);
  }

  async function update(expense: Expense) {
    await ExpenseRepository.update(expense);
  }

  async function remove(expense: Expense) {
    await ExpenseRepository.remove(expense);
  }

  return {
    expenses,
    create,
    update,
    remove,
  };
}
