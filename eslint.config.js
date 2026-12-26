// https://docs.expo.dev/guides/using-eslint/
const { defineConfig } = require("eslint/config");
const expoConfig = require("eslint-config-expo/flat");
const path = require("node:path");

const projectRoot = process.cwd();
const appRoot = path.resolve(projectRoot, "src/app");
const expenseRoot = path.resolve(projectRoot, "src/modules/expense");

const publicExpenseEntryPoints = new Set(
  ["", "domain", "db", "repositories", "platform", "ports", "components"].map(
    (entry) => path.join(expenseRoot, entry, "index.ts"),
  ),
);

const allowedInternalTargets = {
  domain: ["domain", "utils"],
  utils: ["utils"],
  errors: ["errors"],
  ports: ["ports", "domain"],
  db: ["db", "domain"],
  repositories: ["repositories", "db", "domain", "errors", "ports"],
  platform: ["platform", "ports", "domain"],
  components: ["components", "domain"],
  hooks: ["hooks", "domain", "errors", "ports", "utils", "repositories"],
  views: [
    "views", "domain", "errors", "hooks", "ports", "utils", "components",
    "repositories",
  ],
};

const viewAllowedAppImports = [
  path.join(appRoot, "navigator"),
  path.join(appRoot, "dependencies-provider"),
];

const repositoryBarrelPaths = new Set([
  path.join(expenseRoot, "repositories"),
  path.join(expenseRoot, "repositories/index"),
]);

const layerRestrictedModules = {
  "expo-document-picker": ["platform"],
  "expo-file-system": ["platform"],
  "@op-engineering/op-sqlite": ["db", "repositories"],
};

const pureLayers = new Set(["domain", "utils", "errors", "ports"]);
const uiFrameworkModules = ["react", "react-native", "expo", "@expo"];
const headlessViewForbiddenModules = [
  "react-native",
  "expo",
  "@expo",
  "@gorhom",
  "@swmansion",
  "@legendapp",
];
const coreUiRoots = [
  path.join(projectRoot, "src/core/theme"),
  path.join(projectRoot, "src/core/components"),
];

function matchesModule(importPath, moduleName) {
  return (
    importPath === moduleName ||
    importPath.startsWith(`${moduleName}-`) ||
    importPath.startsWith(`${moduleName}/`)
  );
}

function resolveSourceImport(importerPath, importPath) {
  if (importPath.startsWith("@/")) {
    return path.resolve(projectRoot, "src", importPath.slice(2));
  }
  if (importPath.startsWith(".")) {
    return path.resolve(path.dirname(importerPath), importPath);
  }
  return null;
}

