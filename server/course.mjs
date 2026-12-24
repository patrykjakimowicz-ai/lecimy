// Treść kursu - mieszka WYŁĄCZNIE na serwerze. Panel dostaje stąd tylko to, co jest odblokowane
// (zablokowany moduł wychodzi bez tytułów lekcji i bez linków do wideo).
//
// Wideo: YouTube = pełny adres embed; Bunny Stream = https://iframe.mediadelivery.net/embed/{library}/{videoId}.
// Zamień PLACEHOLDER_VIDEO i materials na prawdziwe, kiedy filmy będą wgrane.
//
// unlockISO  - kiedy moduł się odblokowuje (liczone od startu edycji 20.11.2026).
// hold       - (na module) true = moduł zablokowany ręcznie mimo upływu unlockISO (admin dalej go widzi). holdLabel to tekst na kłódce.
// requires   - (na module albo na pojedynczej lekcji) 'masterclass': tylko dla kupujących dodatek Masterclass Wdrożeniowy (albo PRO).
//              'system': tylko pakiety Kompletny System i PRO (Fundament ma wyłącznie Wstęp i Dyscyplinę).
const V = 'https://www.youtube-nocookie.com/embed/Ib6mamWQEME'; // zaślepka
const L = (num, title, description = '', video = V) => ({ id: 'l' + num.replace('.', '_'), num, title, description, video, materials: [] });
const TOOL = (file, label) => ({ label, url: '/narzedzia/' + file }); // narzędzie wdrożeniowe (PDF w public/narzedzia)
const BUNNY = (videoId) => `https://iframe.mediadelivery.net/embed/815715/${videoId}`; // biblioteka Bunny: Lecimy

