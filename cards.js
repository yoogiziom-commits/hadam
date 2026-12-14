// js/data/cards.js
// Definicje wszystkich kart w grze "Łaska Pańska"
// Struktura kosztu / produkcji: { coins: 0, raw: 0, luxury: 0 }

window.LP = window.LP || {};

LP.FACTIONS = {
  base:        { id: 'base',        name: 'WŁOŚCI BAZOWE', color: '#8d6e63', icon: '🏡' },
  chlopstwo:   { id: 'chlopstwo',   name: 'CHŁOPSTWO',     color: '#2e7d32', icon: '🌾' },
  mieszczanstwo:{ id: 'mieszczanstwo', name: 'MIESZCZAŃSTWO', color: '#f9a825', icon: '⚖️' },
  rycerstwo:   { id: 'rycerstwo',   name: 'RYCERSTWO',     color: '#c62828', icon: '⚔️' },
  kler:        { id: 'kler',        name: 'KLER',          color: '#6a1b9a', icon: '⛪' }
};

// 5 identycznych kart startowych każdego gracza (Etap I - 1. tura)
LP.STARTER_CARDS = [
  {
    id: 'pola_start_1',
    templateId: 'pola_uprawne',
    name: 'Pola uprawne',
    faction: 'chlopstwo',
    art: '🌾',
    buyCost: { coins: 1 },
    buildCost: {},
    production: { raw: 1 },
    influence: 0,
    effectText: 'Podstawowe poletko rzepy i kapusty.',
    flavor: '„Orka od świtu, a podatki i tak zjedzą połowę!”',
    isStarter: true
  },
  {
    id: 'pola_start_2',
    templateId: 'pola_uprawne',
    name: 'Pola uprawne',
    faction: 'chlopstwo',
    art: '🌾',
    buyCost: { coins: 1 },
    buildCost: {},
    production: { raw: 1 },
    influence: 0,
    effectText: 'Podstawowe poletko rzepy i kapusty.',
    flavor: '„Ziemia rodzi, chłop płacze, baron liczy grosze.”',
    isStarter: true
  },
  {
    id: 'pola_start_3',
    templateId: 'pola_uprawne',
    name: 'Pola uprawne',
    faction: 'chlopstwo',
    art: '🌾',
    buyCost: { coins: 1 },
    buildCost: {},
    production: { raw: 1 },
    influence: 0,
    effectText: 'Podstawowe poletko rzepy i kapusty.',
    flavor: '„Byle grad nie spadł przed poborcą!”',
    isStarter: true
  },
  {
    id: 'kram_start_1',
    templateId: 'kram_wiejski',
    name: 'Kramik z rzepą',
    faction: 'mieszczanstwo',
    art: '🪙',
    buyCost: { coins: 1 },
    buildCost: {},
    production: { coins: 1 },
    influence: 0,
    effectText: 'Skromny handel przy gościńcu.',
    flavor: '„Świeża rzepa! Prawie bez robaków!”',
    isStarter: true
  },
  {
    id: 'pacholek_start_1',
    templateId: 'pacholek',
    name: 'Pachołek z widłami',
    faction: 'rycerstwo',
    art: '🔱',
    buyCost: { coins: 1 },
    buildCost: {},
    production: {},
    influence: 0,
    raidBonus: 1,
    effectText: '+1 pkt do wyniku walki podczas najazdu lub obrony.',
    flavor: '„Widły ma trzy zęby, więc to prawie jak trójząb!”',
    isStarter: true
  }
];

