// js/data/moods.js
// Humory Monarchy: Kciuk pozytywny (zielony) i Kciuk negatywny (pomarańczowy)
// Ostatnie karty w taliach sygnalizują Znużenie Monarchy (ostatnia pełna tura!)

window.LP = window.LP || {};

LP.MOODS_POSITIVE = [
  {
    id: 'ku_chwale_niebios',
    name: 'Ku chwale Niebios',
    type: 'positive',
    art: '👍⛪',
    description: 'Każda wybudowana karta Kleru w tej turze jest tańsza o 1 element (do wyboru gracza).',
    flavor: '„Król miał dziś proroczy sen o złotych lichtarzach.”'
  },
  {
    id: 'znaj_laske_pana',
    name: 'Znaj łaskę pana',
    type: 'positive',
    art: '👍💰',
    description: 'W tej turze możesz odrzucić minusowe żetony wpływu za monety w stosunku 1:1 (w ramach akcji).',
    flavor: '„Moneta brzęczy, a grzechy znikają jak za dotknięciem różdżki!”'
  },
  // [PROTOTYP - DO BALANSU] — dodatkowe kopie, by gra miała 6 tur przed znużeniem monarchy
  {
    id: 'ku_chwale_niebios_2',
    baseId: 'ku_chwale_niebios',
    name: 'Ku chwale Niebios',
    type: 'positive',
    art: '👍⛪',
    description: 'Każda wybudowana karta Kleru w tej turze jest tańsza o 1 element (do wyboru gracza).',
    flavor: '„Rozgrzeszenie w promocji do końca tygodnia!”'
  },
  {
    id: 'znaj_laske_pana_2',
    baseId: 'znaj_laske_pana',
    name: 'Znaj łaskę pana',
    type: 'positive',
    art: '👍💰',
    description: 'W tej turze możesz odrzucić minusowe żetony wpływu za monety w stosunku 1:1 (w ramach akcji).',
    flavor: '„Królewski skarbiec przyjmuje datki w każdym nominale.”'
  },
  {
    id: 'ku_chwale_niebios_3',
    baseId: 'ku_chwale_niebios',
    name: 'Ku chwale Niebios',
    type: 'positive',
    art: '👍⛪',
    description: 'Każda wybudowana karta Kleru w tej turze jest tańsza o 1 element (do wyboru gracza).',
    flavor: '„Kto stawia kaplice, ten śpi spokojnie.”'
  },
  {
    id: 'znaj_laske_pana_3',
    baseId: 'znaj_laske_pana',
    name: 'Znaj łaskę pana',
    type: 'positive',
    art: '👍💰',
    description: 'W tej turze możesz odrzucić minusowe żetony wpływu za monety w stosunku 1:1 (w ramach akcji).',
    flavor: '„Łaska Pańska na pstrym koniu jeździ, ale złoto zawsze lubi.”'
  }
];

LP.MOODS_NEGATIVE = [
  {
    id: 'migrena',
    name: 'Migrena Jaśnieoświeconego',
    type: 'negative',
    art: '👎🤕',
    description: 'Za każdy wypowiedziany najazd w tej turze od razu otrzymaj -2 wpływów niezależnie od wyniku.',
    flavor: '„Ciszej z tymi mieczami, bo mi korona uwiera!”'
  },
  {
    id: 'kultura_musi_byc',
    name: 'Kultura musi być!',
    type: 'negative',
    art: '👎🎩',
    description: 'Gracze zwracając się do siebie muszą tytułować się „Wielmożny Panie”. Jeśli ktoś zostanie przyłapany: płaci 2 monety do skarbca.',
    flavor: '„Bez „Wielmożnego Pana” nawet nie proś o sól przy stole!”'
  },
  // [PROTOTYP - DO BALANSU] — dodatkowe kopie (6 tur do Znużenia Monarchy)
  {
    id: 'migrena_2',
    baseId: 'migrena',
    name: 'Migrena Jaśnieoświeconego',
    type: 'negative',
    art: '👎🤕',
    description: 'Za każdy wypowiedziany najazd w tej turze od razu otrzymaj -2 wpływów niezależnie od wyniku.',
    flavor: '„Ból głowy po wczorajszym miodzie pitnym.”'
  },
  {
    id: 'kultura_musi_byc_2',
    baseId: 'kultura_musi_byc',
    name: 'Kultura musi być!',
    type: 'negative',
    art: '👎🎩',
    description: 'Gracze zwracając się do siebie muszą tytułować się „Wielmożny Panie”. Jeśli ktoś zostanie przyłapany: płaci 2 monety do skarbca.',
    flavor: '„Etykieta dworska to świętość!”'
  },
  {
    id: 'migrena_3',
    baseId: 'migrena',
    name: 'Migrena Jaśnieoświeconego',
    type: 'negative',
    art: '👎🤕',
    description: 'Za każdy wypowiedziany najazd w tej turze od razu otrzymaj -2 wpływów niezależnie od wyniku.',
    flavor: '„Kto hałasuje pod oknem, traci łaskę!”'
  },
  {
    id: 'kultura_musi_byc_3',
    baseId: 'kultura_musi_byc',
    name: 'Kultura musi być!',
    type: 'negative',
    art: '👎🎩',
    description: 'Gracze zwracając się do siebie muszą tytułować się „Wielmożny Panie”. Jeśli ktoś zostanie przyłapany: płaci 2 monety do skarbca.',
    flavor: '„Savoir-vivre albo sakiewka!”'
  }
];
