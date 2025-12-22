import { db, Expense, ExpenseRepository } from "@/app/db";
import { QueryResult } from "@op-engineering/op-sqlite";
import dayjs from "dayjs";
import { useEffect, useState } from "react";

export function useExpenses() {
  const [expenses, setExpenses] = useState<Expense[]>([]);
  const [expensesByDate, setExpensesByDate] = useState<Expense[]>([]);
  const [expensesDate, setExpensesDate] = useState<string | null>(null);
  const [totalAmountByDateRange, setTotalAmountByDateRange] =
    useState<number>(0);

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

  /**
   * Get total amount spent this week
   */
  useEffect(() => {
    const start = dayjs().startOf("isoWeek").toISOString();
    const end = dayjs().endOf("isoWeek").toISOString();

    ExpenseRepository.getTotalAmountByDateRange(start, end).then(
      setTotalAmountByDateRange
    );

    const unsubscribe = db.reactiveExecute({
      query: `
      SELECT COALESCE(SUM(amount), 0) as total 
      FROM expenses 
      WHERE date >= ? AND date <= ?
      `,
      fireOn: [{ table: "expenses" }],
      callback: (result: QueryResult) => {
        const value = parseInt(result.rows[0]?.total?.toString() ?? "0");
        setTotalAmountByDateRange(value);
      },
      arguments: [start, end],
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
    totalAmountByDateRange,
  };
}
