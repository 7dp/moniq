/** @jest-environment node */

import { Linter } from "eslint";

const path = jest.requireActual("node:path") as {
  join: (...parts: string[]) => string;
};
const parser = jest.requireActual("@typescript-eslint/parser");
const config = jest.requireActual("../../../eslint.config.js");
const rule = config.find((entry: { plugins?: { moniq?: object } }) =>
  Boolean(entry.plugins?.moniq),
).plugins.moniq.rules["expense-boundaries"];
const linter = new Linter({ configType: "flat" });

function boundaryErrors(file: string, source: string) {
  const messages = linter.verify(
    source,
    {
      files: ["**/*.{ts,tsx}"],
      languageOptions: { parser },
      plugins: { moniq: { rules: { "expense-boundaries": rule } } },
      rules: { "moniq/expense-boundaries": "error" },
    },
    { filename: path.join(process.cwd(), file) },
  );
  expect(messages.filter((message) => message.fatal)).toEqual([]);
  return messages.filter(
    (message) => message.ruleId === "moniq/expense-boundaries",
  );
}

describe("expense import boundaries", () => {
  it.each([
    ["src/modules/expense/domain/example.ts", 'import "../platform/android-file-storage";'],
    ["src/modules/expense/db/example.ts", 'import "../repositories";'],
    ["src/modules/expense/db/example.ts", 'import "@/app/dependencies";'],
    ["src/modules/expense/views/expense-list/example.view.tsx", 'import "@/app/db";'],
    ["src/modules/expense/views/expense-list/example.view.tsx", 'import "@/app/dependencies.ts";'],
    ["src/modules/expense/views/expense-list/example.view.tsx", 'import "expo-file-system/legacy";'],
    ["src/modules/expense/views/expense-list/example.view-model.ts", 'import "@/app/dependencies-provider";'],
    ["src/modules/expense/platform/example.ts", 'import type { ExpenseRow } from "../db";'],
    ["src/app/example.ts", 'import "@/modules/expense/domain/expense";'],
    ["src/modules/expense/repositories/example.ts", 'import "../views";'],
    ["src/modules/expense/repositories/example.ts", 'import "@/app/dependencies";'],
    ["src/modules/expense/hooks/example.ts", 'import "../views";'],
    ["src/modules/expense/views/expense-list/example.view-model.ts", 'import "@/app/navigator";'],
    ["src/modules/expense/views/expense-list/example.view-model.ts", 'import "@/app/feedback";'],
    ["src/modules/expense/views/expense-list/example.view.tsx", 'const init = import("../../db/init");'],
    ["src/app/example.ts", 'const domain = import("@/modules/expense/domain/expense");'],
    ["src/modules/expense/repositories/example.ts", 'const feedback = require("@/app/feedback");'],
    ["src/modules/expense/domain/example.ts", 'import "react-native";'],
    ["src/modules/expense/hooks/example.ts", 'import "../repositories/expense.repository.impl";'],
    [
      "src/modules/expense/views/expense-chat/expense-chat.view-model.ts",
      'import { Alert } from "react-native";',
    ],
    [
      "src/modules/expense/views/expense-chat/hooks/useChatDraft.ts",
      'import { typography } from "@/core/theme";',
    ],
    [
      "src/modules/expense/views/expense-chat/expense-chat.view-model.ts",
      'import { styles } from "./expense-chat.styles";',
    ],
    [
      "src/modules/expense/views/expense-chat/expense-chat.view-model.ts",
      'import { Something } from "./components/something";',
    ],
    [
      "src/modules/expense/views/expense-import-export/expense-import-export.view-model.ts",
      'import { useUnistyles } from "react-native-unistyles";',
    ],
  ])("rejects %s importing %s", (file, source) => {
    expect(boundaryErrors(file, source)).toHaveLength(1);
  });

  it.each([
    ["src/modules/expense/views/expense-list/example.view.tsx", 'import "@/app/dependencies-provider";'],
    ["src/modules/expense/views/expense-list/example.view.tsx", 'import "@/app/navigator";'],
    ["src/modules/expense/index.ts", 'export * from "./views/expense-list/expense-list.view";'],
    ["src/modules/expense/views/expense-list/example.view-model.ts", 'import "../../repositories";'],
    ["src/modules/expense/views/expense-list/example.view-model.ts", 'import type { Feedback } from "@/core/feedback";'],
    ["src/app/example.ts", 'import "@/modules/expense/domain";'],
    ["src/modules/expense/repositories/example.ts", 'import "../db";'],
    ["src/modules/expense/platform/example.ts", 'import "expo-file-system/legacy";'],
    ["src/modules/expense/hooks/example.ts", 'import "../repositories";'],
    [
      "src/modules/expense/views/expense-chat/expense-chat.view-model.ts",
      'import { useMemo } from "react";',
    ],
    [
      "src/modules/expense/views/expense-chat/expense-chat.view-model.ts",
      'import type { Feedback } from "@/core/feedback";',
    ],
    [
      "src/modules/expense/views/expense-chat/expense-chat.view-model.ts",
      'import type { ExpenseRepository } from "../../repositories";',
    ],
    [
      "src/modules/expense/views/expense-chat/expense-chat.view-model.ts",
      'import { useExpenseChatDraft } from "./useExpenseChatDraft";',
    ],
    [
      "src/modules/expense/views/expense-list/hooks/useExpenseMonthNavigation.ts",
      'import dayjs from "dayjs";',
    ],
    [
      "src/modules/expense/views/expense-list/components/expense-editor-sheet.tsx",
      'import { Alert } from "react-native";',
    ],
  ])("allows %s importing %s", (file, source) => {
    expect(boundaryErrors(file, source)).toHaveLength(0);
  });
});
