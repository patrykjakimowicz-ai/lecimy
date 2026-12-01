// Wysyłka e-maila z dostępem do programu po potwierdzonej płatności.
// Wymaga danych SMTP w .env (patrz .env.example). Można użyć np. skrzynki
// firmowej, Gmaila (hasło aplikacji) albo usługi transakcyjnej (Resend, SendGrid, Mailgun...).

import nodemailer from 'nodemailer';
import { resolve4 } from 'node:dns/promises';
import { EDITION } from './edition.mjs';
import { LEGAL_VERSIONS } from './legalVersions.mjs';
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

// Adres kontaktowy (ten sam co na stronie i w regulaminie) - na niego trafiają odpowiedzi klientów,
// niezależnie od skrzynki, z której wysyłamy (SMTP_FROM / SMTP_USER).
const CONTACT_EMAIL = 'lecimyposwoje2020@gmail.com';

let transporter = null;

// Render nie ma wychodzącego IPv6, a nodemailer potrafi wybrać adres AAAA (błąd ENETUNREACH).
// Dlatego sami rozwiązujemy nazwę hosta do IPv4 i łączymy się po adresie IP
// (tls.servername zapewnia poprawną weryfikację certyfikatu).
async function getTransporter() {
  if (transporter) return transporter;

  const { SMTP_HOST, SMTP_PORT, SMTP_USER, SMTP_PASS } = process.env;
  if (!SMTP_HOST || !SMTP_USER || !SMTP_PASS) {
    throw new Error(
      'Brak konfiguracji SMTP w .env (SMTP_HOST / SMTP_USER / SMTP_PASS) - nie mogę wysłać e-maila. Zobacz .env.example.'
    );
  }

  let host = SMTP_HOST;
  try {
    const [ip] = await resolve4(SMTP_HOST);
    if (ip) host = ip;
  } catch {
    // brak rekordu A - spróbujemy połączyć się po nazwie
  }

  transporter = nodemailer.createTransport({
    host,
    port: Number(SMTP_PORT || 587),
    secure: Number(SMTP_PORT) === 465,
    auth: { user: SMTP_USER, pass: SMTP_PASS },
    tls: { servername: SMTP_HOST },
    connectionTimeout: 15000,
    greetingTimeout: 15000,
    socketTimeout: 20000,
  });

  return transporter;
}

const NAMED_ENTITIES = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ', larr: '←', rarr: '→', ndash: '-', mdash: '-', hellip: '…', bdquo: '„', ldquo: '“', rdquo: '”', laquo: '«', raquo: '»', copy: '©', middot: '·' };
function decodeEntity(ent, original) {
  if (ent[0] === '#') {
    const code = ent[1].toLowerCase() === 'x' ? parseInt(ent.slice(2), 16) : parseInt(ent.slice(1), 10);
    return Number.isFinite(code) ? String.fromCodePoint(code) : original;
  }
  return Object.prototype.hasOwnProperty.call(NAMED_ENTITIES, ent) ? NAMED_ENTITIES[ent] : original;
}

// Wersja tekstowa maila (lepsza dostarczalność: filtry antyspamowe wolą wiadomości multipart).
function htmlToText(html) {
  return String(html)
    .replace(/<a [^>]*href="([^"]+)"[^>]*>(.*?)<\/a>/gis, (m, href, label) => (label.trim() === href ? href : `${label} (${href})`))
    .replace(/<(br|\/p|\/li|\/h\d|\/div|\/tr)[^>]*>/gi, '\n')
    .replace(/<li[^>]*>/gi, '- ')
    .replace(/<[^>]+>/g, '')
    .replace(/&(#x?[0-9a-f]+|[a-z]+);/gi, (all, ent) => decodeEntity(ent, all))
    .replace(/[ \t]+/g, ' ')
    .replace(/\n[ \t]+/g, '\n')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}

// Treść regulaminu i polityki w załączniku: przekazanie na trwałym nośniku (art. 15 ustawy o prawach konsumenta).
// Pliki czytamy z public/ (ta sama wersja, którą klient widział na stronie).
const PUBLIC_DIR = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'public');

