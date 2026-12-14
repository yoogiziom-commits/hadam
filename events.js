// js/data/events.js
// Karty Wydarzeń (odkrywane po symbolu Talii Wydarzeń na karcie Prowincji)

window.LP = window.LP || {};

LP.EVENTS = [
  // === Z PDF ===
  {
    id: 'urodzaj',
    name: 'Urodzaj',
    art: '☀️',
    description: 'Tego roku lato obfitowało w słońce. Każdy gracz pobiera 1 surowiec za każdą wybudowaną kartę Chłopstwa.',
    flavor: '„Nawet kapusta urosła większa niż głowa sołtysa!”'
  },
  {
    id: 'objazd_ziem',
    name: 'Objazd ziem',
    art: '👑',
    description: 'Król wybiera się na objazd po włościach: każdy gracz wydaje 1 dobro luksusowe; jeśli nie ma, otrzymuje -1 wpływ.',
    flavor: '„Pochowajcie dziurawe gacie, Majestat nadjeżdża!”'
  },
  {
    id: 'niech_poleje_sie_krew',
    name: 'Niech poleje się krew!',
    art: '🐗',
    description: 'Arcymagnificencja Knur chce sprawdzić Cię w boju. Aktywny gracz wybiera innego gracza, który natychmiast go atakuje (wypowiada najazd). Aktywny gracz ma -1 kość (nie mniej niż 1).',
    flavor: '„Pokażcie mi trochę rycerskiego łomotu, bo zasypiam!”'
  },
  // [PROTOTYP - DO BALANSU] — powtórki dla płynnej grywalności
  {
    id: 'urodzaj_2',
    baseId: 'urodzaj',
    name: 'Urodzaj',
    art: '☀️',
    description: 'Tego roku lato obfitowało w słońce. Każdy gracz pobiera 1 surowiec za każdą wybudowaną kartę Chłopstwa.',
    flavor: '„Spichlerze pękają w szwach!”'
  },
  {
    id: 'objazd_ziem_2',
    baseId: 'objazd_ziem',
    name: 'Objazd ziem',
    art: '👑',
    description: 'Król wybiera się na objazd po włościach: każdy gracz wydaje 1 dobro luksusowe; jeśli nie ma, otrzymuje -1 wpływ.',
    flavor: '„Król zapytał o wino. Podano mu ocet. Źle to wróży.”'
  }
];
