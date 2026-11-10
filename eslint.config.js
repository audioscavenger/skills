/*
  ESLint flat config for this repo.

  The repo is plain CommonJS Node: skills/<name>/*.js, test/*.js, scripts/*.mjs.
  There is no build step, no bundler and no TypeScript, so the config stays
  small: recommended rules, Node globals, Prettier compatibility, plus one
  house-style rule that matches the rule in docs/repo-rules.md.

  Flat config is CommonJS (module.exports) because package.json has no
  "type": "module"; ESLint 9+ loads eslint.config.js in the package's module
  system, so ESM import syntax would not parse here.

  tools/*.ts is deliberately excluded: those are OpenCode editor overrides,
  not shipped skills, and linting them would need typescript-eslint.
*/
const js = require("@eslint/js");
const prettier = require("eslint-config-prettier");
const globals = require("globals");

/*
  House-style rule: no en dash (U+2013) or em dash (U+2014) in comments.
  docs/repo-rules.md says no em dashes in any prose in this repo, code
  comments included. Report-level warn, not error, because it is style; the
  fix is automatic, so `eslint --fix` repairs it.
*/
const dashPlugin = {
  rules: {
    "no-unicode-dash": {
      meta: {
        type: "problem",
        docs: {
          description:
            "disallow en/em dashes in comments; use a hyphen '-' instead",
        },
        fixable: "whitespace",
        schema: [],
      },
      create(context) {
        // ESLint 10 removed context.getSourceCode(); read it from the
        // context's sourceCode property instead.
        const sourceCode = context.sourceCode;
        return {
          Program() {
            for (const comment of sourceCode.getAllComments()) {
              if (!/[\u2013\u2014]/.test(comment.value)) continue;
              context.report({
                comment,
                message: "Use hyphen '-' instead of en/em dash in comments",
                fix(fixer) {
                  const replacement = comment.value.replace(
                    /[\u2013\u2014]/g,
                    "-"
                  );
                  return fixer.replaceText(
                    comment,
                    comment.type === "Block"
                      ? `/*${replacement}*/`
                      : `//${replacement}`
                  );
                },
              });
            }
          },
        };
      },
    },
  },
};

// Every JavaScript file this repo actually ships or runs.
const SOURCE_FILES = [
  "skills/**/*.{js,mjs,cjs}",
  "test/**/*.{js,mjs,cjs}",
  "scripts/**/*.{js,mjs,cjs}",
  "*.{js,mjs,cjs}",
];

module.exports = [
  {
    // tools/*.ts has no parser configured; node_modules and build output are
    // never linted.
    ignores: ["node_modules/**", ".git/**", "tools/**", "docs/**"],
  },
  {
    files: SOURCE_FILES,
    languageOptions: {
      ecmaVersion: 2022,
      sourceType: "commonjs",
      globals: globals.node,
    },
  },
  {
    // scripts/sync-plugin-version.mjs and any other ESM file parse as modules.
    files: ["**/*.mjs"],
    languageOptions: { ecmaVersion: 2022, sourceType: "module" },
  },
  js.configs.recommended,
  prettier,
  {
    files: SOURCE_FILES,
    rules: {
      // `catch (e) { /* ignore */ }` is the established pattern in ytt.js:
      // a failed cleanup must never break a transcript run.
      "no-empty": ["error", { allowEmptyCatch: true }],
      // Underscore-prefixed names are intentional no-ops, and unused catch
      // bindings are the same pattern as above.
      "no-unused-vars": [
        "error",
        {
          argsIgnorePattern: "^_",
          varsIgnorePattern: "^_",
          caughtErrors: "none",
        },
      ],
    },
  },
  {
    files: SOURCE_FILES,
    plugins: { dash: dashPlugin },
    rules: {
      // Warn, never error: style, not correctness. `eslint --fix` repairs it.
      "dash/no-unicode-dash": "warn",
    },
  },
];
