// js/engine/raid.js
// Maszyna stanów Najazdu (wsparcie, kości k6: 0/0/0/1/1/2, wykluczenia, bonusy, łup 3 elementów)

window.LP = window.LP || {};

LP.raidState = null;

// Rzut jedną 6-ścienną kością Najazdu:
// 3 ścianki puste (0), 2 ścianki z krzyżykiem (1), 1 ścianka z gwiazdką (2)
LP.rollRaidDie = function() {
  const faces = [0, 0, 0, 1, 1, 2];
  return faces[Math.floor(Math.random() * faces.length)];
};

LP.dieSymbol = function(val) {
  if (val === 2) return '★';
  if (val === 1) return '✚';
  return '·';
};

LP.startRaid = function(attackerId, defenderId, options = {}) {
  const s = LP.state;
  const attacker = s.players[attackerId];
  const defender = s.players[defenderId];

  // Sprawdzenie Ambasadora (nie dotyczy wymuszonego wydarzenia lub dogrywki)
  if (!options.forcedByEvent && !options.isTiebreaker) {
    if (LP.playerHasTitle(attackerId, 'ambasador')) {
      alert('Jako Ambasador nie możesz wypowiadać najazdów!');
      return;
    }
    if (LP.playerHasTitle(defenderId, 'ambasador')) {
      alert(`${defender.name} jest Ambasadorem — nie możesz go zaatakować!`);
      return;
    }
    if (attacker.raidsUsedThisTurn >= 1) {
      alert('W tej turze wykorzystałeś już swój limit najazdów (1 na turę)!');
      return;
    }
    attacker.raidsUsedThisTurn += 1;
    attacker.consecutiveFlipsWithoutBuy = 0;

    // Humor: Migrena Jaśnieoświeconego (-2 wpływu za wypowiedziany najazd)
    if (LP.isMoodActive('migrena', attackerId)) {
      attacker.influenceTokens -= 2;
      LP.log(`🤕 Migrena Jaśnieoświeconego! ${attacker.name} otrzymuje -2 wpływu za wypowiedzenie najazdu!`, 'event');
    }
  }

  s.phase = 'RAID';

  const supporters = options.isTiebreaker
    ? []
    : s.players.filter(p => p.id !== attackerId && p.id !== defenderId).map(p => ({
        playerId: p.id,
        choice: 'none' // 'attacker' | 'defender' | 'none'
      }));

  LP.raidState = {
    attackerId,
    defenderId,
    isTiebreaker: !!options.isTiebreaker,
    forcedByEvent: !!options.forcedByEvent,
    defenderDiePenalty: options.defenderDiePenalty || 0,
    onFinish: options.onFinish || (() => LP.endPlayerAction()),
    step: supporters.length > 0 ? 'SUPPORT' : 'PRE_ROLL',
    supporters,
    excludedAttackerCardUid: null,
    attackerDice: [],
    defenderDice: [],
    attackerTotal: 0,
    defenderTotal: 0,
    winnerId: null,
    loserId: null,
    lootBudget: 3,
    lootPicked: { coins: 0, raw: 0, luxury: 0 }
  };

  LP.log(`⚔️ NAJAZD! ${attacker.name} atakuje ${defender.name}!`, 'raid');

  // Jeśli nie ma wspierających ani Ser Godwina u obrońcy, przejdź od razu do rzutów
  LP.advanceRaidPreRollCheck();
  LP.renderRaidModal();
};

LP.startTiebreakerDuel = function(p1Id, p2Id, onDone) {
  LP.startRaid(p1Id, p2Id, {
    isTiebreaker: true,
    onFinish: (winnerId) => {
      const winner = LP.state.players[winnerId];
      winner.trackPos = 10;
      LP.endGame([winner]);
      if (onDone) onDone(winnerId);
    }
  });
};

LP.advanceRaidPreRollCheck = function() {
  const r = LP.raidState;
  if (r.step !== 'PRE_ROLL') return;

  const defender = LP.state.players[r.defenderId];
  const attacker = LP.state.players[r.attackerId];
  const hasGodwin = defender.built.some(c => c.effectId === 'ser_godwin_defense');
  const attackerKnights = attacker.built.filter(c => c.faction === 'rycerstwo');

  if (!hasGodwin || attackerKnights.length === 0) {
    r.step = 'READY_TO_ROLL';
  }
};

LP.getRaidDiceCount = function(playerId, isAttacker) {
  const r = LP.raidState;
  const p = LP.state.players[playerId];
  let dice = 1; // 1 kość bazowa

  // Kości z wybudowanych kart (pomijając wykluczoną przez Ser Godwina)
  for (const c of p.built) {
    if (isAttacker && c.uid === r.excludedAttackerCardUid) continue;
    if (c.raidDice) dice += c.raidDice;
  }

  // Wsparcie od innych graczy (+1 kość za każdego wspierającego)
  const side = isAttacker ? 'attacker' : 'defender';
  dice += r.supporters.filter(sup => sup.choice === side).length;

  // Kary do kości (Zakon Braci Łysiejących / Wydarzenie Knura)
  dice -= (p.dicePenaltyThisTurn || 0);
  if (!isAttacker && r.defenderDiePenalty) {
    dice -= r.defenderDiePenalty;
  }

  return Math.max(1, dice);
};

