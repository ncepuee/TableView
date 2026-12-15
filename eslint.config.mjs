import obsidian from 'eslint-plugin-obsidianmd';
import { defineConfig } from 'eslint/config';

export default defineConfig(obsidian.configs.recommended, {
  files: ['src/**/*.ts'],
  languageOptions: { parserOptions: { project: './tsconfig.json', tsconfigRootDir: import.meta.dirname } }
});
