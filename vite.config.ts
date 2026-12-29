import { defineConfig } from 'vitest/config';

export default defineConfig({
  base: './',
  build: { target: 'es2022' },
  test: { include: ['tests/**/*.test.ts'], testTimeout: 60_000 },
  server: { watch: { ignored: ['**/.claude/**', '**/.worktrees/**', '**/.cache/**'] } },
});
