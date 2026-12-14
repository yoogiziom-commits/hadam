// js/engine/turn.js
// Przepływ 5 etapów tury oraz zakończenie gry i dogrywki

window.LP = window.LP || {};

LP.drawCards = function(player, count) {
  let drawn = 0;
  for (let i = 0; i < count; i++) {
    if (player.deck.length === 0) break;
    player.hand.push(player.deck.shift());
    drawn++;
  }
  return drawn;
};

// ETAP I: Przygotowanie nowej tury
LP.startNewTurn = function() {
  const s = LP.state;
  s.turn += 1;
  s.phase = 'ACTIONS';
  s.passOrder = [];

  // Odsłonięcie Humorów Monarchy
  if (s.moodPosDeck.length > 0) s.activeMoodPositive = s.moodPosDeck.shift();
  if (s.moodNegDeck.length > 0) s.activeMoodNegative = s.moodNegDeck.shift();

  if (s.moodPosDeck.length === 0 || s.moodNegDeck.length === 0) {
    s.isFinalTurn = true;
    LP.log(`👑 Ostatnie karty Humorów! Znużenie Monarchy — to jest OSTATNIA PEŁNA TURA!`, 'event');
  }

  for (const p of s.players) {
    p.passed = false;
    p.raidsUsedThisTurn = 0;
    p.consecutiveFlipsWithoutBuy = 0;
    p.dicePenaltyThisTurn = 0;
    p.clergyTaxedBy = null;
    LP.drawCards(p, 5);
  }

  s.activePlayerIdx = (s.turn - 1) % s.players.length;
  LP.log(`📜 === TURA ${s.turn} === Humory: [+] ${s.activeMoodPositive?.name || '-'} | [-] ${s.activeMoodNegative?.name || '-'}`, 'system');
};

// Przejście do kolejnego aktywnego gracza po wykonaniu akcji
LP.endPlayerAction = function() {
  const s = LP.state;

  // Sprawdź czy trzeba rozpatrzyć Kartę Wydarzenia po zakończeniu akcji
  if (s.pendingEvent) {
    s.pendingEvent = false;
    LP.triggerNextEvent();
    return; // modal wydarzenia wywoła LP.continueAfterEvent()
  }

  LP.continueAfterEvent();
};

LP.continueAfterEvent = function() {
  const s = LP.state;
  if (s.phase === 'GAME_OVER' || s.phase === 'RAID') return;

  const activePlayers = s.players.filter(p => !p.passed);
  if (activePlayers.length === 0) {
    LP.resolveEndOfTurn();
    return;
  }

  // Znajdź kolejnego gracza, który nie spasował
  let nextIdx = (s.activePlayerIdx + 1) % s.players.length;
  while (s.players[nextIdx].passed) {
    nextIdx = (nextIdx + 1) % s.players.length;
  }
  s.activePlayerIdx = nextIdx;

  if (s.hotSeatPrivacy) {
    LP.showPassDeviceModal(s.players[nextIdx]);
  } else {
    LP.render();
  }
};

// Obliczanie Wpływu gracza w Etapie III
LP.calculatePlayerInfluence = function(player) {
  let total = player.influenceTokens || 0;
  const hasCiesla = player.built.some(c => c.effectId === 'ciesla_bonus_influence');

  for (const card of player.built) {
    let cardInf = card.influence || 0;
    // Efekt Cieśli: wybudowane karty Mieszczaństwa z bazowym wpływem dostają +1
    if (hasCiesla && card.faction === 'mieszczanstwo' && cardInf > 0) {
      cardInf += 1;
    }
    total += cardInf;
  }
  return total;
};