async function legalAttachment(htmlFile, label, version) {
  try {
    const raw = await readFile(path.join(PUBLIC_DIR, htmlFile), 'utf8');
    const m = raw.match(/<section class="legal">([\s\S]*?)<\/section>/);
    const body = htmlToText((m ? m[1] : raw).replace(/<a [^>]*class="legal__back"[^>]*>.*?<\/a>/is, ''));
    return {
      filename: `${label}-Lecimy-po-swoje-${version}.txt`,
      content: `${label} - Lecimy po swoje (wersja ${version})\nPEEWEE Sp. z o.o., NIP 9452314380\n\n${body}\n`,
      contentType: 'text/plain; charset=utf-8',
    };
  } catch (err) {
    console.error('[mailer] nie udało się dołączyć dokumentu', htmlFile, err.message);
    return null;
  }
}

async function legalAttachments() {
  const list = await Promise.all([
    legalAttachment('regulamin.html', 'Regulamin', LEGAL_VERSIONS.regulamin),
    legalAttachment('polityka-prywatnosci.html', 'Polityka-prywatnosci', LEGAL_VERSIONS.polityka),
  ]);
  return list.filter(Boolean);
}

const GROUP_URL = 'https://t.me/+Lu4L3C6b8Q9kZmJk'; // grupa uczestników (wejście akceptowane ręcznie)

function fmtPln(grosze) {
  return (grosze / 100).toFixed(2).replace('.', ',') + ' zł';
}

const VAT_RATE = 23; // stawka VAT w %, kwoty na stronie są brutto

function vatAmount(grosze) {
  return Math.round((grosze * VAT_RATE) / (100 + VAT_RATE));
}

function orderNumber(order) {
  return String(order.sessionId || '').slice(0, 8).toUpperCase();
}

