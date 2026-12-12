import eslint from '@eslint/js';
import tseslint from 'typescript-eslint';

export default [
  { ignores: ['dist/**', 'src/generated/**', 'coverage/**', '.local/**'] },
  eslint.configs.recommended,
  ...tseslint.configs.recommended,
  { files: ['**/*.cjs'], languageOptions: { sourceType: 'commonjs', globals: {
    process: 'readonly',
    describe: 'readonly', it: 'readonly', test: 'readonly', expect: 'readonly',
    beforeAll: 'readonly', afterAll: 'readonly', fetch: 'readonly', URL: 'readonly',
  } }, rules: { '@typescript-eslint/no-require-imports': 'off' } },
];
