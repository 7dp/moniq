import type { Feedback } from "@/core/feedback";
import { nativeFeedback } from "./feedback";
import { db } from "@/app/db";
import {
  SqliteExpenseRepository,
  type ExpenseRepository,
} from "@/modules/expense/repositories";
import { androidExpenseImportExportFiles } from "@/modules/expense/platform";
import type { ExpenseImportExportFiles } from "@/modules/expense/ports";

export type AppDependencies = {
  feedback: Feedback;
  expense: {
    repository: ExpenseRepository;
    importExportFiles: ExpenseImportExportFiles;
  };
};

export const appDependencies: AppDependencies = {
  feedback: nativeFeedback,
  expense: {
    repository: new SqliteExpenseRepository(db),
    importExportFiles: androidExpenseImportExportFiles,
  },
};
