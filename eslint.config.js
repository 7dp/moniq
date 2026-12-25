// https://docs.expo.dev/guides/using-eslint/
const { defineConfig } = require("eslint/config");
const expoConfig = require("eslint-config-expo/flat");
const path = require("node:path");

const projectRoot = process.cwd();
const expenseRoot = path.resolve(projectRoot, "src/modules/expense");
const publicExpenseEntryPoints = new Set([
  path.join(expenseRoot, "index.ts"),
  path.join(expenseRoot, "domain/index.ts"),
  path.join(expenseRoot, "db/index.ts"),
  path.join(expenseRoot, "repositories/index.ts"),
  path.join(expenseRoot, "platform/index.ts"),
  path.join(expenseRoot, "ports/index.ts"),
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

function isInside(directory, filePath) {
  const relativePath = path.relative(directory, filePath);
  return (
    relativePath === "" ||
    (!relativePath.startsWith("..") && !path.isAbsolute(relativePath))
  );
}

function isInsideExpenseModule(filePath) {
  return isInside(expenseRoot, filePath);
}

function expenseLayer(filePath) {
  return path.relative(expenseRoot, filePath).split(path.sep)[0];
}

const expenseBoundariesRule = {
  meta: {
    type: "problem",
    docs: {
      description: "Enforce public entry points and expense layer boundaries",
    },
    schema: [],
    messages: {
      internal:
        '"{{importPath}}" resolves inside the expense module, but is not a public entry point. Import from the expense barrel or an approved sub-barrel.',
      selfAlias:
        'Use a relative import inside the expense module instead of "{{importPath}}".',
      boundary: '"{{importPath}}" crosses an expense layer boundary.',
      viewDependency:
        "Only a view may import the app dependency provider; inject dependencies into view models and hooks.",
    },
  },
  create(context) {
    const importerPath = context.filename;

    function checkImport(node) {
      const importPath = node.source.value;
      const resolvedPath = resolveSourceImport(importerPath, importPath);
      const sourcePath = resolvedPath?.replace(/\.(?:[cm]?[jt]sx?)$/, "");
      const insideExpense = isInsideExpenseModule(importerPath);

      if (insideExpense) {
        const layer = expenseLayer(importerPath);
        const targetLayer =
          resolvedPath && isInsideExpenseModule(resolvedPath)
            ? expenseLayer(resolvedPath)
            : null;
        const appImport =
          resolvedPath &&
          isInside(path.join(projectRoot, "src/app"), resolvedPath);

        if (
          importPath === "@/modules/expense" ||
          importPath.startsWith("@/modules/expense/")
        ) {
          context.report({
            node: node.source,
            messageId: "selfAlias",
            data: { importPath },
          });
        } else if (
          layer === "domain" &&
          ((targetLayer && targetLayer !== "domain") || appImport)
        ) {
          context.report({
            node: node.source,
            messageId: "boundary",
            data: { importPath },
          });
        } else if (
          layer === "db" &&
          (appImport ||
            (targetLayer && targetLayer !== "db" && targetLayer !== "domain"))
        ) {
          context.report({
            node: node.source,
            messageId: "boundary",
            data: { importPath },
          });
        } else if (
          (layer === "views" || layer === "hooks") &&
          (targetLayer === "db" ||
            targetLayer === "platform" ||
            (targetLayer === "repositories" &&
              sourcePath !== path.join(expenseRoot, "repositories") &&
              sourcePath !== path.join(expenseRoot, "repositories/index")) ||
            importPath === "expo-document-picker" ||
            importPath.startsWith("expo-document-picker/") ||
            importPath === "expo-file-system" ||
            importPath.startsWith("expo-file-system/") ||
            (appImport &&
              (isInside(path.join(projectRoot, "src/app/db"), sourcePath) ||
                isInside(
                  path.join(projectRoot, "src/app/dependencies"),
                  sourcePath,
                ))))
        ) {
          context.report({
            node: node.source,
            messageId: "boundary",
            data: { importPath },
          });
        } else if (
          (layer === "views" || layer === "hooks") &&
          sourcePath &&
          isInside(
            path.join(projectRoot, "src/app/dependencies-provider"),
            sourcePath,
          ) &&
          !importerPath.endsWith(".view.tsx")
        ) {
          context.report({ node: node.source, messageId: "viewDependency" });
        } else if (
          targetLayer === "db" &&
          layer !== "db" &&
          layer !== "repositories" &&
          (isInside(path.join(expenseRoot, "db/types"), sourcePath) ||
            node.specifiers?.some(
              (specifier) =>
                specifier.imported?.name === "ExpenseRow" ||
                specifier.local?.name === "ExpenseRow",
            ))
        ) {
          context.report({
            node: node.source,
            messageId: "boundary",
            data: { importPath },
          });
        }
        return;
      }

      if (!resolvedPath || !isInsideExpenseModule(resolvedPath)) return;

      const candidates = [
        resolvedPath,
        `${resolvedPath}.ts`,
        `${resolvedPath}.tsx`,
        path.join(resolvedPath, "index.ts"),
        path.join(resolvedPath, "index.tsx"),
      ];

      if (
        !candidates.some((candidate) => publicExpenseEntryPoints.has(candidate))
      ) {
        context.report({
          node: node.source,
          messageId: "internal",
          data: { importPath },
        });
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
    ignores: ["dist/*"],
    plugins: {
      moniq: { rules: { "expense-boundaries": expenseBoundariesRule } },
    },
  },
  {
    files: ["src/**/*.ts", "src/**/*.tsx", "App.tsx"],
    ignores: ["**/__tests__/**"],
    rules: { "moniq/expense-boundaries": "error" },
  },
]);
