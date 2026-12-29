import { createHash } from 'node:crypto';
import { readdirSync, readFileSync } from 'node:fs';
import type { Plugin } from 'vite';
import { defineConfig } from 'vitest/config';

/** Publica sw.js con la lista exacta de ficheros y una versión que cambia con ellos. */
function sinConexion(): Plugin {
  return {
    name: 'sin-conexion',
    apply: 'build',
    enforce: 'post',
    generateBundle(_, paquete) {
      // La imagen para compartir solo la piden otras webs.
      const publicos = readdirSync('public').filter((f) => f !== 'og.jpg');
      const plantilla = readFileSync('tools/sw.js', 'utf8');
      const huella = createHash('sha256').update(plantilla);
      for (const f of publicos) huella.update(readFileSync(`public/${f}`));
      const propios = Object.values(paquete).filter((x) => x.fileName !== 'index.html' && !x.fileName.endsWith('.map'));
      for (const x of Object.values(paquete)) huella.update(x.fileName).update(x.type === 'chunk' ? x.code : x.source);
      const ficheros = ['./', ...propios.map((x) => x.fileName), ...publicos];
      this.emitFile({ type: 'asset', fileName: 'sw.js', source: plantilla.replace('__VERSION__', huella.digest('hex').slice(0, 12)).replace('__FICHEROS__', JSON.stringify(ficheros)) });
    },
  };
}

export default defineConfig({
  base: './',
  plugins: [sinConexion()],
  build: { target: 'es2022' },
  test: { include: ['tests/**/*.test.ts'], testTimeout: 60_000 },
  server: { watch: { ignored: ['**/.claude/**', '**/.worktrees/**', '**/.cache/**'] } },
});
