// https://docs.expo.dev/guides/using-eslint/
const { defineConfig } = require('eslint/config');
const expoConfig = require("eslint-config-expo/flat");
const path = require("node:path");

const projectRoot = process.cwd();
const expenseRoot = path.resolve(projectRoot, "src/modules/expense");
const publicExpenseEntryPoints = new Set([
  path.join(expenseRoot, "index.ts"),
  path.join(expenseRoot, "domain/index.ts"),
  path.join(expenseRoot, "db/index.ts"),
  path.join(expenseRoot, "repositories/index.ts"),
  path.join(expenseRoot, "components/index.ts"),
]);

function resolveSourceImport(importerPath, importPath) {
  if (importPath.startsWith("@/")) {
    return path.resolve(projectRoot, "src", importPath.slice(2));
  }

  if (importPath.startsWith(".")) {
    return path.resolve(path.dirname(importerPath), importPath);
  }

  return null;
}

function isInsideExpenseModule(filePath) {
  const relativePath = path.relative(expenseRoot, filePath);
  return relativePath === "" || (!relativePath.startsWith("..") && !path.isAbsolute(relativePath));
}

const publicExpenseApiRule = {
  meta: {
    type: "problem",
    docs: {
      description: "Require imports from outside expense to use public entry points",
    },
    schema: [],
    messages: {
      internal:
        '"{{importPath}}" resolves inside the expense module, but is not a public entry point. Import from the expense barrel or an approved sub-barrel.',
      selfAlias:
        'Use a relative import inside the expense module instead of "{{importPath}}".',
    },
  },
  create(context) {
    const importerPath = context.filename;

    function checkImport(node) {
      const importPath = node.source.value;
      const resolvedPath = resolveSourceImport(importerPath, importPath);
      if (!resolvedPath || !isInsideExpenseModule(resolvedPath)) return;

      if (isInsideExpenseModule(importerPath)) {
        if (importPath.startsWith("@/modules/expense/")) {
          context.report({ node: node.source, messageId: "selfAlias", data: { importPath } });
        }
        return;
      }

      const candidates = [
        resolvedPath,
        `${resolvedPath}.ts`,
        `${resolvedPath}.tsx`,
        path.join(resolvedPath, "index.ts"),
        path.join(resolvedPath, "index.tsx"),
      ];

      if (!candidates.some((candidate) => publicExpenseEntryPoints.has(candidate))) {
        context.report({ node: node.source, messageId: "internal", data: { importPath } });
      }
    }

    return {
      ImportDeclaration: checkImport,
      ExportNamedDeclaration: (node) => {
        if (node.source) checkImport(node);
      },
      ExportAllDeclaration: checkImport,
    };
  },
};

module.exports = defineConfig([
  expoConfig,
  {
    plugins: {
      moniq: { rules: { "public-expense-api": publicExpenseApiRule } },
    },
  },
  {
    ignores: ["dist/*"],
  },
  {
    files: ["src/modules/expense/domain/**/*.ts"],
    rules: {
      "no-restricted-imports": [
        "error",
        {
          patterns: [
            {
              group: [
                "../db",
                "../../db",
                "../repositories",
                "../../repositories",
                "../hooks",
                "../../hooks",
                "@/app/*",
                "@/modules/expense/db",
                "@/modules/expense/repositories",
                "@/modules/expense/hooks",
              ],
              message:
                "Domain code must remain independent from infrastructure, hooks, and app composition.",
            },
          ],
        },
      ],
    },
  },
  {
    files: [
      "src/modules/expense/hooks/**/*.ts",
      "src/modules/expense/views/**/*.ts",
      "src/modules/expense/views/**/*.tsx",
    ],
    ignores: ["**/__tests__/**"],
    rules: {
      "no-restricted-imports": [
        "error",
        {
          patterns: [
            {
              group: [
                "../db",
                "../../db",
                "../../../db",
                "@/modules/expense/db",
                "@/app/dependencies",
                "@/app/dependencies-provider",
                "@/app/dependencies-provider/*",
              ],
              message:
                "Presentation code must use the domain model, not the persistence model.",
            },
          ],
        },
      ],
    },
  },
  {
    files: ["src/modules/expense/db/**/*.ts"],
    ignores: ["**/__tests__/**"],
    rules: {
      "no-restricted-imports": [
        "error",
        {
          patterns: [
            {
              group: ["@/app/*"],
              message:
                "Persistence code must receive infrastructure dependencies from the app composition root.",
            },
          ],
        },
      ],
    },
  },
  {
    files: ["src/modules/expense/**/*.ts", "src/modules/expense/**/*.tsx"],
    ignores: [
      "src/modules/expense/repositories/**",
      "**/__tests__/**",
    ],
    rules: {
      "no-restricted-imports": [
        "error",
        {
          paths: [
            {
              name: "../db",
              importNames: ["ExpenseRow"],
              message:
                "ExpenseRow is a persistence type and may only be used inside repositories.",
            },
            {
              name: "../../db",
              importNames: ["ExpenseRow"],
              message:
                "ExpenseRow is a persistence type and may only be used inside repositories.",
            },
            {
              name: "@/modules/expense/db",
              importNames: ["ExpenseRow"],
              message:
                "ExpenseRow is a persistence type and may only be used inside repositories.",
            },
          ],
        },
      ],
    },
  },
  {
    files: ["src/**/*.ts", "src/**/*.tsx", "App.tsx"],
    ignores: ["**/__tests__/**"],
    rules: { "moniq/public-expense-api": "error" },
  },
]);