export const COURSE = [
  {
    id: 'wstep',
    title: '1. Wstęp',
    unlockISO: '2026-11-20T00:00:00+01:00',
    unlockLabel: '20 listopada 2026',
    lessons: [
      L('1.1', 'Wstęp do programu', 'Jak korzystać z platformy i jak przejść program, żeby wyciągnąć z niego maksimum.', BUNNY('2b1a50c1-14ca-457f-9e53-22541fff176f')),
      { ...L('M', 'Masterclass Wdrożeniowy', 'Wdrożenie wszystkiego krok po kroku, razem ze mną.', BUNNY('a2a22653-d031-47b9-8b24-8d3175cbb63b')), materials: [TOOL('Lecimy_Narzedzie_Protokol_startowy.pdf', 'Narzędzie: Protokół startowy')], requires: 'masterclass', requiresLabel: 'Dostępny w dodatku Masterclass Wdrożeniowy' },
    ],
  },
  {
    id: 'dyscyplina',
    title: '2. Dyscyplina',
    unlockISO: '2026-11-20T00:00:00+01:00',
    unlockLabel: '20 listopada 2026',
    lessons: [
      { ...L('2.1', 'Mit motywacji i ekonomia siły woli', '', BUNNY('a11e7a30-2e46-4ff7-80df-08d608ff7cd3')), materials: [TOOL('Lecimy_Narzedzie_2.1_Arkusz_srodowiska.pdf', 'Narzędzie: Arkusz środowiska')] },
      { ...L('2.2', 'Protokół Startowy', '', BUNNY('81cea5db-8f05-47c1-a4a7-1bc6c1a48b6e')), materials: [TOOL('Lecimy_Narzedzie_2.2_Karta_porannej_sekwencji.pdf', 'Narzędzie: Karta porannej sekwencji')] },
      { ...L('2.3', 'Wieczorna rutyna i Architektura środowiska', '', BUNNY('ac6ec703-3a62-4735-96a2-55aa89fd9a7b')), materials: [TOOL('Lecimy_Narzedzie_2.3_Kolo_ratunkowe_na_overthinking.pdf', 'Narzędzie: Koło ratunkowe na overthinking')] },
      { ...L('2.4', 'Jak stać się najlepszą wersją siebie?', '', BUNNY('3f847074-81ef-4e2a-bcd2-0f00abc0a796')), materials: [TOOL('Lecimy_Narzedzie_2.4_Formularz_odpowiedzialnosci.pdf', 'Narzędzie: Formularz odpowiedzialności')] },
      { ...L('2.5', '„Dlaczego” to robisz?', '', BUNNY('bc91af50-6f11-405e-817c-9496203c3044')), materials: [TOOL('Lecimy_Narzedzie_2.5_Moje_prawdziwe_dlaczego.pdf', 'Narzędzie: Moje prawdziwe „dlaczego”')] },
      { ...L('2.6', 'Architektura kryzysowa i zarządzanie błędem', '', BUNNY('a5413cb9-1772-42ef-b02b-dc5679ebeb7e')), materials: [TOOL('Lecimy_Narzedzie_2.6_Czarna_skrzynka_i_plan_awaryjny.pdf', 'Narzędzie: Czarna skrzynka i plan awaryjny')] },
      { ...L('2.7', 'Mechanizmy, które decydują, czy odniesiesz sukces', '', BUNNY('c54b6783-e604-476b-b51d-73f4df7a3d47')), materials: [TOOL('Lecimy_Narzedzie_2.7_Habit_tracker.pdf', 'Narzędzie: Habit tracker')] },
    ],
  },
  {
    id: 'szczescie',
    requires: 'system',
    requiresLabel: 'Dostępny w pakiecie Kompletny System',
    title: '3. Szczęście',
    unlockISO: '2026-12-20T00:00:00+01:00',
    unlockLabel: '20 grudnia 2026',
    lessons: [
      { ...L('3.1', 'Anatomia Szczęścia – Dlaczego wciąż gonisz horyzont?', '', BUNNY('bc3f93da-cd3b-454d-8915-efea5a096568')), materials: [TOOL('Lecimy_Karta_3.1_Hedonia_i_eudaimonia.pdf', 'Karta wdrożeniowa: Hedonia i eudajmonia')] },
      { ...L('3.2', 'Wdzięczność, czyli jak zablokować ewolucyjny błąd oprogramowania', '', BUNNY('9778a419-73af-4ed2-a7d9-349e38a56559')), materials: [TOOL('Lecimy_Karta_3.2_Dziennik_wdziecznosci.pdf', 'Karta wdrożeniowa: Dziennik wdzięczności')] },
      { ...L('3.3', 'Sztuka odpuszczania: Dlaczego twoja wartość nie zależy od tego, ile zrobisz', '', BUNNY('13357cd4-ce08-49c7-8bc9-e7e2b8d70f48')), materials: [TOOL('Lecimy_Karta_3.3_Bezuzyteczna_godzina.pdf', 'Karta wdrożeniowa: Bezużyteczna godzina')] },
      { ...L('3.4', 'Zmiana biegu na „Tu i Teraz”', '', BUNNY('0d69e6a7-4f7c-46d6-8801-9007be896022')), materials: [TOOL('Lecimy_Karta_3.4_Tu_i_teraz.pdf', 'Karta wdrożeniowa: Tu i teraz')] },
      { ...L('3.5', 'Szczęście w trakcie burzy. Jak przetrwać kryzys?', '', BUNNY('1f3ea663-398c-41a7-b02b-dcf83af0367c')), materials: [TOOL('Lecimy_Karta_3.5_Kolo_ratunkowe.pdf', 'Karta wdrożeniowa: Koło ratunkowe')] },
      { ...L('3.6', 'Prawdziwe Spełnienie – Zrzucenie maski i siła dawania', '', BUNNY('50bcf22d-ccfe-4e55-a102-8b2e19ef7c09')), materials: [TOOL('Lecimy_Karta_3.6_Maska_i_bezinteresowna_pomoc.pdf', 'Karta wdrożeniowa: Maska i bezinteresowna pomoc')] },
    ],
  },
  {
    id: 'finanse',
    requires: 'system',
    requiresLabel: 'Dostępny w pakiecie Kompletny System',
    title: '4. Finanse',
    unlockISO: '2026-12-20T00:00:00+01:00',
    unlockLabel: '20 grudnia 2026',
    lessons: [
      { ...L('4.1', 'Psychologia Pieniądza, Mindset & Dekonstrukcja Ego', '', BUNNY('ad66f276-7ec4-4810-a079-517754f642db')), materials: [TOOL('Lecimy_Narzedzie_4.1_Pieniadze_bez_ego.pdf', 'Narzędzie: Pieniądze bez ego')] },
      { ...L('4.2', 'Architektura Przedsiębiorstwa, Zysk & Dźwignia', '', BUNNY('1fae9817-3b4d-4bf1-882a-d24a13431b00')), materials: [TOOL('Lecimy_Narzedzie_4.2_Przeswietlenie_firmy.pdf', 'Narzędzie: Prześwietlenie firmy')] },
      { ...L('4.3', 'Inżynieria Ceny & Psychologia Sprzedaży', '', BUNNY('fc04fe47-be2a-4507-a109-d81f209b4b42')), materials: [TOOL('Lecimy_Narzedzie_4.3_Moja_oferta_w_trzech_wariantach.pdf', 'Narzędzie: Moja oferta w trzech wariantach')] },
      { ...L('4.4', 'Sztuka Negocjacji, Obrona Marży & Egzekucja', '', BUNNY('10a1feb1-b45b-4509-953e-d90c5c48d563')), materials: [TOOL('Lecimy_Narzedzie_4.4_Karta_przed_negocjacjami.pdf', 'Narzędzie: Karta przed negocjacjami')] },
    ],
  },
  {
    id: 'duchowosc',
    requires: 'system',
    requiresLabel: 'Dostępny w pakiecie Kompletny System',
    title: '5. Duchowość',
    unlockISO: '2027-01-20T00:00:00+01:00',
    unlockLabel: '20 stycznia 2027',
    lessons: [
      L('5.1', 'Omówienie działania medytacji, hipnoz, afirmacji etc.'),
      L('5.2', 'XXX'),
      L('5.3', 'XXX'),
      L('5.4', 'Numerologia'),
    ],
  },
];

/**
 * Kurs dla panelu. Zablokowany moduł wychodzi tylko z nazwą i powodem (data albo brak dodatku), bez lekcji i wideo.
 * Admin widzi wszystko; klient - to, na co pozwala data odblokowania i jego zakupy (entitlements).
 */
export function courseFor({ admin, entitlements = {}, now = Date.now() }) {
  const has = (req) => admin || !req || !!entitlements[req];
  return COURSE.map((m) => {
    const open = admin || (now >= Date.parse(m.unlockISO) && !m.hold);
    if (!has(m.requires) || !open) {
      const lockNote = !has(m.requires) ? m.requiresLabel : 'Odblokowanie: ' + (m.holdLabel || m.unlockLabel);
      return { id: m.id, title: m.title, locked: true, lockNote, lessons: [] };
    }
    // Pojedyncza lekcja bez uprawnień: tylko tytuł i kłódka, bez wideo i opisu.
    const lessons = m.lessons.map((l) =>
      has(l.requires) ? l : { id: l.id, num: l.num, title: l.title, locked: true, lockNote: l.requiresLabel }
    );
    return { id: m.id, title: m.title, locked: false, lessons };
  });
}
