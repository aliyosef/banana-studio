// Flat config for the whole workspace. Both `npm run lint -w @banana/api` and
// `-w @banana/web` resolve to this file, so the rules stay in one place.
import js from '@eslint/js';
import globals from 'globals';
import tseslint from 'typescript-eslint';
import reactHooks from 'eslint-plugin-react-hooks';
import reactRefresh from 'eslint-plugin-react-refresh';

export default tseslint.config(
  {
    ignores: [
      '**/dist/**',
      '**/node_modules/**',
      '**/build/**',
      '**/.impeccable/**',
      'apps/api/prisma/migrations/**',
      '**/*.config.js',
      '**/*.config.ts',
    ],
  },

  // ---- Shared TypeScript baseline ----
  js.configs.recommended,
  ...tseslint.configs.recommended,
  {
    rules: {
      // Underscore-prefixed names are the accepted "intentionally unused" marker.
      '@typescript-eslint/no-unused-vars': [
        'error',
        { argsIgnorePattern: '^_', varsIgnorePattern: '^_', caughtErrors: 'none' },
      ],
      // The codebase uses `unknown` + narrowing; `any` is a real smell here.
      '@typescript-eslint/no-explicit-any': 'error',
      eqeqeq: ['error', 'always', { null: 'ignore' }],
    },
  },

  // ---- API (NestJS, Node) ----
  {
    files: ['apps/api/**/*.ts'],
    languageOptions: {
      globals: { ...globals.node },
      parserOptions: { ecmaVersion: 2023, sourceType: 'module' },
    },
    rules: {
      // Nest decorators rely on parameter properties and empty constructors.
      '@typescript-eslint/no-empty-function': 'off',
    },
  },

  // ---- Plain Node scripts and CommonJS config files ----
  // Not covered by either app's tsconfig: standalone diagnostics run with
  // `node`, and the PM2 process list, which is CommonJS.
  {
    files: ['apps/api/scripts/**/*.mjs', 'deploy/**/*.cjs'],
    languageOptions: {
      globals: { ...globals.node },
      parserOptions: { ecmaVersion: 2023 },
    },
  },
  {
    files: ['deploy/**/*.cjs'],
    languageOptions: { sourceType: 'commonjs' },
  },

  // ---- Web (React 19 + Vite) ----
  {
    files: ['apps/web/**/*.{ts,tsx}'],
    languageOptions: {
      globals: { ...globals.browser },
      parserOptions: { ecmaVersion: 2023, sourceType: 'module', ecmaFeatures: { jsx: true } },
    },
    plugins: {
      'react-hooks': reactHooks,
      'react-refresh': reactRefresh,
    },
    rules: {
      ...reactHooks.configs.recommended.rules,
      'react-refresh/only-export-components': ['warn', { allowConstantExport: true }],
    },
  },

  // mcpCatalog.tsx is a data module: it describes the MCP tools and carries an
  // icon element per entry, which is why it is .tsx. It exports no components,
  // so there is no Fast Refresh boundary for the rule to protect here.
  {
    files: ['apps/web/src/features/mcp/mcpCatalog.tsx'],
    rules: { 'react-refresh/only-export-components': 'off' },
  },
);