export async function sendOrderConfirmationEmail(order) {
  const from = process.env.SMTP_FROM || process.env.SMTP_USER;
  const siteUrl = process.env.SITE_URL || process.env.PUBLIC_URL || 'http://localhost:3000';
  const loginUrl = `${siteUrl}/logowanie.html`;
  const regulaminUrl = `${siteUrl}/regulamin.html`;
  const politykaUrl = `${siteUrl}/polityka-prywatnosci.html`;
  const wzorUrl = `${siteUrl}/regulamin.html#wzor-odstapienia`;

  const addonLine = order.addonMasterclass
    ? `<li>Masterclass Wdrożeniowy (${order.masterclassGratis ? 'gratis, zamiast 157 zł' : '+157 zł'}) - znajdziesz go w panelu programu.</li>`
    : '';

  const accessBlock = order.setPasswordUrl
    ? `
      <p>Utworzyliśmy dla Ciebie konto na platformie (login: <strong>${escapeHtml(order.email)}</strong>). Ustaw hasło, klikając poniższy przycisk:</p>
      <p style="margin: 24px 0;">
        <a href="${order.setPasswordUrl}" style="background:#e8780c;color:#111;text-decoration:none;font-weight:bold;padding:14px 24px;border-radius:6px;display:inline-block;">Ustaw hasło i wejdź do programu</a>
      </p>
      <p style="font-size:13px;color:#555;">Link jest jednorazowy i ma ograniczoną ważność. Jeśli wygaśnie, wejdź na
        <a href="${loginUrl}">${loginUrl}</a> i kliknij „Nie pamiętasz hasła?", podając ten adres e-mail - wyślemy nowy link.</p>`
    : `
      <p>Twoje konto na platformie jest już przygotowane (login: <strong>${escapeHtml(order.email)}</strong>).
        Wejdź na <a href="${loginUrl}">${loginUrl}</a>, kliknij „Nie pamiętasz hasła?", podaj ten adres e-mail
        i ustaw hasło z linku, który do Ciebie wyślemy.</p>`;

  const fakturaBlock = order.faktura
    ? `<p><strong>Faktura VAT</strong> zostanie wystawiona na: ${escapeHtml(order.faktura.firma)}, NIP ${escapeHtml(order.faktura.nip)}, ${escapeHtml(order.faktura.ulica)}, ${escapeHtml(order.faktura.kod)} ${escapeHtml(order.faktura.miasto)} i przesłana na ten adres e-mail.</p>`
    : '<p>Jeśli potrzebujesz faktury, napisz do nas, odpowiadając na tę wiadomość, i podaj dane do faktury.</p>';

  const html = `
    <div style="font-family: sans-serif; max-width: 560px; margin: 0 auto; color: #111; line-height: 1.5;">
      <h2>Dziękujemy za zakup, ${escapeHtml(order.imie)}! 🎉</h2>
      <p>Twoja płatność została potwierdzona.</p>
      <p><strong>Zamówienie nr ${orderNumber(order)}</strong></p>
      <ul>
        <li>${escapeHtml(order.pakiet)}</li>
        ${addonLine}
      </ul>
      <p><strong>Kwota brutto:</strong> ${fmtPln(order.amount)} (w tym VAT ${VAT_RATE}%: ${fmtPln(vatAmount(order.amount))})</p>
      <p>Masz <strong>91 dni dostępu od dnia zakupu</strong>.</p>
      ${accessBlock}
      <p><strong>Grupa Lecimy na Telegramie:</strong> <a href="${GROUP_URL}">${GROUP_URL}</a><br/>
        Członków akceptujemy ręcznie, więc ustaw w nazwie profilu imię i nazwisko takie jak w zamówieniu.</p>
      ${fakturaBlock}
      <hr style="border:0;border-top:1px solid #ddd;margin:24px 0;" />
      <p style="font-size:13px;color:#444;"><strong>Potwierdzenie zawarcia umowy.</strong> Zakupiłeś treści cyfrowe niedostarczane na nośniku materialnym. Przed zawarciem umowy wyraziłeś wyraźną zgodę na rozpoczęcie świadczenia przed upływem 14 dni od zawarcia umowy i zostałeś poinformowany, że z chwilą rozpoczęcia świadczenia (udostępnienia materiałów: w dniu rozpoczęcia edycji, tj. ${EDITION.startLabel}, a przy zakupie po tym dniu niezwłocznie po zaksięgowaniu płatności) tracisz prawo odstąpienia od umowy (art. 38 pkt 13 ustawy o prawach konsumenta).
        Zapoznałeś się z <a href="${regulaminUrl}">Regulaminem</a> i <a href="${politykaUrl}">Polityką Prywatności</a>, które akceptowałeś w formularzu zamówienia; ich kopie w obowiązującej wersji znajdziesz w załącznikach do tej wiadomości.
        Wzór formularza odstąpienia (do celów informacyjnych) znajdziesz <a href="${wzorUrl}">w Regulaminie</a>.</p>
      <p>W razie pytań odpisz po prostu na tego maila.</p>
      <p>- Zespół Lecimy po swoje<br/><span style="font-size:12px;color:#666;">PEEWEE Sp. z o.o., ul. Złota 7/28, 00-019 Warszawa, NIP 9452314380</span></p>
    </div>
  `;

  const t = await getTransporter();
  await t.sendMail({
    from,
    to: order.email,
    replyTo: CONTACT_EMAIL,
    attachments: await legalAttachments(),
    subject: `Twój dostęp do programu „${order.pakiet}” - Lecimy po swoje (zamówienie ${orderNumber(order)})`,
    html,
    text: htmlToText(html),
  });
}

/**
 * Powiadomienie dla właściciela: nowe opłacone zamówienie (+ dane do faktury) i ewentualne problemy
 * (nie założono konta / nie wysłano maila do klienta). Wymaga zmiennej OWNER_EMAIL; bez niej nic nie robi.
 */
