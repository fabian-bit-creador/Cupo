import type { Metadata, Viewport } from 'next';
import localFont from 'next/font/local';
import type { ReactNode } from 'react';
import { RepositoryProvider } from '@/data/store';
import { themeScript } from '@/components/shell/theme-select';
import { ToastProvider } from '@/components/ui/toast';
import './globals.css';

const overpass = localFont({
  src: './fonts/overpass.woff2',
  weight: '400 900',
  variable: '--font-overpass',
  display: 'swap',
  // Overpass dibuja las letras altas en su caja: esto las centra en botones y campos.
  declarations: [
    { prop: 'ascent-override', value: '96%' },
    { prop: 'descent-override', value: '30%' },
  ],
});

export const metadata: Metadata = {
  title: { default: 'Cupo: reserva tu estacionamiento antes de salir', template: '%s | Cupo' },
  description: 'Prototipo para reservar estacionamiento en Santiago con lugar guardado, precio total a la vista y un plan B si algo falla.',
  robots: { index: false, follow: false },
  icons: { icon: '/logo.svg' },
};
export const viewport: Viewport = { themeColor: '#23292d', width: 'device-width', initialScale: 1 };

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="es-CL" className={overpass.variable} suppressHydrationWarning>
      <head><script dangerouslySetInnerHTML={{ __html: themeScript }} /></head>
      <body className="flex min-h-dvh flex-col antialiased">
        <RepositoryProvider><ToastProvider>{children}</ToastProvider></RepositoryProvider>
      </body>
    </html>
  );
}
