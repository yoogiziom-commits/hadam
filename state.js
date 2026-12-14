// js/engine/state.js
// Centralny stan gry "Łaska Pańska" i funkcje pomocnicze

window.LP = window.LP || {};

LP.PLAYER_COLORS = ['#e53935', '#1e88e5', '#43a047', '#fb8c00'];

LP.state = null;

LP.clone = function(obj) {
  return JSON.parse(JSON.stringify(obj));
};

LP.shuffle = function(arr) {
  const a = arr.slice();
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
};

LP.formatCost = function(cost) {
  if (!cost) return 'Darmowe';
  const parts = [];
  if (cost.coins) parts.push(`${cost.coins}🪙`);
  if (cost.raw) parts.push(`${cost.raw}🪵`);
  if (cost.luxury) parts.push(`${cost.luxury}💎`);
  return parts.length ? parts.join(' ') : 'Darmowe';
};

LP.formatProd = function(prod) {
  if (!prod) return '';
  const parts = [];
  if (prod.coins) parts.push(`+${prod.coins}🪙`);
  if (prod.raw) parts.push(`+${prod.raw}🪵`);
  if (prod.luxury) parts.push(`+${prod.luxury}💎`);
  return parts.join(' ');
};

LP.canAfford = function(player, cost) {
  if (!cost) return true;
  return (player.coins >= (cost.coins || 0)) &&
         (player.raw >= (cost.raw || 0)) &&
         (player.luxury >= (cost.luxury || 0));
};

LP.payCost = function(player, cost) {
  if (!cost) return;
  player.coins -= (cost.coins || 0);
  player.raw -= (cost.raw || 0);
  player.luxury -= (cost.luxury || 0);
};

LP.playerHasTitle = function(playerId, titleId) {
  const t = LP.state.titles.find(x => x.id === titleId);
  return t && t.ownerId === playerId;
};

LP.isMoodActive = function(moodBaseId, playerId) {
  // Podczaszy ignoruje humory króla (poz. i neg.)
  if (playerId !== undefined && LP.playerHasTitle(playerId, 'podczaszy')) {
    return false;
  }
  const pos = LP.state.activeMoodPositive;
  const neg = LP.state.activeMoodNegative;
  const posId = pos ? (pos.baseId || pos.id) : null;
  const negId = neg ? (neg.baseId || neg.id) : null;
  return posId === moodBaseId || negId === moodBaseId;
};

LP.log = function(text, type = 'normal') {
  if (!LP.state) return;
  LP.state.log.unshift({
    turn: LP.state.turn,
    text,
    type,
    time: new Date().toLocaleTimeString('pl-PL', { hour: '2-digit', minute: '2-digit', second: '2-digit' })
  });
  if (LP.state.log.length > 80) LP.state.log.pop();
};

LP.initGame = function(playerNames, options = {}) {
  const count = playerNames.length;
  const startPos = count === 2 ? 0 : (count === 3 ? 2 : 4);

  let uidCounter = 1;
  const nextUid = (prefix) => `${prefix}_${uidCounter++}`;

  // Budowanie 4 talii prowincji
  const provinceDecks = {};
  for (const factionKey of Object.keys(LP.PROVINCE_CARD_TEMPLATES)) {
    const cards = [];
    for (const tpl of LP.PROVINCE_CARD_TEMPLATES[factionKey]) {
      for (let i = 0; i < (tpl.copies || 2); i++) {
        const card = LP.clone(tpl);
        card.uid = nextUid(tpl.templateId);
        // ~28% kart ma symbol Talii Wydarzeń na awersie/rewersie po odsłonięciu
        card.hasEventSymbol = Math.random() < 0.28;
        cards.push(card);
      }
    }
    provinceDecks[factionKey] = LP.shuffle(cards);
    // Pierwsza karta na starcie bez symbolu wydarzenia, żeby nie odpalić przed 1. akcją
    if (provinceDecks[factionKey].length > 0) {
      provinceDecks[factionKey][0].hasEventSymbol = false;
    }
  }

  const players = playerNames.map((name, idx) => {
    const starterDeck = LP.STARTER_CARDS.map(c => {
      const copy = LP.clone(c);
      copy.uid = nextUid(`p${idx}_start`);
      return copy;
    });
    return {
      id: idx,
      name: name.trim() || `Baron ${idx + 1}`,
      color: LP.PLAYER_COLORS[idx % LP.PLAYER_COLORS.length],
      trackPos: startPos,
      coins: 3,
      raw: 0,
      luxury: 0,
      influenceTokens: 0, // może być ujemne lub dodatnie
      deck: LP.shuffle(starterDeck),
      hand: [],
      built: [],
      bought: [],
      discard: [],
      passed: false,
      raidsUsedThisTurn: 0,
      consecutiveFlipsWithoutBuy: 0,
      dicePenaltyThisTurn: 0,
      clergyTaxedBy: null // ID gracza, który rzucił na niego Zakon Braci Łysiejących
    };
  });

  LP.state = {
    turn: 0,
    phase: 'INIT', // INIT, ACTIONS, RAID, GAME_OVER
    hotSeatPrivacy: !!options.hotSeatPrivacy,
    players,
    activePlayerIdx: 0,
    passOrder: [],
    provinceDecks,
    eventDeck: LP.shuffle(LP.clone(LP.EVENTS)),
    eventDiscard: [],
    moodPosDeck: LP.shuffle(LP.clone(LP.MOODS_POSITIVE)),
    moodNegDeck: LP.shuffle(LP.clone(LP.MOODS_NEGATIVE)),
    activeMoodPositive: null,
    activeMoodNegative: null,
    isFinalTurn: false,
    titles: LP.TITLES.map(t => ({ ...LP.clone(t), ownerId: null, coinsOnTitle: 0 })),
    pendingEvent: false,
    winnerIds: [],
    log: []
  };

  LP.log(`🏰 Rozpoczęto grę „Łaska Pańska” dla ${count} baronów! Start na polu ${startPos}.`, 'system');
  LP.startNewTurn();
};