// Szablony kart w 4 Taliach Prowincji
// copies = ile kopii trafia do talii podczas rozgrywki
LP.PROVINCE_CARD_TEMPLATES = {
  chlopstwo: [
    // === KARTY Z PDF ===
    {
      templateId: 'pola_uprawne',
      name: 'Pola uprawne',
      faction: 'chlopstwo',
      art: '🌾',
      buyCost: { coins: 1 },
      buildCost: {},
      production: { raw: 1 },
      influence: 0,
      effectText: 'Produkcja: +1 Surowiec.',
      flavor: '„Zasiejesz grosz, zbierzesz worek brukwi.”',
      copies: 4
    },
    {
      templateId: 'mlyn',
      name: 'Młyn',
      faction: 'chlopstwo',
      art: '⚙️',
      buyCost: { raw: 1 },
      buildCost: { raw: 1 },
      production: { raw: 2 },
      influence: 0,
      effectId: 'mlyn_extra_build',
      effectText: 'Efekt: Gdy wybudujesz Młyn, możesz wybudować drugą kartę Chłopstwa z ręki od razu (jeśli Cię na nią stać).',
      flavor: '„Miele mąkę, plotki i palce nieostrożnych czeladników.”',
      copies: 3
    },
    // [PROTOTYP - DO BALANSU]
    {
      templateId: 'karczma_pod_knurem',
      name: 'Karczma Pod Knurem',
      faction: 'chlopstwo',
      art: '🍺',
      buyCost: { coins: 1, raw: 1 },
      buildCost: { raw: 1 },
      production: { coins: 2 },
      influence: 0,
      effectText: 'Produkcja: +2 Monety.',
      flavor: '„Piwo rozwodnione, ale za to bójki gratis!”',
      copies: 3
    }
  ],

  mieszczanstwo: [
    // === KARTY Z PDF ===
    {
      templateId: 'zlotnik',
      name: 'Złotnik',
      faction: 'mieszczanstwo',
      art: '💍',
      buyCost: { coins: 1, raw: 1 },
      buildCost: { raw: 2 },
      production: { luxury: 1, coins: 1 },
      influence: 1,
      effectText: 'Produkcja: +1 Luksusowe, +1 Moneta. +1 Wpływ.',
      flavor: '„Złoto nie śmierdzi, szczególnie cudze.”',
      copies: 3
    },
    {
      templateId: 'ciesla',
      name: 'Cieśla',
      faction: 'mieszczanstwo',
      art: '🪚',
      buyCost: { coins: 1 },
      buildCost: { raw: 2, coins: 1 },
      production: { luxury: 2 },
      influence: 0,
      effectId: 'ciesla_bonus_influence',
      effectText: 'Efekt: Twoje wybudowane karty Mieszczaństwa zapewniają na koniec tury +1 dodatkowy Wpływ (jeśli mają jakiś bazowy).',
      flavor: '„Dwa razy mierz, raz tnij, trzy razy wystawiaj rachunek.”',
      copies: 3
    },
    // [PROTOTYP - DO BALANSU]
    {
      templateId: 'kupiec_korzenny',
      name: 'Kupiec Korzenny',
      faction: 'mieszczanstwo',
      art: '🧂',
      buyCost: { coins: 2 },
      buildCost: { raw: 1 },
      production: { luxury: 1, coins: 2 },
      influence: 1,
      effectText: 'Produkcja: +1 Luksusowe, +2 Monety. +1 Wpływ.',
      flavor: '„Pieprz droższy od złota, a w smaku jak kurz!”',
      copies: 3
    }
  ],

  rycerstwo: [
    // === KARTY Z PDF ===
    {
      templateId: 'pospolite_ruszenie',
      name: 'Pospolite ruszenie',
      faction: 'rycerstwo',
      art: '🛡️',
      buyCost: { raw: 2, luxury: 2 },
      buildCost: {},
      production: {},
      influence: 0,
      effectId: 'pospolite_ruszenie',
      effectText: 'Efekt: +1 pkt do wyniku walki za każdą Twoją wybudowaną kartę Rycerstwa. Po wygranej walce dobierz kartę ze swojego decku.',
      flavor: '„Ruszamy na wojnę! Byle przed obiadem wrócić!”',
      copies: 3
    },
    {
      templateId: 'ser_godwin',
      name: 'Ser Godwin herbu Ementaler',
      faction: 'rycerstwo',
      art: '🧀',
      buyCost: { luxury: 2 },
      buildCost: { luxury: 1 },
      production: {},
      influence: 0,
      raidDice: 1,
      effectId: 'ser_godwin_defense',
      effectText: 'Efekt: +1 kość przy najazdach i obronie. Gdy się bronisz, przed rzutem wyklucz 1 kartę Rycerstwa przeciwnika z walki.',
      flavor: '„Moja zbroja ma dziury, ale mój honor pachnie wybornie!”',
      copies: 3
    },
    // [PROTOTYP - DO BALANSU] — inspirowany grafiką referencyjną #1!
    {
      templateId: 'rycerz_bledny',
      name: 'Rycerz Błędny',
      faction: 'rycerstwo',
      art: '🐔',
      buyCost: { coins: 3 },
      buildCost: { coins: 1 },
      production: {},
      influence: 0,
      raidDice: 1,
      raidBonus: 1,
      effectText: 'Efekt: +1 kość oraz +1 pkt do wyniku walki. (Czasem jedzie tyłem na ośle).',
      flavor: '„Gdzie jest ten smok?! I dlaczego drzewa idą do tyłu?!”',
      copies: 3
    }
  ],

  kler: [
    // === KARTY Z PDF ===
    {
      templateId: 'ksiadz_blazej',
      name: 'Ksiądz Błażej',
      faction: 'kler',
      art: '✝️',
      buyCost: { coins: 2, luxury: 1 },
      buildCost: { coins: 3 },
      production: {},
      influence: 3,
      effectId: 'ksiadz_blazej_shield',
      effectText: 'Efekt: Jeśli przegrasz najazd, oddajesz o 1 element mniej. +3 Wpływ.',
      flavor: '„Błogosławieni ubodzy, bo im mniej zabiorą w najeździe.”',
      copies: 3
    },
    {
      templateId: 'zakon_lysiejacych',
      name: 'Zakon Braci Łysiejących',
      faction: 'kler',
      art: '👨‍🦲',
      buyCost: {},
      buildCost: { raw: 2 },
      production: {},
      influence: 0,
      effectId: 'zakon_lysiejacych',
      effectText: 'Efekt: Wybierz gracza — gdy wybuduje kartę Kleru w tej turze, oddaje Ci pierwsze 2 pkt wpływu z niej. Masz -1 kość w tej turze. Dobierz 1 kartę z decku.',
      flavor: '„Tonsura błyszczy w słońcu, oślepiając grzeszników!”',
      copies: 3
    },
    // [PROTOTYP - DO BALANSU]
    {
      templateId: 'opactwo_wina',
      name: 'Opactwo Mszalnego Wina',
      faction: 'kler',
      art: '🍷',
      buyCost: { coins: 2 },
      buildCost: { coins: 2 },
      production: { luxury: 1 },
      influence: 2,
      effectText: 'Produkcja: +1 Luksusowe. +2 Wpływ.',
      flavor: '„Dla celów wyłącznie liturgicznych, Wielmożny Panie.”',
      copies: 3
    }
  ]
};
