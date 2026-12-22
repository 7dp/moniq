import { useState } from "react";
import { type Expense } from "../domain";
import { type ExpenseWriter } from "../repositories";

export function useExpenseActions(repository: ExpenseWriter) {
  const [isSaving, setIsSaving] = useState(false);
  const [actionError, setActionError] = useState<unknown>(null);

  async function create(expense: Omit<Expense, "id">) {
    setIsSaving(true);
    setActionError(null);

    try {
      await repository.create(expense);
    } catch (error) {
      setActionError(error);
      throw error;
    } finally {
      setIsSaving(false);
    }
  }

  async function update(expense: Expense) {
    setIsSaving(true);
    setActionError(null);

    try {
      await repository.update(expense);
    } catch (error) {
      setActionError(error);
      throw error;
    } finally {
      setIsSaving(false);
    }
  }

  async function remove(expense: Expense) {
    setIsSaving(true);
    setActionError(null);

    try {
      await repository.remove(expense);
    } catch (error) {
      setActionError(error);
      throw error;
    } finally {
      setIsSaving(false);
    }
  }

  return { create, update, remove, actionError, isSaving };
}
