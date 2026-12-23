import type { Metadata } from 'next';
import { Favorites } from '@/components/favorites';
import { PageTitle } from '@/components/ui';

export const metadata: Metadata = { title: 'Guardados' };
export default function Page() {
  return <div className="wrap space-y-8 pt-8"><PageTitle title="Recintos guardados">Lugares libres si llegas ahora y te quedas dos horas.</PageTitle><Favorites /></div>;
}
