import { expect, type Page } from '@playwright/test';

export const MIERCOLES = '2027-01-13T09:00:00-03:00';
export const PATENTE = 'ABCD12';

/** Fija la hora de inicio; el reloj sigue corriendo. */
export const hora = (page: Page, iso = MIERCOLES) => page.clock.install({ time: new Date(iso) });

export async function reservar(page: Page, venue: string, llegada: string, min: number, extra = '') {
  await page.goto(`/reservar/${venue}?llegada=${llegada}&min=${min}${extra}`);
  await page.getByLabel('Patente del vehículo').fill(PATENTE);
  await page.getByRole('button', { name: 'Confirmar reserva' }).click();
  await expect(page.getByText('Reserva confirmada')).toBeVisible();
  return page.url();
}
export async function confirmar(page: Page, abrir: string, aceptar: string) {
  await page.getByRole('button', { name: abrir }).click();
  await page.getByRole('dialog').getByRole('button', { name: aceptar }).click();
}
