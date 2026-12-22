import { existsSync } from 'node:fs';
import { defineConfig } from '@playwright/test';

const local = '/opt/pw-browsers/chromium';
const external = process.env.BASE_URL;
const port = 3100;

export default defineConfig({
  testDir: 'e2e',
  fullyParallel: true,
  forbidOnly: Boolean(process.env.CI),
  reporter: process.env.CI ? [['list'], ['html', { open: 'never' }]] : 'line',
  use: {
    baseURL: external ?? `http://localhost:${port}`,
    locale: 'es-CL',
    // A propósito distinta de Santiago: la interfaz no debe depender de la zona del dispositivo.
    timezoneId: 'Asia/Tokyo',
    trace: 'retain-on-failure',
    launchOptions: existsSync(local) ? { executablePath: local } : {},
  },
  projects: [
    { name: 'escritorio', use: { viewport: { width: 1366, height: 900 } } },
    { name: 'telefono', use: { viewport: { width: 390, height: 844 }, hasTouch: true } },
    { name: 'angosto', testMatch: 'calidad.spec.ts', use: { viewport: { width: 320, height: 640 }, hasTouch: true } },
  ],
  webServer: external ? undefined : { command: `npx next start --port ${port}`, url: `http://localhost:${port}`, reuseExistingServer: !process.env.CI },
});
