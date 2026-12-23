'use client';

import { useEffect } from 'react';
import { useRepository, useSnapshot } from '@/data/store';
import type { Snapshot } from '@/data/repository';

export function ThemeSelect() {
  const repo = useRepository();
  const { theme } = useSnapshot();
  useEffect(() => {
    if (theme === 'auto') delete document.documentElement.dataset.theme;
    else document.documentElement.dataset.theme = theme;
  }, [theme]);
  return (
    <label className="inline-flex items-center gap-2 text-sm">
      Colores
      <select value={theme} onChange={(e) => void repo.setTheme(e.target.value as Snapshot['theme'])} className="min-h-11 rounded-md border border-asphalt-line bg-asphalt-deep px-2 text-paint">
        <option value="auto">Según el dispositivo</option>
        <option value="claro">Claros</option>
        <option value="oscuro">Oscuros</option>
      </select>
    </label>
  );
}
/** Se ejecuta antes de pintar para no mostrar un destello con el tema equivocado. */
export const themeScript = `try{var t=JSON.parse(localStorage.getItem('cupo.v2.theme'));if(t==='claro'||t==='oscuro')document.documentElement.dataset.theme=t}catch(e){}`;
