'use client';

import { useRouter } from 'next/navigation';
import { useState, type FormEvent } from 'react';
import { PLACES } from '@/data/places';
import { useRepository } from '@/data/store';
import { money, places as placesText } from '@/domain/format';
import { COMMISSION, hostVenue, monthlyEarnings, validateOffer, validateRules, validateSpace, type DraftErrors, type HostDraft } from '@/domain/host';
import { findPlace } from '@/domain/search';
import { Button, ButtonLink, Choices, cx, Field, Notice } from '../ui';
import { useToast } from '../ui/toast';

const START: HostDraft = { type: 'antejardin', name: '', reference: '', places: 1, covered: false, gate: false, weekday: true, weekend: true, from: 9, to: 24, price: 1200, owner: false, building: false };
const STEPS = ['Tu espacio', 'Horario y precio', 'Revisión'];
const hour = (h: number) => (h === 24 ? 'Medianoche' : h > 24 ? `${h - 24}:00 del día siguiente` : `${h}:00`);

export function PublishForm() {
  const router = useRouter();
  const repo = useRepository();
  const toast = useToast();
  const [d, setD] = useState(START);
  const [sector, setSector] = useState('');
  const [step, setStep] = useState(0);
  const [errors, setErrors] = useState<DraftErrors>({});
  const [failed, setFailed] = useState<string | null>(null);
  const put = (patch: Partial<HostDraft>) => { setD({ ...d, ...patch }); setErrors({}); };
  const place = findPlace(sector, PLACES);
  const e = monthlyEarnings(d.places, 12, d.price);

  async function next(event: FormEvent) {
    event.preventDefault();
    const found = step === 0 ? validateSpace(d, Boolean(place)) : step === 1 ? validateOffer(d) : validateRules(d);
    setErrors(found);
    const first = Object.keys(found)[0];
    if (first) { requestAnimationFrame(() => document.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus()); return; }
    if (step < 2) { setStep(step + 1); window.scrollTo({ top: 0 }); return; }
    const venue = hostVenue(d, place!, 'mi-' + crypto.randomUUID().slice(0, 8), [Math.random(), Math.random()]);
    const saved = await repo.saveVenue(venue);
    if (!saved.ok) return setFailed(saved.message);
    toast('Espacio enviado a revisión');
    router.push('/ofrecer');
  }
  const check = 'flex min-h-11 items-start gap-3 py-2 text-sm font-semibold';
  return (
    <form onSubmit={next} noValidate className="max-w-2xl space-y-7">
      <ol className="flex gap-1.5" aria-label="Pasos">
        {STEPS.map((name, i) => (
          <li key={name} aria-current={i === step ? 'step' : undefined} className={cx('flex-1 border-t-4 pt-2 text-sm font-bold', i <= step ? 'border-signal text-ink' : 'border-line text-soft')}>{i + 1}. {name}</li>
        ))}
      </ol>
      {step === 0 && (
        <>
          <Choices legend="¿Qué tipo de espacio es?" name="tipo" value={d.type} onChange={(type) => put({ type })} options={[{ value: 'antejardin', label: 'Antejardín o entrada' }, { value: 'edificio', label: 'Estacionamiento de edificio' }, { value: 'patio', label: 'Patio de un local' }, { value: 'terreno', label: 'Terreno' }]} />
          <Field id="nombre" label="Nombre para mostrar" error={errors.name} hint="Por ejemplo: Entrada techada en Guillermo Mann."><input id="nombre" className="field" maxLength={50} value={d.name} aria-invalid={Boolean(errors.name)} onChange={(x) => put({ name: x.target.value })} /></Field>
          <Field id="sector" label="Sector" error={errors.place} hint="El destino al que va la gente que estacionaría contigo.">
            <input id="sector" className="field" list="sectores" autoComplete="off" value={sector} aria-invalid={Boolean(errors.place)} onChange={(x) => { setSector(x.target.value); setErrors({}); }} />
            <datalist id="sectores">{PLACES.map((p) => <option key={p.name} value={p.name} />)}</datalist>
          </Field>
          <Field id="calles" label="Calles cercanas" error={errors.reference} hint="Mostramos solo esto. Quien reserva recibe la dirección exacta después."><input id="calles" className="field" maxLength={70} placeholder="Pedro de Valdivia con Guillermo Mann" value={d.reference} aria-invalid={Boolean(errors.reference)} onChange={(x) => put({ reference: x.target.value })} /></Field>
          <Field id="lugares" label="¿Cuántos autos caben sin taparse?" error={errors.places} className="max-w-52"><input id="lugares" type="number" inputMode="numeric" min={1} max={200} className="field" value={d.places || ''} aria-invalid={Boolean(errors.places)} onChange={(x) => put({ places: x.target.valueAsNumber || 0 })} /></Field>
          <div>
            <label className={check}><input type="checkbox" className="size-5 shrink-0 accent-signal" checked={d.covered} onChange={(x) => put({ covered: x.target.checked })} />Está techado</label>
            <label className={check}><input type="checkbox" className="size-5 shrink-0 accent-signal" checked={d.gate} onChange={(x) => put({ gate: x.target.checked })} />Tiene portón</label>
          </div>
        </>
      )}
      {step === 1 && (
        <>
          <fieldset>
            <legend className="text-sm font-bold">¿Qué días lo ofreces?</legend>
            <label className={check}><input type="checkbox" className="size-5 shrink-0 accent-signal" checked={d.weekday} aria-invalid={Boolean(errors.days)} onChange={(x) => put({ weekday: x.target.checked })} />Lunes a viernes</label>
            <label className={check}><input type="checkbox" className="size-5 shrink-0 accent-signal" checked={d.weekend} aria-invalid={Boolean(errors.days)} onChange={(x) => put({ weekend: x.target.checked })} />Fines de semana</label>
            {errors.days && <p role="alert" className="text-sm font-semibold text-stop">{errors.days}</p>}
          </fieldset>
          <div className="grid max-w-md grid-cols-2 gap-3">
            <Field id="desde" label="Desde"><select id="desde" className="field" value={d.from} onChange={(x) => put({ from: +x.target.value })}>{Array.from({ length: 24 }, (_, h) => <option key={h} value={h}>{hour(h)}</option>)}</select></Field>
            <Field id="hasta" label="Hasta" error={errors.to}><select id="hasta" className="field" value={d.to} aria-invalid={Boolean(errors.to)} onChange={(x) => put({ to: +x.target.value })}>{Array.from({ length: 28 }, (_, h) => h + 1).map((h) => <option key={h} value={h}>{hour(h)}</option>)}</select></Field>
          </div>
          <Field id="precio" label="Precio por hora, en pesos" error={errors.price} hint={`Cerca hay estacionamientos entre $1.200 y $2.100 la hora. Con 12 horas ocupadas por semana recibirías ${money(e.net)} al mes, después de la comisión.`} className="max-w-md"><input id="precio" type="number" inputMode="numeric" min={300} max={10000} step={50} className="field" value={d.price || ''} aria-invalid={Boolean(errors.price)} onChange={(x) => put({ price: x.target.valueAsNumber || 0 })} /></Field>
        </>
      )}
      {step === 2 && (
        <>
          <dl className="divide-y divide-line rounded-lg border border-line bg-card px-4 text-sm">
            {[['Espacio', d.name], ['Ubicación visible', `Cerca de ${d.reference}, ${place?.name ?? ''}`], ['Capacidad', placesText(d.places)], ['Horario', `${[d.weekday && 'lunes a viernes', d.weekend && 'fines de semana'].filter(Boolean).join(' y ')}, ${hour(d.from)} a ${hour(d.to).toLowerCase()}`], ['Precio', `${money(d.price)} la hora. Recibes ${money(Math.round(d.price * (1 - COMMISSION / 100)))}`]].map(([k, v]) => (
              <div key={k} className="grid grid-cols-[8.5rem_1fr] gap-3 py-3"><dt className="text-soft">{k}</dt><dd className="font-semibold">{v}</dd></div>
            ))}
          </dl>
          <fieldset>
            <legend className="text-sm font-bold">Antes de enviar</legend>
            <label className={check}><input type="checkbox" className="size-5 shrink-0 accent-signal" checked={d.owner} aria-invalid={Boolean(errors.owner)} onChange={(x) => put({ owner: x.target.checked })} />Soy dueño del espacio o tengo permiso escrito para ofrecerlo.</label>
            {errors.owner && <p role="alert" className="text-sm font-semibold text-stop">{errors.owner}</p>}
            {d.type === 'edificio' && <label className={check}><input type="checkbox" className="size-5 shrink-0 accent-signal" checked={d.building} aria-invalid={Boolean(errors.building)} onChange={(x) => put({ building: x.target.checked })} />Revisé que el reglamento de copropiedad me permite recibir autos de otras personas.</label>}
            {errors.building && <p role="alert" className="text-sm font-semibold text-stop">{errors.building}</p>}
          </fieldset>
          <Notice title="Qué pasa después">En el servicio real una persona revisaría identidad, documentos y fotos antes de publicar. Aquí podrás simular esa aprobación. No te pedimos documentos.</Notice>
        </>
      )}
      {failed && <Notice tone="stop" role="alert">{failed}</Notice>}
      <div className="flex flex-wrap gap-3">
        <Button type="submit">{step < 2 ? 'Continuar' : 'Enviar a revisión'}</Button>
        {step ? <Button variant="secondary" onClick={() => { setStep(step - 1); setErrors({}); }}>Volver</Button> : <ButtonLink href="/ofrecer" variant="secondary">Volver</ButtonLink>}
      </div>
    </form>
  );
}
