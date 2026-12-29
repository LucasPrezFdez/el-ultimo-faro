export const plural = (n: number, uno: string, varios = `${uno}s`): string => `${n} ${n === 1 ? uno : varios}`;
export const num = (n: number): string => {
  const r = Math.round(n * 10) / 10;
  return Number.isInteger(r) || Math.abs(r) >= 10 ? String(Math.floor(r)) : r.toFixed(1).replace('.', ',');
};