export async function sendOwnerNotification({ order, accountError, mailError, extraProblems = [] }) {
  const to = process.env.OWNER_EMAIL;
  if (!to) return;
  const from = process.env.SMTP_FROM || process.env.SMTP_USER;

  const problems = [];
  if (accountError) problems.push(`⚠️ NIE założono konta klienta: ${escapeHtml(accountError.message)}. Załóż je ręcznie w Supabase (Authentication → Users).`);
  if (mailError) problems.push(`⚠️ NIE wysłano maila do klienta: ${escapeHtml(mailError.message)}. Wyślij dostęp ręcznie.`);
  for (const p of extraProblems) problems.push(`⚠️ ${escapeHtml(p)}`);

  const faktura = order.faktura
    ? `<p><strong>Dane do faktury VAT:</strong><br/>${escapeHtml(order.faktura.firma)}<br/>NIP ${escapeHtml(order.faktura.nip)}<br/>${escapeHtml(order.faktura.ulica)}<br/>${escapeHtml(order.faktura.kod)} ${escapeHtml(order.faktura.miasto)}</p>`
    : '<p>Dane do faktury: klient nie podał (faktura na żądanie).</p>';

  const attr = order.attribution && Object.keys(order.attribution).length
    ? Object.entries(order.attribution).map(([k, v]) => `${escapeHtml(k)}=${escapeHtml(v)}`).join(', ')
    : 'brak (wejście bezpośrednie)';

  const html = `
    <div style="font-family: sans-serif; max-width: 560px; color: #111; line-height: 1.5;">
      <h3>Nowe opłacone zamówienie ${orderNumber(order)}</h3>
      ${problems.length ? `<p style="background:#fff3cd;padding:10px;border-radius:6px;">${problems.join('<br/>')}</p>` : ''}
      <p><strong>${escapeHtml(order.pakiet)}</strong>${order.addonMasterclass ? ` + Masterclass Wdrożeniowy${order.masterclassGratis ? ` (GRATIS, link od: ${escapeHtml(order.masterclassGratis.sprzedawca || '-')})` : ''}` : ''} - ${fmtPln(order.amount)}</p>
      <p>Klient: ${escapeHtml(order.imie)} ${escapeHtml(order.nazwisko)}, ${escapeHtml(order.email)}</p>
      ${order.ofertaPro ? `<p>Oferta indywidualna PRO: ${fmtPln(order.ofertaPro.cena * 100)}, sprzedawca: <strong>${escapeHtml(order.ofertaPro.sprzedawca || 'link z konsoli')}</strong></p>` : ''}
      ${faktura}
      <p>Źródło ruchu: ${attr}</p>
    </div>
  `;

  const t = await getTransporter();
  await t.sendMail({
    from,
    to,
    subject: `${problems.length ? '⚠️ ' : ''}Nowe zamówienie ${orderNumber(order)}: ${order.pakiet} (${fmtPln(order.amount)})`,
    html,
    text: htmlToText(html),
  });
}

/** Powiadomienie właściciela o nowym zgłoszeniu z ankiety PRO (pro.html). */
export async function sendLeadNotification({ lead, crmUrl }) {
  const to = process.env.OWNER_EMAIL;
  if (!to) return;
  const from = process.env.SMTP_FROM || process.env.SMTP_USER;
  const k = lead.kontakt;
  const o = lead.odpowiedzi;
  const SEGMENT = { pro: 'PRO (ma budżet)', downsell: 'Downsell (tańsza opcja)', brak_budzetu: 'Brak budżetu' };

  const html = `
    <div style="font-family: sans-serif; max-width: 560px; color: #111; line-height: 1.5;">
      <h3>Nowe zgłoszenie PRO: ${escapeHtml(k.imie)} ${escapeHtml(k.nazwisko)}</h3>
      <p><strong>Segment:</strong> ${escapeHtml(SEGMENT[lead.segment] || lead.segment)}<br/>
      <strong>Budżet:</strong> ${escapeHtml(o.budzet)}<br/>
      <strong>Start:</strong> ${escapeHtml(o.start)} · <strong>Gotowość:</strong> ${escapeHtml(o.gotowosc)}/10</p>
      <p>Telefon: ${escapeHtml(k.telefon)}<br/>E-mail: ${escapeHtml(k.email)}${k.nick ? `<br/>IG/TikTok: ${escapeHtml(k.nick)}` : ''}</p>
      <p><a href="${escapeHtml(crmUrl)}">Otwórz w CRM</a></p>
    </div>
  `;

  const t = await getTransporter();
  await t.sendMail({
    from,
    to,
    subject: `Nowe zgłoszenie PRO: ${k.imie} ${k.nazwisko} (${SEGMENT[lead.segment] || lead.segment})`,
    html,
    text: htmlToText(html),
  });
}

/**
 * Rezerwacja bezpłatnej konsultacji (konsultacja.html): potwierdzenie dla klienta + powiadomienie właściciela.
 * Oba maile są niezależne - błąd jednego nie blokuje drugiego.
 */
