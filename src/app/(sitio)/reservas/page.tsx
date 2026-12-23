import type { Metadata } from 'next';
import { ReservationsPage } from '@/components/reservations';

export const metadata: Metadata = { title: 'Tus reservas' };
export default function Page() {
  return <div className="wrap max-w-4xl pt-8"><ReservationsPage /></div>;
}