function sourceCandidates(resolvedPath) {
  return [
    resolvedPath,
    `${resolvedPath}.ts`,
    `${resolvedPath}.tsx`,
    path.join(resolvedPath, "index.ts"),
    path.join(resolvedPath, "index.tsx"),
  ];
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

function isInsideExpenseViews(filePath) {
  return isInsideExpenseModule(filePath) && expenseLayer(filePath) === "views";
}

function isExpenseRootFile(filePath) {
  return path.dirname(filePath) === expenseRoot;
}

function expenseLayer(filePath) {
  return path.relative(expenseRoot, filePath).split(path.sep)[0];
}

// Convention: every .ts file under views/ is headless (view-models, hooks,
// helpers) unless it is a UI file: components/, *.styles.ts, *.view.ts.
function isUiViewPath(filePath) {
  const parts = path
    .relative(path.join(expenseRoot, "views"), filePath)
    .split(path.sep);
  const baseName = (parts.at(-1) ?? "").replace(/\.[cm]?[jt]sx?$/, "");
  return (
    parts.includes("components") ||
    /\.styles?$/.test(baseName) ||
    /\.view$/.test(baseName)
  );
}

function isHeadlessViewFile(filePath) {
  return (
    isInsideExpenseViews(filePath) &&
    !isUiViewPath(filePath) &&
    !filePath.endsWith(".tsx")
  );
}

function isHeadlessViewUiTarget(resolvedPath) {
  if (!resolvedPath) return false;
  const candidates = sourceCandidates(resolvedPath);
  return (
    candidates.some((candidate) =>
      coreUiRoots.some((root) => isInside(root, candidate)),
    ) ||
    candidates.some(
      (candidate) => isInsideExpenseViews(candidate) && isUiViewPath(candidate),
    )
  );
}

function isHeadlessViewForbiddenImport(importPath, resolvedPath) {
  return (
    headlessViewForbiddenModules.some((moduleName) =>
      matchesModule(importPath, moduleName),
    ) || isHeadlessViewUiTarget(resolvedPath)
  );
}

function restrictedLayersFor(importPath) {
  return Object.entries(layerRestrictedModules).find(([moduleName]) =>
    matchesModule(importPath, moduleName),
  )?.[1];
}

function isUiFrameworkImport(importPath) {
  return uiFrameworkModules.some((moduleName) =>
    matchesModule(importPath, moduleName),
  );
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
      headlessUi:
        '"{{importPath}}" is UI code; headless view files may not import UI.',
    },
  },
  create(context) {
    const importerPath = context.filename;

    function checkImport(node) {
      if (typeof node.value !== "string") return;
      const importPath = node.value;
      const resolvedPath = resolveSourceImport(importerPath, importPath);
      const sourcePath = resolvedPath?.replace(/\.(?:[cm]?[jt]sx?)$/, "");
      const report = (messageId) =>
        context.report({ node, messageId, data: { importPath } });

      if (isInsideExpenseModule(importerPath)) {
        const layer = expenseLayer(importerPath);
        const targetLayer =
          resolvedPath && isInsideExpenseModule(resolvedPath)
            ? expenseLayer(resolvedPath)
            : null;

        if (
          importPath === "@/modules/expense" ||
          importPath.startsWith("@/modules/expense/")
        ) {
          report("selfAlias");
          return;
        }

        if (
          isHeadlessViewFile(importerPath) &&
          isHeadlessViewForbiddenImport(importPath, resolvedPath)
        ) {
          report("headlessUi");
          return;
        }

        if (resolvedPath && isInside(appRoot, resolvedPath)) {
          const appImportAllowed =
            layer === "views" &&
            importerPath.endsWith(".view.tsx") &&
            viewAllowedAppImports.some((allowed) =>
              isInside(allowed, resolvedPath),
            );

          if (!appImportAllowed) report("boundary");
          return;
        }

        const restrictedLayers = restrictedLayersFor(importPath);
        if (restrictedLayers && !restrictedLayers.includes(layer)) {
          report("boundary");
          return;
        }
        if (pureLayers.has(layer) && isUiFrameworkImport(importPath)) {
          report("boundary");
          return;
        }

        if (targetLayer) {
          const allowedTargets = allowedInternalTargets[layer];

          if (
            !isExpenseRootFile(importerPath) &&
            (!allowedTargets || !allowedTargets.includes(targetLayer))
          ) {
            report("boundary");
            return;
          }

          if (
            (layer === "hooks" || layer === "views") &&
            targetLayer === "repositories" &&
            !repositoryBarrelPaths.has(sourcePath)
          ) {
            report("boundary");
          }
        }
        return;
      }

      if (!resolvedPath || !isInsideExpenseModule(resolvedPath)) return;

      if (
        !sourceCandidates(resolvedPath).some((candidate) =>
          publicExpenseEntryPoints.has(candidate),
        )
      ) {
        report("internal");
      }
    }

    return {
      ImportDeclaration: (node) => checkImport(node.source),
      ExportNamedDeclaration: (node) => {
        if (node.source) checkImport(node.source);
      },
      ExportAllDeclaration: (node) => checkImport(node.source),
      ImportExpression: (node) => checkImport(node.source),
      CallExpression: (node) => {
        if (
          node.callee.type === "Identifier" &&
          node.callee.name === "require" &&
          node.arguments.length === 1
        ) {
          checkImport(node.arguments[0]);
        }
      },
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
