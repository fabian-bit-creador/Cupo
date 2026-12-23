import type { Metadata } from 'next';
import { Suspense } from 'react';
import { Results } from '@/components/search/results';
import { Loading } from '@/components/ui';

export const metadata: Metadata = { title: 'Buscar un lugar' };
export default function SearchPage() {
  return <Suspense fallback={<Loading className="min-h-[60vh]" />}><Results /></Suspense>;
}
