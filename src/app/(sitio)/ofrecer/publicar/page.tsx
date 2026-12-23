import type { Metadata } from 'next';
import { PublishForm } from '@/components/host/publish-form';
import { PageTitle } from '@/components/ui';

export const metadata: Metadata = { title: 'Publicar mi espacio' };
export default function PublishPage() {
  return <div className="wrap space-y-8 pt-8"><PageTitle title="Publicar mi espacio">Lo que escribas queda solo en este navegador.</PageTitle><PublishForm /></div>;
}
