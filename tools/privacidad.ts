// Revisa los ficheros versionados (y, con --historial, los autores) en busca de
// claves, correos personales o rutas del equipo. Falla si encuentra algo.
import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';

const git = (...a: string[]) => execFileSync('git', a, { encoding: 'utf8', maxBuffer: 1 << 28 });

const PATRONES: [string, RegExp][] = [
  ['token de GitHub', /\bgh[pousr]_[A-Za-z0-9]{20,}|github_pat_[A-Za-z0-9_]{20,}/],
  ['clave de API', /\bsk-[A-Za-z0-9_-]{20,}|\bAKIA[0-9A-Z]{16}\b|\bAIza[0-9A-Za-z_-]{30,}/],
  ['clave privada', /-----BEGIN [A-Z ]*PRIVATE KEY-----/],
  ['ruta del equipo', /[A-Za-z]:[\\/]+Users[\\/]+\w|\/c\/Users\/\w|\/home\/(?!runner)\w+\/|\/Users\/\w+\//i],
  ['correo', /[A-Za-z0-9._%+-]+@(?!users\.noreply\.github\.com)[A-Za-z0-9-]+\.(?:com|me|net|org|es|io)\b/],
];

const fallos: string[] = [];
for (const f of git('ls-files', '-z').split('\0').filter(Boolean)) {
  if (f === 'tools/privacidad.ts') continue;
  let texto: string;
  try {
    texto = readFileSync(f, 'latin1');
  } catch {
    continue; // borrado en el árbol de trabajo
  }
  for (const [nombre, re] of PATRONES) {
    if (nombre === 'correo' && f === 'package-lock.json') continue;
    if (/\.(png|ico)$/.test(f) && nombre !== 'ruta del equipo') continue;
    const m = re.exec(texto);
    if (m) fallos.push(`${f}: posible ${nombre}`);
  }
}
if (process.argv.includes('--historial')) {
  for (const c of new Set(git('log', '--all', '--format=%ae%n%ce').split('\n').filter(Boolean))) {
    if (!c.endsWith('@users.noreply.github.com') && c !== 'noreply@github.com') fallos.push('historial: correo no anónimo en un commit');
  }
}
if (fallos.length) {
  console.error(fallos.join('\n'));
  process.exit(1);
}
console.log('Privacidad: sin claves, correos ni rutas personales.');
