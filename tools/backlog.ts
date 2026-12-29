// Uso: node tools/backlog.ts            → resumen y siguientes tareas
//      node tools/backlog.ts hecha T001 T002 …
import { readFileSync, writeFileSync } from 'node:fs';

const RUTA = 'BACKLOG.md';
let texto = readFileSync(RUTA, 'utf8');
const [orden, ...ids] = process.argv.slice(2);
if (orden === 'hecha') {
  for (const id of ids) {
    const re = new RegExp(`^- \\[ \\] \\*\\*${id}\\*\\*`, 'm');
    if (!re.test(texto)) {
      console.error(`${id}: no existe o ya está hecha`);
      process.exitCode = 1;
      continue;
    }
    texto = texto.replace(re, `- [x] **${id}**`);
  }
}
const hechas = (texto.match(/^- \[x\] \*\*/gm) ?? []).length;
const pendientes = texto.match(/^- \[ \] \*\*.*$/gm) ?? [];
texto = texto.replace(/^Hechas: .*$/m, `Hechas: ${hechas} · Pendientes: ${pendientes.length} · Total: ${hechas + pendientes.length}`);
if (orden === 'hecha') writeFileSync(RUTA, texto);
console.log(`Hechas: ${hechas} · Pendientes: ${pendientes.length}`);
if (orden !== 'hecha') console.log([...pendientes].sort((a, b) => (/\((P\d)\)/.exec(a)?.[1] ?? 'P9').localeCompare(/\((P\d)\)/.exec(b)?.[1] ?? 'P9')).slice(0, 12).join('\n'));
