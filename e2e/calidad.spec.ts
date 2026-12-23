import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';
import { hora, reservar } from './ayudas';

const NORMAS = ['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa'];
const fallas = async (axe: AxeBuilder) =>
  (await axe.analyze()).violations.map((v) => `${v.id}: ${v.nodes.slice(0, 3).map((n) => `${n.target} ${n.failureSummary}`).join(' | ')}`);

const RUTAS = [
  '/', '/buscar?q=estadio+nacional&llegada=2027-01-16T18:30&min=300', '/eventos', '/eventos/festival-estadio-nacional',
  '/e/alto-canelo?llegada=2027-01-14T18:00&min=120', '/e/casa-carlos-dittborn', '/reservar/nueva-lyon?llegada=2027-01-14T18:00&min=120',
  '/reservas', '/guardados', '/ofrecer', '/ofrecer/publicar', '/empresas', '/ayuda', '/panel', '/panel/nueva-lyon', '/panel/nueva-lyon/caja',
  '/panel/nueva-lyon/afluencia', '/panel/nueva-lyon/tarifas', '/panel/alto-canelo/lugares', '/panel/nacional/lugares', '/panel/nueva-lyon/pagina',
];
for (const ruta of RUTAS)
  test(`${ruta}: sin errores, desborde ni fallas de accesibilidad`, async ({ page }) => {
    const errors: string[] = [];
    page.on('pageerror', (e) => errors.push(e.message));
    page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
    await page.emulateMedia({ colorScheme: 'light', reducedMotion: 'reduce' });
    await hora(page);
    const response = await page.goto(ruta);
    expect(response!.headers()['x-robots-tag']).toContain('noindex');
    await expect(page.getByRole('heading', { level: 1 })).toHaveCount(1);
    await expect(page.getByText(/^(Consultando|Preparando|Cargando|Leyendo|Buscando lugares)/)).toHaveCount(0);
    expect(await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)).toBeLessThanOrEqual(0);
    expect(await fallas(new AxeBuilder({ page }).withTags(NORMAS))).toEqual([]);
    // El tema solo cambia colores: en oscuro basta repetir el contraste.
    await page.emulateMedia({ colorScheme: 'dark', reducedMotion: 'reduce' });
    expect(await fallas(new AxeBuilder({ page }).withRules(['color-contrast']))).toEqual([]);
    expect(errors).toEqual([]);
  });

test('el comprobante es accesible y cabe en pantalla', async ({ page }) => {
  await hora(page);
  await reservar(page, 'nueva-lyon', '2027-01-13T09:15', 60);
  expect(await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)).toBeLessThanOrEqual(0);
  expect(await fallas(new AxeBuilder({ page }).withTags(NORMAS))).toEqual([]);
});

test('una página que no existe responde 404 y ofrece salida', async ({ page }) => {
  const response = await page.goto('/no-existe');
  expect(response!.status()).toBe(404);
  await expect(page.getByRole('heading', { name: 'Esta página no existe' })).toBeVisible();
});