// ETAP III, IV i V
LP.resolveEndOfTurn = function() {
  const s = LP.state;
  LP.log(`⚖️ Etap III: Podsumowanie wpływu baronów...`, 'system');

  const scores = s.players.map(p => ({
    player: p,
    score: LP.calculatePlayerInfluence(p)
  }));

  const maxScore = Math.max(...scores.map(x => x.score));
  const winners = scores.filter(x => x.score === maxScore).map(x => x.player);

  const summaryLines = scores.map(x => `${x.player.name}: ${x.score} pkt`).join(' | ');
  LP.log(`📊 Wyniki wpływu: ${summaryLines}`, 'system');

  // Wyjątek na polu 10: jeśli więcej niż 1 gracz ma wejść na poziom 10 -> pojedynek!
  const enteringTen = winners.filter(p => p.trackPos === 9);
  if (enteringTen.length > 1) {
    LP.log(`⚔️ REMIS PRZY WEJŚCIU NA POZIOM 10! ${enteringTen.map(p => p.name).join(' vs ')} staczają pojedynek o tytuł książęcy!`, 'raid');
    LP.startTiebreakerDuel(enteringTen[0].id, enteringTen[1].id, () => {
      LP.finishTurnAfterInfluence();
    });
    return;
  }

  for (const w of winners) {
    w.trackPos = Math.min(10, w.trackPos + 1);
    LP.log(`⭐ ${w.name} zdobywa łaskę króla i awansuje na pole ${w.trackPos}!`, 'system');
  }

  LP.finishTurnAfterInfluence();
};

LP.finishTurnAfterInfluence = function() {
  const s = LP.state;

  // Sprawdź czy ktoś dotarł do poziomu 10
  const reachedTen = s.players.filter(p => p.trackPos >= 10);
  if (reachedTen.length === 1) {
    LP.endGame(reachedTen);
    return;
  } else if (reachedTen.length > 1) {
    LP.startTiebreakerDuel(reachedTen[0].id, reachedTen[1].id, () => {});
    return;
  }

  // ETAP IV: Produkcja (od gracza, który jako OSTATNI zakończył turę)
  LP.log(`🏭 Etap IV: Produkcja (od ostatniego pasującego)...`, 'system');
  const prodOrder = s.passOrder.slice().reverse();
  for (const pid of prodOrder) {
    const p = s.players[pid];
    let addCoins = 0, addRaw = 0, addLux = 0;
    for (const c of p.built) {
      if (c.production) {
        addCoins += c.production.coins || 0;
        addRaw += c.production.raw || 0;
        addLux += c.production.luxury || 0;
      }
    }
    p.coins += addCoins;
    p.raw += addRaw;
    p.luxury += addLux;
    if (addCoins || addRaw || addLux) {
      LP.log(`📦 ${p.name} produkuje: ${LP.formatProd({ coins: addCoins, raw: addRaw, luxury: addLux })}`);
    }
  }

  // ETAP V: Przetasowanie
  LP.log(`🔄 Etap V: Zwrot tytułów Rady Królewskiej i przetasowanie talii.`, 'system');
  for (const t of s.titles) {
    t.ownerId = null;
    t.coinsOnTitle = 0;
  }

  for (const p of s.players) {
    const allCards = [...p.deck, ...p.hand, ...p.built, ...p.bought, ...p.discard];
    p.deck = LP.shuffle(allCards);
    p.hand = [];
    p.built = [];
    p.bought = [];
    p.discard = [];
  }

  // Sprawdź czy to była ostatnia tura (Znużenie Monarchy)
  if (s.isFinalTurn) {
    const maxPos = Math.max(...s.players.map(p => p.trackPos));
    const topPlayers = s.players.filter(p => p.trackPos === maxPos);
    if (topPlayers.length === 1) {
      LP.endGame(topPlayers);
      return;
    } else {
      LP.log(`⚔️ Koniec gry — remis na polu ${maxPos}! Pojedynek o zwycięstwo: ${topPlayers[0].name} vs ${topPlayers[1].name}!`, 'raid');
      LP.startTiebreakerDuel(topPlayers[0].id, topPlayers[1].id, () => {});
      return;
    }
  }

  LP.startNewTurn();
  if (s.hotSeatPrivacy) {
    LP.showPassDeviceModal(s.players[s.activePlayerIdx]);
  } else {
    LP.render();
  }
};

LP.endGame = function(winners) {
  const s = LP.state;
  s.phase = 'GAME_OVER';
  s.winnerIds = winners.map(w => w.id);
  LP.log(`🏆 KONIEC GRY! Zwycięża: ${winners.map(w => w.name).join(', ')}!`, 'system');
  LP.render();
  LP.showGameOverModal(winners);
};
