'use client';

import { useId, useState } from 'react';
import { money } from '@/domain/format';
import { COMMISSION, monthlyEarnings } from '@/domain/host';

export function EarningsCalculator() {
  const id = useId();
  const [places, setPlaces] = useState(1);
  const [hours, setHours] = useState(12);
  const [price, setPrice] = useState(1200);
  const e = monthlyEarnings(places, hours, price);
  const range = 'h-11 w-full accent-signal';
  return (
    <div className="off-asphalt rounded-lg bg-card p-5 text-ink sm:p-6">
      <h2 className="text-xl">Calcula cuánto podrías recibir</h2>
      <div className="mt-4 space-y-3">
        <div><label htmlFor={id + 'l'} className="flex justify-between text-sm font-bold"><span>Lugares</span><output>{places}</output></label><input id={id + 'l'} type="range" min={1} max={10} value={places} onChange={(x) => setPlaces(+x.target.value)} className={range} /></div>
        <div><label htmlFor={id + 'h'} className="flex justify-between text-sm font-bold"><span>Horas ocupadas por semana</span><output>{hours} h</output></label><input id={id + 'h'} type="range" min={2} max={60} step={2} value={hours} onChange={(x) => setHours(+x.target.value)} className={range} /></div>
        <div><label htmlFor={id + 'p'} className="flex justify-between text-sm font-bold"><span>Precio por hora</span><output>{money(price)}</output></label><input id={id + 'p'} type="range" min={500} max={4000} step={100} value={price} onChange={(x) => setPrice(+x.target.value)} className={range} /></div>
      </div>
      <dl className="mt-4 space-y-1 border-t border-line pt-4 text-sm" aria-live="polite">
        <div className="flex justify-between"><dt className="text-soft">Pagan los conductores</dt><dd className="font-semibold tabular-nums">{money(e.gross)}</dd></div>
        <div className="flex justify-between"><dt className="text-soft">Comisión de {COMMISSION} %</dt><dd className="font-semibold tabular-nums">menos {money(e.fee)}</dd></div>
        <div className="flex items-baseline justify-between pt-2"><dt className="text-base font-bold">Recibes al mes</dt><dd className="text-3xl font-black tabular-nums">{money(e.net)}</dd></div>
      </dl>
      <p className="mt-3 text-xs text-soft">Ejemplo de cálculo con una comisión supuesta. No es una promesa de ingresos ni considera impuestos.</p>
    </div>
  );
}
