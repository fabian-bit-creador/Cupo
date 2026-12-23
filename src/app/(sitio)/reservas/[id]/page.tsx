import type { Metadata } from 'next';
import { Suspense } from 'react';
import { ReservationPass } from '@/components/reservations';
import { Loading } from '@/components/ui';

export const metadata: Metadata = { title: 'Tu reserva' };
export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <div className="wrap pt-8"><Suspense fallback={<Loading className="min-h-96" />}><ReservationPass id={id} /></Suspense></div>;
}
