import { db } from "@/app/db";
import {
  SqliteExpenseRepository,
  type ExpenseRepository,
} from "@/modules/expense/repositories";

export type AppDependencies = {
  expense: {
    repository: ExpenseRepository;
  };
};

export const appDependencies: AppDependencies = {
  expense: {
    repository: new SqliteExpenseRepository(db),
  },
};
