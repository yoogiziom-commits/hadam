// js/engine/actions.js
// Implementacja 7 akcji gracza (Etap II) oraz Kart Wydarzeń

window.LP = window.LP || {};

LP.getActivePlayer = function() {
  return LP.state.players[LP.state.activePlayerIdx];
};

// 1. ZAKUPY: kupno wierzchniej karty z Talii Prowincji
LP.actionBuyCard = function(factionKey) {
  const s = LP.state;
  const p = LP.getActivePlayer();
  const deck = s.provinceDecks[factionKey];
  if (!deck || deck.length === 0) return;

  const card = deck[0];
  if (!LP.canAfford(p, card.buyCost)) {
    alert('Nie stać Cię na zakup tej karty!');
    return;
  }

  LP.payCost(p, card.buyCost);
  deck.shift();
  p.bought.push(card);
  p.consecutiveFlipsWithoutBuy = 0;

  LP.log(`🛒 ${p.name} kupuje kartę „${card.name}” (${LP.FACTIONS[factionKey].name}) za ${LP.formatCost(card.buyCost)}.`);

  // Sprawdź czy nowo odsłonięta karta ma symbol Wydarzenia
  if (deck.length > 0 && deck[0].hasEventSymbol) {
    deck[0].hasEventSymbol = false; // zużyj symbol
    s.pendingEvent = true;
    LP.log(`⚡ Na odsłoniętej karcie w talii ${LP.FACTIONS[factionKey].name} pojawił się symbol Talii Wydarzeń!`, 'event');
  }

  // Skarbnik: dwie karty przy zakupie (proponujemy opcjonalny drugi zakup)
  if (LP.playerHasTitle(p.id, 'skarbnik') && !p._skarbnikSecondBuyUsed) {
    p._skarbnikSecondBuyUsed = true;
    if (confirm('💰 Jako Skarbnik możesz kupić drugą kartę w tej samej akcji! Czy chcesz zostać w turze, aby kupić drugą kartę?')) {
      LP.render();
      return;
    }
  }
  p._skarbnikSecondBuyUsed = false;

  LP.endPlayerAction();
};

// 1b. PRZERZUCENIE KARTY w Talii Prowincji (bez zakupu = strata kolejki; 2x z rzędu = auto-PASS)
LP.actionFlipProvinceCard = function(factionKey) {
  const s = LP.state;
  const p = LP.getActivePlayer();
  const deck = s.provinceDecks[factionKey];
  if (!deck || deck.length < 2) {
    alert('Za mało kart w tej talii, aby przerzucić!');
    return;
  }

  const oldTop = deck.shift();
  deck.push(oldTop);

  LP.log(`🔀 ${p.name} przerzuca wierzchnią kartę w talii ${LP.FACTIONS[factionKey].name} (odsłania: „${deck[0].name}”).`);

  if (deck[0].hasEventSymbol) {
    deck[0].hasEventSymbol = false;
    s.pendingEvent = true;
    LP.log(`⚡ Na odsłoniętej karcie pojawił się symbol Talii Wydarzeń!`, 'event');
  }

  // Skarbnik ma +1 zmianę karty wierzchniej (bez utraty kolejki raz na akcję)
  if (LP.playerHasTitle(p.id, 'skarbnik') && !p._skarbnikFreeFlipUsed) {
    p._skarbnikFreeFlipUsed = true;
    LP.log(`💰 Skarbnik ${p.name} korzysta z darmowej zmiany karty wierzchniej!`);
    LP.render();
    return;
  }
  p._skarbnikFreeFlipUsed = false;

  p.consecutiveFlipsWithoutBuy += 1;
  if (p.consecutiveFlipsWithoutBuy >= 2) {
    p.passed = true;
    if (!s.passOrder.includes(p.id)) s.passOrder.push(p.id);
    LP.log(`🚫 ${p.name} przerzucił kartę 2 razy z rzędu bez zakupu — automatyczny PASS na resztę tury!`, 'system');
  }

  LP.endPlayerAction();
};

