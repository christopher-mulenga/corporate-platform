// ESLint flat config. Foundation-stage: imports resolve only after Gate 2 installs dependencies.
// Next.js 16 removed `next lint`; ESLint is invoked directly (`pnpm lint`).
import { defineConfig, globalIgnores } from 'eslint/config'
import nextVitals from 'eslint-config-next/core-web-vitals'
import nextTs from 'eslint-config-next/typescript'
import prettier from 'eslint-config-prettier/flat'

export default defineConfig([
  ...nextVitals,
  ...nextTs,
  prettier,
  globalIgnores([
    '.next/**',
    'out/**',
    'build/**',
    'coverage/**',
    'playwright-report/**',
    'test-results/**',
    '.lighthouseci/**',
    'next-env.d.ts',
    'src/payload-types.ts',
    'src/app/(payload)/**/importMap.js',
  ]),
  {
    rules: {
      '@typescript-eslint/no-explicit-any': 'error',
      '@typescript-eslint/no-non-null-assertion': 'error',
      '@typescript-eslint/consistent-type-imports': 'error',
      '@typescript-eslint/ban-ts-comment': [
        'error',
        { 'ts-expect-error': 'allow-with-description', 'ts-ignore': true, minimumDescriptionLength: 15 },
      ],
      'no-console': ['error', { allow: ['warn', 'error'] }],
      eqeqeq: ['error', 'always'],
      complexity: ['warn', 12],
      'max-lines': ['warn', { max: 300, skipBlankLines: true, skipComments: true }],
    },
  },
  // ---- Architectural boundaries (docs/ARCHITECTURE.md section 3) ----
  {
    // Domain code is pure: no framework, CMS, UI, or I/O imports.
    files: ['src/modules/*/domain/**/*.ts'],
    rules: {
      'no-restricted-imports': [
        'error',
        {
          patterns: [
            { group: ['next', 'next/*', 'react', 'react/*', 'payload', 'payload/*', '@payloadcms/*'], message: 'Domain code must not depend on frameworks or the CMS.' },
            { group: ['@/components/*', '@/app/*', '@/integrations/*'], message: 'Domain code must not depend on presentation or integrations.' },
          ],
        },
      ],
    },
  },
  {
    // UI and routes must not touch the CMS/Data layer directly; they go through module services.
    files: ['src/components/**/*.{ts,tsx}', 'src/app/(site)/**/*.{ts,tsx}'],
    rules: {
      'no-restricted-imports': [
        'error',
        {
          patterns: [
            { group: ['payload', '@payloadcms/db-*', '@/modules/*/repository*', '@/modules/*/infra/*'], message: 'Presentation must call module services, not the data layer.' },
          ],
        },
      ],
    },
  },
  {
    // Test files may be longer and use looser structure.
    files: ['tests/**/*.{ts,tsx}', '**/*.test.{ts,tsx}'],
    rules: { 'max-lines': 'off', complexity: 'off' },
  },
])
