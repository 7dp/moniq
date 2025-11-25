import { db, Expense, ExpenseRepository } from "@/app/db";
import { QueryResult } from "@op-engineering/op-sqlite";
import dayjs from "dayjs";
import { useEffect, useState } from "react";

export function useExpenses() {
  const [expenses, setExpenses] = useState<Expense[]>([]);
  const [expensesByDate, setExpensesByDate] = useState<Expense[]>([]);
  const [expensesDate, setExpensesDate] = useState<string | null>(null);

  useEffect(() => {
    ExpenseRepository.getAll().then(setExpenses);
  }, []);

  useEffect(() => {
    const unsubscribe = db.reactiveExecute({
      query: `SELECT * FROM expenses ORDER BY date DESC`,
      fireOn: [{ table: "expenses" }],
      callback: (result: QueryResult) => {
        setExpenses(result.rows as Expense[]);
      },
      arguments: [],
    });

    return () => unsubscribe();
  }, []);

  useEffect(() => {
    if (!expensesDate) return;

    const start = dayjs(expensesDate).startOf("day").toISOString();
    const end = dayjs(expensesDate).endOf("day").toISOString();

    const unsubscribeExpensesByDate = db.reactiveExecute({
      query: `SELECT * FROM expenses WHERE date >= ? AND date <= ? ORDER BY date DESC`,
      fireOn: [{ table: "expenses" }],
      callback: (result: QueryResult) => {
        setExpensesByDate(result.rows as Expense[]);
      },
      arguments: [start, end],
    });

    return () => unsubscribeExpensesByDate();
  }, [expensesDate]);

  async function create(expense: Omit<Expense, "id">) {
    await ExpenseRepository.create(expense);
  }

  async function update(expense: Expense) {
    await ExpenseRepository.update(expense);
  }

  async function remove(expense: Expense) {
    await ExpenseRepository.remove(expense);
  }

  async function refetch() {
    ExpenseRepository.getAll().then(setExpenses);
  }

  async function getExpensesByDate(date: string) {
    setExpensesDate(date);
    ExpenseRepository.getAllByDate(date).then(setExpensesByDate);
  }

  return {
    expenses,
    create,
    update,
    remove,
    refetch,
    getExpensesByDate,
    expensesByDate,
  };
}