// 2. WYBUDOWANIE KARTY Z RĘKI
LP.actionBuildCard = function(cardUid, isFreeExtraBuild = false) {
  const s = LP.state;
  const p = LP.getActivePlayer();
  const idx = p.hand.findIndex(c => c.uid === cardUid);
  if (idx === -1) return;

  const card = p.hand[idx];
  const effectiveCost = LP.clone(card.buildCost || {});

  // Humor: Ku chwale Niebios (Kler tańszy o 1 element)
  if (card.faction === 'kler' && LP.isMoodActive('ku_chwale_niebios', p.id)) {
    if (effectiveCost.luxury > 0) effectiveCost.luxury -= 1;
    else if (effectiveCost.coins > 0) effectiveCost.coins -= 1;
    else if (effectiveCost.raw > 0) effectiveCost.raw -= 1;
  }

  if (!LP.canAfford(p, effectiveCost)) {
    alert(`Nie stać Cię na wybudowanie „${card.name}” (koszt: ${LP.formatCost(effectiveCost)})!`);
    return;
  }

  LP.payCost(p, effectiveCost);
  p.hand.splice(idx, 1);
  p.built.push(card);
  p.consecutiveFlipsWithoutBuy = 0;

  LP.log(`🏗️ ${p.name} buduje „${card.name}” za ${LP.formatCost(effectiveCost)}.`);

  // Sprawdź podatek Zakonu Braci Łysiejących (jeśli ktoś rzucił go na tego gracza)
  if (card.faction === 'kler' && p.clergyTaxedBy !== null && (card.influence || 0) > 0) {
    const taxer = s.players[p.clergyTaxedBy];
    const stolen = Math.min(2, card.influence);
    p.influenceTokens -= stolen;
    taxer.influenceTokens += stolen;
    LP.log(`👨‍🦲 Zakon Braci Łysiejących! ${taxer.name} przejmuje ${stolen} pkt wpływu od ${p.name}!`, 'event');
  }

  // Efekt natychmiastowy: Zakon Braci Łysiejących
  if (card.effectId === 'zakon_lysiejacych') {
    p.dicePenaltyThisTurn += 1;
    const drawn = LP.drawCards(p, 1);
    LP.log(`👨‍🦲 ${p.name} zagrywa Zakon Braci Łysiejących (-1 kość w tej turze, dobiera ${drawn} kartę).`);
    const others = s.players.filter(o => o.id !== p.id);
    if (others.length > 0) {
      LP.showChoiceModal(
        'Zakon Braci Łysiejących — wybierz cel',
        'Wybierz gracza, który za każdą wybudowaną kartę Kleru w tej turze odda Ci pierwsze 2 pkt wpływu:',
        others.map(o => ({
          label: o.name,
          onClick: () => {
            o.clergyTaxedBy = p.id;
            LP.log(`👨‍🦲 ${p.name} nakłada klątwę łysienia na ${o.name}!`, 'event');
            if (!isFreeExtraBuild) LP.endPlayerAction();
            else LP.render();
          }
        }))
      );
      return;
    }
  }

  // Efekt natychmiastowy: Młyn (można od razu wybudować drugą kartę Chłopstwa z ręki)
  if (card.effectId === 'mlyn_extra_build' && !isFreeExtraBuild) {
    const chlopstwoInHand = p.hand.filter(c => c.faction === 'chlopstwo' && LP.canAfford(p, c.buildCost));
    if (chlopstwoInHand.length > 0) {
      LP.showChoiceModal(
        '⚙️ Efekt Młyna!',
        'Możesz od razu wybudować drugą kartę Chłopstwa z ręki (płacąc jej koszt budowy):',
        [
          ...chlopstwoInHand.map(c => ({
            label: `Wybuduj: ${c.name} (${LP.formatCost(c.buildCost)})`,
            onClick: () => {
              LP.actionBuildCard(c.uid, true);
              LP.endPlayerAction();
            }
          })),
          {
            label: 'Nie buduję drugiej karty',
            secondary: true,
            onClick: () => LP.endPlayerAction()
          }
        ]
      );
      return;
    }
  }

  if (!isFreeExtraBuild) {
    LP.endPlayerAction();
  }
};

// 3. ODRZUCENIE KART (1 karta -> +1 moneta)
LP.actionDiscardForCoin = function(cardUid) {
  const p = LP.getActivePlayer();
  const idx = p.hand.findIndex(c => c.uid === cardUid);
  if (idx === -1) return;
  const [card] = p.hand.splice(idx, 1);
  p.discard.push(card);
  p.coins += 1;
  p.consecutiveFlipsWithoutBuy = 0;
  LP.log(`🪙 ${p.name} odrzuca „${card.name}” i pobiera 1 monetę z banku.`);
  LP.endPlayerAction();
};

// 3b. ODRZUCENIE 2 KART -> DOBRANIE 1 KARTY Z DECKU
LP.actionDiscardTwoForDraw = function(uid1, uid2) {
  const p = LP.getActivePlayer();
  const i1 = p.hand.findIndex(c => c.uid === uid1);
  if (i1 === -1) return;
  const [c1] = p.hand.splice(i1, 1);
  const i2 = p.hand.findIndex(c => c.uid === uid2);
  if (i2 === -1) { p.hand.push(c1); return; }
  const [c2] = p.hand.splice(i2, 1);
  p.discard.push(c1, c2);
  const drawn = LP.drawCards(p, 1);
  p.consecutiveFlipsWithoutBuy = 0;
  LP.log(`🃏 ${p.name} odrzuca 2 karty („${c1.name}”, „${c2.name}”) i dobiera ${drawn} kartę z decku.`);
  LP.endPlayerAction();
};

