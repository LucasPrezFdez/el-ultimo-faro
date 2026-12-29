export const plural = (n: number, uno: string, varios = `${uno}s`): string => `${n} ${n === 1 ? uno : varios}`;
/** Cierra la frase si no trae ya su punto. */
export const conPunto = (t: string): string => (!t || /[.!?…:»]$/.test(t) ? t : `${t}.`);
export const mayus = (t: string): string => t.charAt(0).toUpperCase() + t.slice(1);
export const num = (n: number): string => {
  const r = Math.round(n * 10) / 10;
  return Number.isInteger(r) || Math.abs(r) >= 10 ? String(Math.floor(r)) : r.toFixed(1).replace('.', ',');
};
