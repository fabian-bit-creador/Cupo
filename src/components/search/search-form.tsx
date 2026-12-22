'use client';

import { useRouter } from 'next/navigation';
import { useId, useState } from 'react';
import { Search } from 'lucide-react';
import { PLACES } from '@/data/places';
import { useLive } from '@/data/store';
import { parsePhrase } from '@/domain/search';
import { clock, dayString } from '@/domain/time';
import { Button, Field, Loading } from '../ui';
import { DEFAULT_MINUTES, nextSlot, resolveWhen, WhenFields, whenQuery } from './when';

export function PlaceInput({ id, value, onChange, error }: { id: string; value: string; onChange: (v: string) => void; error?: string | null }) {
  return (
    <>
      <input id={id} name="destino" className="field" type="search" list={id + '-lista'} autoComplete="off" placeholder="Estadio Nacional, Providencia…" value={value} aria-invalid={Boolean(error)} aria-describedby={error ? id + '-error' : undefined} onChange={(e) => onChange(e.target.value)} />
      <datalist id={id + '-lista'}>{PLACES.map((p) => <option key={p.name} value={p.name} />)}</datalist>
    </>
  );
}

export function SearchForm() {
  const live = useLive();
  return live ? <Form now={live.now} /> : <Loading label="Preparando la búsqueda" className="min-h-80 lg:min-h-72" />;
}
function Form({ now }: { now: number }) {
  const router = useRouter();
  const id = useId();
  const [query, setQuery] = useState('');
  const [chosen, setChosen] = useState<{ day: string; time: string } | null>(null);
  const [minutes, setMinutes] = useState(DEFAULT_MINUTES);
  const slot = nextSlot(now);
  const phrase = parsePhrase(query, now);
  const said = phrase.arrive ? { day: dayString(phrase.arrive), time: clock(phrase.arrive) } : null;
  const at = said ?? chosen ?? { day: dayString(slot), time: clock(slot) };
  const when = resolveWhen(at.day, at.time, minutes, now);
  return (
    <form
      className="space-y-4"
      onSubmit={(e) => {
        e.preventDefault();
        if (!when.start) return;
        router.push('/buscar?' + whenQuery(when, { q: phrase.text || query.trim() }));
      }}
    >
      <Field id={id} label="¿A dónde vas?" hint={said ? `Llegada a las ${said.time}, según lo que escribiste.` : 'También puedes escribir: Movistar Arena mañana a las 20:00.'}>
        <PlaceInput id={id} value={query} onChange={setQuery} />
      </Field>
      <WhenFields when={when} now={now} onChange={(n) => { setChosen({ day: n.day, time: n.time }); setMinutes(n.minutes); if (said) setQuery(phrase.text); }} />
      <Button type="submit" className="w-full" disabled={!when.start}><Search className="size-5" aria-hidden="true" />Buscar lugares</Button>
    </form>
  );
}
