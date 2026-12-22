import type { Metadata } from 'next';
import { Suspense } from 'react';
import { Rates } from '@/components/panel/rates';
import { Loading } from '@/components/ui';

export const metadata: Metadata = { title: 'Tarifas' };
export default async function Page({ params }: { params: Promise<{ slug: string }> }) {
  return <Suspense fallback={<Loading className="min-h-96" />}><Rates id={(await params).slug} /></Suspense>;
}
