import js from '@eslint/js'
import globals from 'globals'
import reactHooks from 'eslint-plugin-react-hooks'
import reactRefresh from 'eslint-plugin-react-refresh'
import tseslint from 'typescript-eslint'
import { defineConfig, globalIgnores } from 'eslint/config'

const FEATURE_NAMES = [
  'admin',
  'auth',
  'dashboard',
  'funds',
  'marketing',
  'profile',
  'trading',
  'watchlist',
]

function buildFeatureImportRestrictions(blockedFeatures) {
  return blockedFeatures.map((feature) => ({
    group: [
      `@/features/${feature}/*`,
      `@/features/${feature}/**`,
      `**/features/${feature}/*`,
      `**/features/${feature}/**`,
    ],
    message: `Import from '@/features/${feature}' (its index.ts gatekeeper) instead of deep internal paths.`,
  }))
}

export default defineConfig([
  globalIgnores(['dist']),
  {
    files: ['**/*.{ts,tsx}'],
    extends: [
      js.configs.recommended,
      tseslint.configs.recommended,
      reactHooks.configs.flat.recommended,
      reactRefresh.configs.vite,
    ],
    languageOptions: {
      ecmaVersion: 2020,
      globals: globals.browser,
    },
    rules: {
      'no-empty': ['error', { allowEmptyCatch: true }],
      'no-restricted-imports': [
        'error',
        {
          patterns: buildFeatureImportRestrictions(FEATURE_NAMES),
        },
      ],
    },
  },
  ...FEATURE_NAMES.map((ownFeature) => ({
    files: [`src/features/${ownFeature}/**/*.{ts,tsx}`],
    rules: {
      'no-empty': ['error', { allowEmptyCatch: true }],
      'no-restricted-imports': [
        'error',
        {
          patterns: buildFeatureImportRestrictions(
            FEATURE_NAMES.filter((feature) => feature !== ownFeature)
          ),
        },
      ],
    },
  })),
])