LP.getRaidStaticBonus = function(playerId, isAttacker) {
  const r = LP.raidState;
  const p = LP.state.players[playerId];
  let bonus = 0;

  const activeBuilt = p.built.filter(c => !(isAttacker && c.uid === r.excludedAttackerCardUid));
  const knightCount = activeBuilt.filter(c => c.faction === 'rycerstwo').length;

  for (const c of activeBuilt) {
    if (c.raidBonus) bonus += c.raidBonus;
    if (c.effectId === 'pospolite_ruszenie') {
      bonus += knightCount;
    }
  }

  // Hetman: rycerstwo +1 do wyniku rzutów walki
  if (LP.playerHasTitle(playerId, 'hetman') && knightCount > 0) {
    bonus += 1;
  }

  return bonus;
};

LP.executeRaidRoll = function() {
  const r = LP.raidState;
  const atkCount = LP.getRaidDiceCount(r.attackerId, true);
  const defCount = LP.getRaidDiceCount(r.defenderId, false);

  r.attackerDice = Array.from({ length: atkCount }, () => LP.rollRaidDie());
  r.defenderDice = Array.from({ length: defCount }, () => LP.rollRaidDie());

  const atkDiceSum = r.attackerDice.reduce((a, b) => a + b, 0);
  const defDiceSum = r.defenderDice.reduce((a, b) => a + b, 0);

  const atkBonus = LP.getRaidStaticBonus(r.attackerId, true);
  const defBonus = LP.getRaidStaticBonus(r.defenderId, false);

  r.attackerTotal = atkDiceSum + atkBonus;
  r.defenderTotal = defDiceSum + defBonus;

  const atk = LP.state.players[r.attackerId];
  const def = LP.state.players[r.defenderId];

  LP.log(`🎲 Wynik bitwy: ${atk.name} (${r.attackerTotal} pkt) vs ${def.name} (${r.defenderTotal} pkt)`, 'raid');

  if (r.attackerTotal === r.defenderTotal) {
    r.winnerId = null;
    r.loserId = null;
    r.step = 'RESULT';
  } else {
    r.winnerId = r.attackerTotal > r.defenderTotal ? r.attackerId : r.defenderId;
    r.loserId = r.winnerId === r.attackerId ? r.defenderId : r.attackerId;

    const winner = LP.state.players[r.winnerId];
    const loser = LP.state.players[r.loserId];

    // Efekt Pospolitego ruszenia: po wygranej walce dobierz kartę z decku
    if (winner.built.some(c => c.effectId === 'pospolite_ruszenie')) {
      const drawn = LP.drawCards(winner, 1);
      if (drawn) LP.log(`🛡️ Pospolite ruszenie: ${winner.name} dobiera 1 kartę za wygraną walkę!`, 'raid');
    }

    // Ile elementów łupu (bazowo 3; Ksiądz Błażej u przegranego: -1 element)
    const hasBlazej = loser.built.some(c => c.effectId === 'ksiadz_blazej_shield');
    const maxLoot = hasBlazej ? 2 : 3;
    const loserTotalRes = loser.coins + loser.raw + loser.luxury;
    r.lootBudget = r.isTiebreaker ? 0 : Math.min(maxLoot, loserTotalRes);
    r.lootPicked = { coins: 0, raw: 0, luxury: 0 };

    r.step = r.lootBudget > 0 ? 'LOOT' : 'RESULT';
  }

  LP.renderRaidModal();
};

LP.finishRaid = function() {
  const r = LP.raidState;
  const s = LP.state;

  // Jeśli dogrywka zakończyła się remisem -> rzucamy ponownie!
  if (r.isTiebreaker && r.winnerId === null) {
    LP.log(`⚔️ Remis w dogrywce! Walka zostaje powtórzona!`, 'raid');
    r.step = 'READY_TO_ROLL';
    LP.renderRaidModal();
    return;
  }

  // Zastosuj łup
  if (r.winnerId !== null && !r.isTiebreaker) {
    const winner = s.players[r.winnerId];
    const loser = s.players[r.loserId];
    const loot = r.lootPicked;
    loser.coins -= loot.coins;
    loser.raw -= loot.raw;
    loser.luxury -= loot.luxury;
    winner.coins += loot.coins;
    winner.raw += loot.raw;
    winner.luxury += loot.luxury;

    if (loot.coins || loot.raw || loot.luxury) {
      LP.log(`💰 Łup wojenny: ${winner.name} zabiera od ${loser.name}: ${LP.formatCost(loot)}!`, 'raid');
    }
  } else if (r.winnerId === null) {
    LP.log(`🤝 Remis w najeździe — obie strony rozchodzą się bez strat.`, 'raid');
  }

  const cb = r.onFinish;
  const winId = r.winnerId;
  LP.raidState = null;
  s.phase = 'ACTIONS';
  LP.closeModal('raidModal');
  LP.render();
  if (cb) cb(winId);
};
