const clp = new Intl.NumberFormat('es-CL', { maximumFractionDigits: 0 });
const decimal = new Intl.NumberFormat('es-CL', { maximumFractionDigits: 2 });

export const money = (n: number) => '$' + clp.format(n);
export const number = (n: number) => clp.format(Math.round(n));
export const perMinute = (rate: number) => `$${decimal.format(rate)} por minuto`;
export const places = (n: number) => (n === 1 ? '1 lugar' : `${number(n)} lugares`);
export const pad = (n: number) => String(n).padStart(2, '0');

/** Quita tildes y signos para comparar texto escrito por personas. */
export const normalize = (text: string) =>
  text
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[’'¿?¡!,.]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();

/** Número estable entre 0 y 1 a partir de un texto. Da vida a la demo sin usar azar. */
export function hash01(text: string) {
  let h = 2166136261;
  for (let i = 0; i < text.length; i++) h = Math.imul(h ^ text.charCodeAt(i), 16777619);
  h ^= h >>> 15;
  h = Math.imul(h, 2246822519);
  h ^= h >>> 13;
  return (h >>> 0) / 4294967296;
}
