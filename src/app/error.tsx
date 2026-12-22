'use client';

import { Button, ButtonLink, Empty } from '@/components/ui';

export default function ErrorPage({ reset }: { reset: () => void }) {
  return (
    <main className="wrap pt-16">
      <Empty title="Algo falló al mostrar esta página" action={<><Button onClick={reset}>Intentar de nuevo</Button><ButtonLink href="/" variant="secondary">Ir al inicio</ButtonLink></>}>Tus reservas siguen guardadas en este navegador.</Empty>
    </main>
  );
}
