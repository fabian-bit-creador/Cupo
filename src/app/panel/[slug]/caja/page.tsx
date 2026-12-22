import type { Metadata } from 'next';
import { Cash } from '@/components/panel/cash';

export const metadata: Metadata = { title: 'Reservas y caja' };
export default async function Page({ params }: { params: Promise<{ slug: string }> }) {
  return <Cash id={(await params).slug} />;
}
