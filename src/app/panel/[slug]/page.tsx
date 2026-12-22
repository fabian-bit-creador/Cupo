import type { Metadata } from 'next';
import { Gatehouse } from '@/components/panel/gatehouse';

export const metadata: Metadata = { title: 'Portería' };
export default async function Page({ params }: { params: Promise<{ slug: string }> }) {
  return <Gatehouse id={(await params).slug} />;
}