// 4. WYKUP / ODBICIE TYTUŁU RADY KRÓLEWSKIEJ
LP.actionBuyTitle = function(titleId) {
  const s = LP.state;
  const p = LP.getActivePlayer();
  const title = s.titles.find(t => t.id === titleId);
  if (!title) return;
  if (title.ownerId === p.id) {
    alert('Już posiadasz ten tytuł!');
    return;
  }

  const cost = title.ownerId === null ? title.baseCost : (title.coinsOnTitle + 1);
  if (p.coins < cost) {
    alert(`Potrzebujesz ${cost} monet, aby wykupić tytuł ${title.name}!`);
    return;
  }

  p.coins -= cost;
  title.coinsOnTitle = cost;
  const prevOwner = title.ownerId !== null ? s.players[title.ownerId].name : null;
  title.ownerId = p.id;
  p.consecutiveFlipsWithoutBuy = 0;

  if (prevOwner) {
    LP.log(`👑 ${p.name} ODBIJA tytuł „${title.name}” od ${prevOwner} za ${cost}🪙!`, 'system');
  } else {
    LP.log(`👑 ${p.name} wykupuje tytuł „${title.name}” za ${cost}🪙!`, 'system');
  }
  LP.endPlayerAction();
};

// 5. AKCJA SPECJALNA: Znaj łaskę pana (odrzuć minusowe żetony wpływu za monety 1:1)
LP.actionClearNegativeInfluence = function() {
  const p = LP.getActivePlayer();
  if (!LP.isMoodActive('znaj_laske_pana', p.id)) return;
  if (p.influenceTokens >= 0 || p.coins <= 0) {
    alert('Nie masz minusowych żetonów wpływu lub brakuje Ci monet.');
    return;
  }
  const maxClear = Math.min(Math.abs(p.influenceTokens), p.coins);
  p.coins -= maxClear;
  p.influenceTokens += maxClear;
  p.consecutiveFlipsWithoutBuy = 0;
  LP.log(`👍 ${p.name} korzysta z „Znaj łaskę pana” i usuwa ${maxClear} minusowych pkt wpływu za ${maxClear}🪙!`);
  LP.endPlayerAction();
};

// 6. HUMOR: Kultura musi być! (przyłapanie gracza na braku "Wielmożny Panie")
LP.actionCatchEtiquette = function(targetId) {
  const target = LP.state.players[targetId];
  if (!target) return;
  if (LP.playerHasTitle(target.id, 'podczaszy')) {
    alert(`${target.name} jest Podczaszym i ignoruje humory króla!`);
    return;
  }
  const penalty = Math.min(2, target.coins);
  target.coins -= penalty;
  LP.log(`🎩 KULTURA MUSI BYĆ! ${target.name} zapomniał powiedzieć „Wielmożny Panie” i płaci ${penalty}🪙 do skarbca!`, 'event');
  LP.render();
};

// 7. PASS
LP.actionPass = function() {
  const s = LP.state;
  const p = LP.getActivePlayer();
  p.passed = true;
  if (!s.passOrder.includes(p.id)) s.passOrder.push(p.id);
  LP.log(`🏳️ ${p.name} pasuje (kończy akcje w tej turze).`);
  LP.endPlayerAction();
};

// === KARTY WYDARZEŃ ===
LP.triggerNextEvent = function() {
  const s = LP.state;
  if (s.eventDeck.length === 0) {
    if (s.eventDiscard.length === 0) {
      LP.continueAfterEvent();
      return;
    }
    s.eventDeck = LP.shuffle(s.eventDiscard);
    s.eventDiscard = [];
  }

  const ev = s.eventDeck.shift();
  s.eventDiscard.push(ev);
  const evId = ev.baseId || ev.id;
  const activePlayer = LP.getActivePlayer();

  LP.log(`⚡ WYDARZENIE: „${ev.name}” — ${ev.description}`, 'event');

  if (evId === 'urodzaj') {
    for (const p of s.players) {
      const farms = p.built.filter(c => c.faction === 'chlopstwo').length;
      if (farms > 0) {
        p.raw += farms;
        LP.log(`🌾 Urodzaj: ${p.name} otrzymuje +${farms}🪵.`);
      }
    }
    LP.showEventModal(ev, 'Wszyscy gracze pobrali surowce za swoje wybudowane karty Chłopstwa.', () => LP.continueAfterEvent());
  } else if (evId === 'objazd_ziem') {
    const details = [];
    for (const p of s.players) {
      if (p.luxury >= 1) {
        p.luxury -= 1;
        details.push(`${p.name}: wydał 1💎`);
      } else {
        p.influenceTokens -= 1;
        details.push(`${p.name}: brak luksusu → -1 Wpływ!`);
      }
    }
    LP.showEventModal(ev, details.join('<br>'), () => LP.continueAfterEvent());
  } else if (evId === 'niech_poleje_sie_krew') {
    const others = s.players.filter(o => o.id !== activePlayer.id);
    LP.showChoiceModal(
      `🐗 ${ev.name}`,
      `${ev.description}<br><br><em>${ev.flavor}</em><br><br><strong>${activePlayer.name}</strong>, wybierz gracza, który natychmiast Cię zaatakuje:`,
      others.map(o => ({
        label: `Atakuje mnie: ${o.name}`,
        onClick: () => {
          LP.startRaid(o.id, activePlayer.id, {
            forcedByEvent: true,
            defenderDiePenalty: 1,
            onFinish: () => LP.continueAfterEvent()
          });
        }
      }))
    );
  } else {
    LP.showEventModal(ev, '', () => LP.continueAfterEvent());
  }
};
