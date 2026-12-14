// js/ui/renderer.js
// Renderowanie planszy, kart witrażowych, Toru Królewskiego Dworu, zasobów i logu

window.LP = window.LP || {};

LP.openCardZoom = function(imgSrc, cardName) {
  document.getElementById('choiceModalTitle').innerHTML = `🔍 ${cardName}`;
  document.getElementById('choiceModalBody').innerHTML = `
    <img src="${imgSrc}" alt="${cardName}" class="card-lightbox-img">
  `;
  document.getElementById('choiceModalActions').innerHTML = `
    <button onclick="LP.closeModal('choiceModal')">Zamknij podgląd</button>
  `;
  LP.openModal('choiceModal');
};

LP.createCardHTML = function(card, options = {}) {
  const imgKey = card.templateId || card.id;
  const imgSrc = `${imgKey}.jpg`;
  const compactClass = options.compact ? 'compact' : '';

  const eventBadge = (options.showEventSymbol && card.hasEventSymbol)
    ? `<div class="sg-event-badge" title="Odsłonięcie tej karty wyzwoli Kartę Wydarzenia!">⚡</div>`
    : '';

  const overlayHtml = options.actionsHtml
    ? `<div class="img-card-overlay">${options.actionsHtml}</div>`
    : '';

  const safeName = (card.name || '').replace(/'/g, "\\'");

  return `
    <div class="img-card ${compactClass}" title="${card.name} — kliknij kartę, aby powiększyć">
      ${eventBadge}
      <button class="img-card-zoom-btn" onclick="LP.openCardZoom('${imgSrc}', '${safeName}')" title="Powiększ kartę">🔍</button>
      <img class="img-card-art" src="${imgSrc}" alt="${card.name}" onclick="LP.openCardZoom('${imgSrc}', '${safeName}')">
      ${overlayHtml}
    </div>
  `;
};

LP.render = function() {
  const s = LP.state;
  if (!s) return;

  const active = LP.getActivePlayer();

  // Górny pasek
  document.getElementById('turnBadge').innerHTML =
    `Tura ${s.turn}${s.isFinalTurn ? ' <span style="color:#ff8a65;">(OSTATNIA!)</span>' : ''} • Aktywny: <span style="color:${active.color}">${active.name}</span>`;

  // 1. Tor Królewskiego Dworu (0..10)
  const trackEl = document.getElementById('courtTrack');
  let trackHtml = '';
  for (let i = 0; i <= 10; i++) {
    const tokens = s.players
      .filter(p => p.trackPos === i)
      .map(p => `<div class="player-star" style="background:${p.color}" title="${p.name} (pole ${i})">${p.name[0].toUpperCase()}</div>`)
      .join('');
    const isFinal = i === 10;
    trackHtml += `
      <div class="track-cell ${isFinal ? 'final-cell' : ''}">
        <div class="track-num">${isFinal ? '👑 10' : i}</div>
        <div class="track-tokens">${tokens}</div>
      </div>
    `;
  }
  trackEl.innerHTML = trackHtml;

  // 2. 4 Talie Prowincji
  const provEl = document.getElementById('provincesGrid');
  const factionOrder = ['chlopstwo', 'mieszczanstwo', 'kler', 'rycerstwo'];
  provEl.innerHTML = factionOrder.map(fk => {
    const deck = s.provinceDecks[fk];
    const fInfo = LP.FACTIONS[fk];
    if (!deck || deck.length === 0) {
      return `<div class="province-slot"><div class="panel" style="width:196px;text-align:center;">${fInfo.icon} ${fInfo.name}<br><small>Talia pusta</small></div></div>`;
    }
    const topCard = deck[0];
    const canBuy = s.phase === 'ACTIONS' && LP.canAfford(active, topCard.buyCost);
    const actionsHtml = `
      <button class="btn-success" ${canBuy ? '' : 'disabled'} onclick="LP.actionBuyCard('${fk}')">Kup</button>
      <button class="btn-secondary" ${s.phase === 'ACTIONS' && deck.length > 1 ? '' : 'disabled'} onclick="LP.actionFlipProvinceCard('${fk}')" title="Przerzuć na spód (bez zakupu = strata kolejki; 2x = auto-pass)">Przerzuć</button>
    `;
    return `
      <div class="province-slot">
        ${LP.createCardHTML(topCard, { showBuyCost: true, showBuildCost: true, showEventSymbol: true, actionsHtml })}
        <div class="deck-counter">W talii: ${deck.length} kart</div>
      </div>
    `;
  }).join('');

  // 3. Tytuły Rady Królewskiej
  const titlesEl = document.getElementById('titlesList');
  titlesEl.innerHTML = s.titles.map(t => {
    const owner = t.ownerId !== null ? s.players[t.ownerId] : null;
    const cost = owner ? (t.coinsOnTitle + 1) : t.baseCost;
    const canBuy = s.phase === 'ACTIONS' && t.ownerId !== active.id && active.coins >= cost;
    return `
      <div class="title-card" style="border-left-color:${t.color}">
        <div class="title-top">
          <span>${t.icon} ${t.name}</span>
          <button ${canBuy ? '' : 'disabled'} onclick="LP.actionBuyTitle('${t.id}')">
            ${owner ? `Odbij (${cost}🪙)` : `Kup (${cost}🪙)`}
          </button>
        </div>
        <div class="title-desc">${t.description}</div>
        <div class="title-owner">${owner ? `Posiadacz: ${owner.name} (na tytule: ${t.coinsOnTitle}🪙)` : 'Wolny tytuł'}</div>
      </div>
    `;
  }).join('');

  // 4. Humory Monarchy
  const moodsEl = document.getElementById('moodsBox');
  const pos = s.activeMoodPositive;
  const neg = s.activeMoodNegative;
  const isKultura = LP.isMoodActive('kultura_musi_byc');
  moodsEl.innerHTML = `
    ${pos ? `
      <div class="mood-card positive">
        <div class="mood-title">${pos.art} ${pos.name}</div>
        <div class="mood-desc">${pos.description}</div>
        <div style="font-size:10px;font-style:italic;margin-top:4px;">${pos.flavor}</div>
      </div>
    ` : ''}
    ${neg ? `
      <div class="mood-card negative">
        <div class="mood-title">${neg.art} ${neg.name}</div>
        <div class="mood-desc">${neg.description}</div>
        <div style="font-size:10px;font-style:italic;margin-top:4px;">${neg.flavor}</div>
        ${isKultura ? `<button class="btn-danger" style="margin-top:6px;width:100%;" onclick="LP.openEtiquetteModal()">🎩 Przyłap na braku „Wielmożny Panie”!</button>` : ''}
      </div>
    ` : ''}
    <div style="font-size:11px;color:#d7c099;text-align:center;">
      Pozostało kart Humorów: ${Math.min(s.moodPosDeck.length, s.moodNegDeck.length)} • Wydarzenia w stosie: ${s.eventDeck.length}
    </div>
  `;

  // 5. Pasek wszystkich graczy
  const stripEl = document.getElementById('playersStrip');
  stripEl.innerHTML = s.players.map(p => {
    const isAct = p.id === active.id;
    const inf = LP.calculatePlayerInfluence(p);
    const ownedTitles = s.titles.filter(t => t.ownerId === p.id).map(t => t.icon).join(' ');
    return `
      <div class="player-summary ${isAct ? 'active-player' : ''} ${p.passed ? 'passed-player' : ''}">
        <div style="display:flex;justify-content:space-between;align-items:center;">
          <strong style="color:${p.color};font-size:14px;">${p.name} ${ownedTitles}</strong>
          <span style="font-size:11px;">${p.passed ? '🏳️ PASS' : (isAct ? '▶️ TURA' : '⏳')}</span>
        </div>
        <div class="res-row">
          <span class="res-chip" title="Monety">🪙 ${p.coins}</span>
          <span class="res-chip" title="Surowce">🪵 ${p.raw}</span>
          <span class="res-chip" title="Dobra luksusowe">💎 ${p.luxury}</span>
          <span class="res-chip" title="Aktualny Wpływ w tej turze">⭐ ${inf}</span>
          <span class="res-chip" title="Pozycja na Torze">🏰 ${p.trackPos}/10</span>
        </div>
        <div style="font-size:11px;color:#cbb898;margin-top:5px;">
          Ręka: ${p.hand.length} • Wybudowane: ${p.built.length} • Kupione: ${p.bought.length} • Deck: ${p.deck.length}
        </div>
      </div>
    `;
  }).join('');

  // 6. Strefa Aktywnego Gracza
  document.getElementById('activePlayerTitle').innerHTML =
    `Strefa gracza: <span style="color:${active.color}">${active.name}</span> — 🪙 ${active.coins} | 🪵 ${active.raw} | 💎 ${active.luxury} | ⭐ Wpływ: ${LP.calculatePlayerInfluence(active)} (żetony: ${active.influenceTokens >= 0 ? '+' : ''}${active.influenceTokens})`;

  // Toolbar akcji
  const toolbarEl = document.getElementById('actionToolbar');
  const canRaid = s.phase === 'ACTIONS' && active.raidsUsedThisTurn < 1 && !LP.playerHasTitle(active.id, 'ambasador');
  const canZnajLaske = s.phase === 'ACTIONS' && LP.isMoodActive('znaj_laske_pana', active.id) && active.influenceTokens < 0 && active.coins > 0;
  toolbarEl.innerHTML = `
    <button onclick="LP.openKingTradeModal()" ${s.phase === 'ACTIONS' ? '' : 'disabled'}>👑 Handel z Królem</button>
    <button onclick="LP.openPlayerTradeModal()" ${s.phase === 'ACTIONS' ? '' : 'disabled'}>🤝 Handel z graczem</button>
    <button class="btn-danger" onclick="LP.openRaidTargetModal()" ${canRaid ? '' : 'disabled'}>⚔️ Wypowiedz Najazd</button>
    <button class="btn-purple" onclick="LP.openDiscardTwoModal()" ${s.phase === 'ACTIONS' && active.hand.length >= 2 ? '' : 'disabled'}>🃏 Odrzuć 2 → Dobierz 1</button>
    ${canZnajLaske ? `<button class="btn-success" onclick="LP.actionClearNegativeInfluence()">👍 Znaj łaskę pana (usuń -Wpływ)</button>` : ''}
    <button class="btn-secondary" style="margin-left:auto;" onclick="LP.actionPass()" ${s.phase === 'ACTIONS' ? '' : 'disabled'}>🏳️ PASS (Zakończ turę)</button>
  `;

  // Karty na ręce
  const handEl = document.getElementById('activeHand');
  if (active.hand.length === 0) {
    handEl.innerHTML = `<div style="color:#bca683;font-size:13px;padding:8px;">Brak kart na ręce.</div>`;
  } else {
    handEl.innerHTML = active.hand.map(c => {
      const effectiveCost = LP.clone(c.buildCost || {});
      if (c.faction === 'kler' && LP.isMoodActive('ku_chwale_niebios', active.id)) {
        if (effectiveCost.luxury > 0) effectiveCost.luxury -= 1;
        else if (effectiveCost.coins > 0) effectiveCost.coins -= 1;
        else if (effectiveCost.raw > 0) effectiveCost.raw -= 1;
      }
      const canBuild = s.phase === 'ACTIONS' && LP.canAfford(active, effectiveCost);
      const actionsHtml = `
        <button class="btn-success" ${canBuild ? '' : 'disabled'} onclick="LP.actionBuildCard('${c.uid}')">Buduj</button>
        <button class="btn-secondary" ${s.phase === 'ACTIONS' ? '' : 'disabled'} onclick="LP.actionDiscardForCoin('${c.uid}')" title="Odrzuć tę kartę za +1 monetę">+1🪙</button>
      `;
      return LP.createCardHTML(c, { showBuildCost: true, actionsHtml });
    }).join('');
  }

  // Karty wybudowane w tej turze
  const builtEl = document.getElementById('activeBuilt');
  if (active.built.length === 0) {
    builtEl.innerHTML = `<div style="color:#bca683;font-size:12px;padding:6px;">Nic jeszcze nie wybudowano w tej turze.</div>`;
  } else {
    builtEl.innerHTML = active.built.map(c => LP.createCardHTML(c, { compact: true, showBuildCost: false })).join('');
  }

  // Dziennik gry
  const logEl = document.getElementById('gameLog');
  logEl.innerHTML = s.log.map(entry =>
    `<div class="log-entry ${entry.type}"><strong>[T${entry.turn}]</strong> ${entry.text}</div>`
  ).join('');
};