export async function sendConsultationEmails({ lead, crmUrl, przesuniecie }) {
  const from = process.env.SMTP_FROM || process.env.SMTP_USER;
  const k = lead.kontakt;
  // Blok godzin, np. „wtorek, 27 października, 12:00-15:00" (czas polski).
  const c = lead.konsultacja;
  const godz = (iso) => new Date(iso).toLocaleTimeString('pl-PL', { timeZone: 'Europe/Warsaw', hour: '2-digit', minute: '2-digit' });
  const kiedy = new Date(c.termin).toLocaleDateString('pl-PL', { timeZone: 'Europe/Warsaw', weekday: 'long', day: 'numeric', month: 'long' }) +
    `, ${godz(c.termin)}${c.koniec ? `-${godz(c.koniec)}` : ''}`;
  const t = await getTransporter();
  const jobs = [];

  const clientHtml = `
    <div style="font-family: sans-serif; max-width: 560px; color: #111; line-height: 1.5;">
      <h3>Cześć ${escapeHtml(k.imie)}, rozmowa jest umówiona</h3>
      <p><strong>${escapeHtml(kiedy)}</strong> (czas polski)<br/>W tych godzinach zadzwonimy na numer <strong>${escapeHtml(k.telefon)}</strong>. Rozmowa trwa 10-15 minut i jest bezpłatna.</p>
      <p>Przygotuj pytania, które masz przed dołączeniem do Lecimy. Powiemy Ci, od czego zacząć i który pakiet ma sens. Jeśli program nie będzie dla Ciebie, powiemy to wprost.</p>
      <p>Nie pasuje Ci ten termin? Odpisz na tego maila albo zarezerwuj nowy na stronie, a stary zwolnimy.</p>
      <p>Do usłyszenia,<br/>Zespół Lecimy po swoje</p>
    </div>
  `;
  jobs.push(t.sendMail({ from, to: k.email, replyTo: CONTACT_EMAIL, subject: `Rozmowa umówiona: ${kiedy}`, html: clientHtml, text: htmlToText(clientHtml) }));

  const owner = process.env.OWNER_EMAIL;
  if (owner) {
    const ownerHtml = `
      <div style="font-family: sans-serif; max-width: 560px; color: #111; line-height: 1.5;">
        <h3>${przesuniecie ? 'Przesunięta' : 'Nowa'} konsultacja (${escapeHtml(lead.pakiet)}): ${escapeHtml(k.imie)}</h3>
        <p><strong>Termin:</strong> ${escapeHtml(kiedy)}</p>
        <p>Telefon: ${escapeHtml(k.telefon)}<br/>E-mail: ${escapeHtml(k.email)}</p>
        ${lead.konsultacja.problem ? `<p><strong>Największy problem:</strong><br/>${escapeHtml(lead.konsultacja.problem)}</p>` : ''}
        ${lead.konsultacja.pytanie ? `<p><strong>Co go wstrzymuje:</strong><br/>${escapeHtml(lead.konsultacja.pytanie)}</p>` : ''}
        <p><a href="${escapeHtml(crmUrl)}">Otwórz w CRM</a></p>
      </div>
    `;
    jobs.push(t.sendMail({ from, to: owner, subject: `${przesuniecie ? 'Przesunięta' : 'Nowa'} konsultacja: ${k.imie}, ${kiedy}`, html: ownerHtml, text: htmlToText(ownerHtml) }));
  }

  const results = await Promise.allSettled(jobs);
  const failed = results.filter((r) => r.status === 'rejected');
  if (failed.length) throw new Error(failed.map((r) => r.reason && r.reason.message).join('; '));
}

function escapeHtml(str) {
  return String(str).replace(/[&<>"']/g, (c) => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
  }[c]));
}

/**
 * Ogólna wiadomość serwisowa do klienta (np. informacja o zmianie regulaminu).
 * Używana przez tools/powiadom_uczestnikow.mjs. Dołącza wersję tekstową (lepsza dostarczalność).
 */
export async function sendServiceEmail({ to, subject, html, attachments = [] }) {
  const from = process.env.SMTP_FROM || process.env.SMTP_USER;
  const t = await getTransporter();
  await t.sendMail({ from, to, replyTo: CONTACT_EMAIL, subject, html, text: htmlToText(html), attachments });
}

/** Załączniki z aktualną treścią regulaminu i polityki (te same, które dostaje klient po zakupie). */
export async function currentLegalAttachments() {
  return legalAttachments();
}
