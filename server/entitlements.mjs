// Co klient ma wykupione (z opłaconych zamówień w bieżącej edycji). Admin pomija ten mechanizm.
import { listOrdersByEmail } from './orderStore.mjs';
import { PRO_PACKAGE } from './products.mjs';
import { EDITION } from './edition.mjs';

// 23.11.2026 + 91 dni = 22.02.2027, czyli tyle, ile dostała pierwsza grupa.
export const ACCESS_DAYS = 91;

/**
 * Koniec dostępu klienta: 91 dni od opłacenia pierwszego zamówienia w tej edycji (do końca dnia),
 * ale nigdy wcześniej niż koniec edycji. Bez zamówienia: koniec edycji.
 * @returns {number} znacznik czasu w ms
 */
export function accessEndFor(paidOrders) {
  const editionEnd = Date.parse(EDITION.endISO);
  const starts = paidOrders.map((o) => Date.parse(o.paidAt || o.createdAt)).filter(Number.isFinite);
  if (!starts.length) return editionEnd;
  const day = new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Warsaw' }).format(Math.min(...starts)); // RRRR-MM-DD
  const last = new Date(Date.parse(day + 'T00:00:00Z') + ACCESS_DAYS * 24 * 3600 * 1000).toISOString().slice(0, 10);
  return Math.max(editionEnd, Date.parse(last + 'T23:59:59+01:00'));
}

/** @returns {Promise<{masterclass: boolean, system: boolean, pakiety: string[], accessEnd: number}>} */
export async function entitlementsFor(email) {
  const orders = (await listOrdersByEmail(email)).filter(
    (o) => o.status === 'paid' && (!o.edycja || o.edycja === EDITION.name)
  );
  return {
    // Masterclass: dodatek (płatny albo gratis z linku) albo pakiet PRO (zawiera pełny zakres).
    masterclass: orders.some((o) => o.addonMasterclass === true || o.pakiet === PRO_PACKAGE),
    // Szczęście, Finanse i Duchowość: tylko Kompletny System i PRO (Fundament = Wstęp + Dyscyplina).
    system: orders.some((o) => o.pakiet === 'Kompletny System' || o.pakiet === PRO_PACKAGE),
    pakiety: [...new Set(orders.map((o) => o.pakiet))],
    accessEnd: accessEndFor(orders),
  };
}
