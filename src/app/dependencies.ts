import { nativeFeedback, type Feedback } from "./feedback";
import { db } from "@/app/db";
import {
  SqliteExpenseRepository,
  type ExpenseRepository,
} from "@/modules/expense/repositories";

export type AppDependencies = {
  feedback: Feedback;
  expense: {
    repository: ExpenseRepository;
  };
};

export const appDependencies: AppDependencies = {
  feedback: nativeFeedback,
  expense: {
    repository: new SqliteExpenseRepository(db),
  },
};
