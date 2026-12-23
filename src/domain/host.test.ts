import { describe, expect, it } from 'vitest';
import { hostVenue, monthlyEarnings, validateOffer, validateRules, validateSpace, type HostDraft } from './host';

const draft: HostDraft = {
  type: 'antejardin', name: 'Patio de prueba', reference: 'Pedro de Valdivia con Guillermo Mann', places: 2, covered: true, gate: true,
  weekday: true, weekend: true, from: 9, to: 24, price: 1200, owner: true, building: false,
};
describe('espacios de vecinos', () => {
  it('separa la comisión de lo que recibe la persona', () => {
    const e = monthlyEarnings(1, 12, 1000);
    expect(e).toEqual({ gross: 52000, fee: 7800, net: 44200 });
  });
  it('no publica la numeración de la casa', () => {
    expect(validateSpace({ ...draft, reference: 'Los Aromos 1234' }, true).reference).toBeDefined();
    expect(validateSpace(draft, true)).toEqual({});
    expect(validateSpace(draft, false).place).toBeDefined();
  });
  it('exige permiso, y el reglamento si es un edificio', () => {
    expect(validateRules({ ...draft, owner: false }).owner).toBeDefined();
    expect(validateRules({ ...draft, type: 'edificio' }).building).toBeDefined();
    expect(validateRules(draft)).toEqual({});
    expect(validateOffer({ ...draft, to: 9 }).to).toBeDefined();
  });
  it('parte en revisión, con ubicación aproximada y precio por minuto', () => {
    const v = hostVenue(draft, { name: 'Estadio Nacional', lat: -33.46, lng: -70.61 }, 'mio-1', [0, 1]);
    expect(v).toMatchObject({ rate: 20, capacity: 2, local: { status: 'en-revision' }, address: 'Cerca de Pedro de Valdivia con Guillermo Mann' });
    expect(v.lat).not.toBe(-33.46);
  });
});
