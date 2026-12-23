import { defineConfig, globalIgnores } from 'eslint/config';
import nextVitals from 'eslint-config-next/core-web-vitals';
import nextTs from 'eslint-config-next/typescript';

export default defineConfig([
  ...nextVitals,
  ...nextTs,
  {
    // El dominio son reglas puras: no conoce React, el navegador ni el almacenamiento.
    files: ['src/domain/**/*.ts'],
    rules: {
      'no-restricted-imports': ['error', { patterns: ['react', 'next/*', '@/components/*', '@/app/*', '@/data/store*'] }],
      'no-restricted-globals': ['error', 'window', 'document', 'localStorage'],
    },
  },
  globalIgnores(['.next/**', 'out/**', '.venv/**', 'next-env.d.ts', 'playwright-report/**', 'test-results/**']),
]);
