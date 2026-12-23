import type { Metadata } from 'next';
import { Suspense } from 'react';
import { Checkout } from '@/components/booking-checkout';
import { Loading } from '@/components/ui';
import { VENUES } from '@/data/venues';

export const metadata: Metadata = { title: 'Confirmar reserva' };
export const generateStaticParams = () => VENUES.map((v) => ({ slug: v.id }));
export default async function CheckoutPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  return <div className="wrap pt-8"><Suspense fallback={<Loading className="min-h-96" />}><Checkout id={slug} /></Suspense></div>;
}
