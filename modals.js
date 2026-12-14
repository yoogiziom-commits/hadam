// js/ui/modals.js
// Obsługa wszystkich okien modalnych: Setup, Najazd, Handel, Wydarzenia, Wybór, Koniec gry

window.LP = window.LP || {};

LP.openModal = function(id) {
  document.getElementById(id).classList.add('open');
};

LP.closeModal = function(id) {
  document.getElementById(id).classList.remove('open');
};

// Uniwersalny modal wyboru
LP.showChoiceModal = function(title, bodyHtml, choices) {
  document.getElementById('choiceModalTitle').innerHTML = title;
  document.getElementById('choiceModalBody').innerHTML = bodyHtml;
  const actionsEl = document.getElementById('choiceModalActions');
  actionsEl.innerHTML = '';
  choices.forEach(ch => {
    const btn = document.createElement('button');
    btn.textContent = ch.label;
    if (ch.secondary) btn.className = 'btn-secondary';
    else if (ch.danger) btn.className = 'btn-danger';
    btn.onclick = () => {
      LP.closeModal('choiceModal');
      ch.onClick();
    };
    actionsEl.appendChild(btn);
  });
  LP.openModal('choiceModal');
};

// Modal Karty Wydarzenia
LP.showEventModal = function(ev, extraHtml, onClose) {
  LP.showChoiceModal(
    `⚡ Wydarzenie: ${ev.art} ${ev.name}`,
    `<p>${ev.description}</p><p style="font-style:italic;color:#dfc696;">${ev.flavor}</p>${extraHtml ? `<div class="panel" style="margin-top:8px;">${extraHtml}</div>` : ''}`,
    [{ label: 'Przyjąłem do wiadomości!', onClick: onClose }]
  );
};

// Modal przekazania urządzenia (Hot-Seat)
LP.showPassDeviceModal = function(nextPlayer) {
  LP.showChoiceModal(
    `🔒 Przekaż ekran: ${nextPlayer.name}`,
    `<p>Zasłoń karty poprzedniego gracza i przekaż kontrolę graczowi <strong style="color:${nextPlayer.color}">${nextPlayer.name}</strong>.</p>`,
    [{ label: `Jestem ${nextPlayer.name} — pokaż moje karty`, onClick: () => LP.render() }]
  );
};

// Modal: Przyłap na braku "Wielmożny Panie"
LP.openEtiquetteModal = function() {
  LP.showChoiceModal(
    '🎩 Kultura musi być!',
    'Który z baronów zapomniał powiedzieć „Wielmożny Panie”? Zapłaci 2 monety do skarbca!',
    [
      ...LP.state.players.map(p => ({
        label: `${p.name} (${p.coins}🪙)`,
        danger: true,
        onClick: () => LP.actionCatchEtiquette(p.id)
      })),
      { label: 'Anuluj', secondary: true, onClick: () => {} }
    ]
  );
};

// Modal: Wybór celu Najazdu
LP.openRaidTargetModal = function() {
  const active = LP.getActivePlayer();
  const targets = LP.state.players.filter(p => p.id !== active.id);
  const migrenaWarn = LP.isMoodActive('migrena', active.id)
    ? `<p style="color:#ff8a65;"><strong>⚠️ Uwaga (Migrena Jaśnieoświeconego):</strong> Wypowiedzenie najazdu natychmiast da Ci -2 wpływu!</p>`
    : '';

  LP.showChoiceModal(
    '⚔️ Wypowiedz Najazd',
    `<p>Wybierz gracza, którego chcesz zaatakować. <strong>Po wydaniu rozkazu nie ma odwrotu!</strong> Jeśli przegra atakujący, łup (3 elementy) zabiera broniący się!</p>${migrenaWarn}`,
    [
      ...targets.map(t => ({
        label: `Atakuj: ${t.name} (🪙${t.coins} 🪵${t.raw} 💎${t.luxury})`,
        danger: true,
        onClick: () => LP.startRaid(active.id, t.id)
      })),
      { label: 'Wycofaj się', secondary: true, onClick: () => {} }
    ]
  );
};

// Modal: Odrzuć 2 karty -> dobierz 1
LP.openDiscardTwoModal = function() {
  const p = LP.getActivePlayer();
  let selected = [];

  const renderBody = () => {
    const body = document.getElementById('choiceModalBody');
    body.innerHTML = `<p>Wybierz dokładnie <strong>2 karty</strong> z ręki do odrzucenia, aby dobrać 1 kartę z decku:</p>
      <div style="display:flex;flex-wrap:wrap;gap:8px;margin-top:8px;">
        ${p.hand.map(c => `
          <button class="${selected.includes(c.uid) ? 'btn-danger' : 'btn-secondary'}" data-uid="${c.uid}">
            ${c.art} ${c.name} ${selected.includes(c.uid) ? '✓' : ''}
          </button>
        `).join('')}
      </div>`;
    body.querySelectorAll('button[data-uid]').forEach(btn => {
      btn.onclick = () => {
        const uid = btn.getAttribute('data-uid');
        if (selected.includes(uid)) selected = selected.filter(x => x !== uid);
        else if (selected.length < 2) selected.push(uid);
        renderBody();
      };
    });
    const confirmBtn = document.getElementById('confirmDiscardTwoBtn');
    if (confirmBtn) confirmBtn.disabled = selected.length !== 2;
  };

  document.getElementById('choiceModalTitle').innerHTML = '🃏 Odrzuć 2 karty → Dobierz 1';
  const actionsEl = document.getElementById('choiceModalActions');
  actionsEl.innerHTML = `
    <button class="btn-secondary" onclick="LP.closeModal('choiceModal')">Anuluj</button>
    <button id="confirmDiscardTwoBtn" class="btn-purple" disabled>Odrzuć i dobierz</button>
  `;
  document.getElementById('confirmDiscardTwoBtn').onclick = () => {
    LP.closeModal('choiceModal');
    LP.actionDiscardTwoForDraw(selected[0], selected[1]);
  };
  renderBody();
  LP.openModal('choiceModal');
};

// Modal: Handel z Królem (dowolna liczba wymian w 1 akcji)
LP.openKingTradeModal = function() {
  const p = LP.getActivePlayer();
  let traded = false;

  const renderKing = () => {
    document.getElementById('choiceModalTitle').innerHTML = '👑 Handel z Królem';
    document.getElementById('choiceModalBody').innerHTML = `
      <p>Twoje zasoby: <strong>🪙 ${p.coins} | 🪵 ${p.raw} | 💎 ${p.luxury}</strong></p>
      <div style="display:grid;grid-template-columns:1fr 1fr;gap:10px;margin-top:10px;">
        <div class="panel">
          <h4>Sprzedaż Królowi</h4>
          <button style="width:100%;margin-top:8px;" ${p.raw >= 2 ? '' : 'disabled'} id="ktSellRaw">2🪵 → +1🪙</button>
          <button style="width:100%;margin-top:6px;" ${p.luxury >= 1 ? '' : 'disabled'} id="ktSellLux">1💎 → +1🪙</button>
        </div>
        <div class="panel">
          <h4>Zakup od Króla</h4>
          <button style="width:100%;margin-top:8px;" ${p.coins >= 1 ? '' : 'disabled'} id="ktBuyRaw">1🪙 → +1🪵</button>
          <button style="width:100%;margin-top:6px;" ${p.coins >= 2 ? '' : 'disabled'} id="ktBuyLux">2🪙 → +1💎</button>
        </div>
      </div>
    `;
    document.getElementById('ktSellRaw').onclick = () => { p.raw -= 2; p.coins += 1; traded = true; renderKing(); };
    document.getElementById('ktSellLux').onclick = () => { p.luxury -= 1; p.coins += 1; traded = true; renderKing(); };
    document.getElementById('ktBuyRaw').onclick = () => { p.coins -= 1; p.raw += 1; traded = true; renderKing(); };
    document.getElementById('ktBuyLux').onclick = () => { p.coins -= 2; p.luxury += 1; traded = true; renderKing(); };

    document.getElementById('choiceModalActions').innerHTML = `
      <button class="${traded ? 'btn-success' : 'btn-secondary'}" id="ktDoneBtn">${traded ? 'Zakończ akcję handlu' : 'Anuluj'}</button>
    `;
    document.getElementById('ktDoneBtn').onclick = () => {
      LP.closeModal('choiceModal');
      if (traded) {
        p.consecutiveFlipsWithoutBuy = 0;
        LP.log(`👑 ${p.name} przeprowadził handel z Królem.`);
        LP.endPlayerAction();
      }
    };
  };

  renderKing();
  LP.openModal('choiceModal');
};

// Modal: Handel z graczem
LP.openPlayerTradeModal = function() {
  const active = LP.getActivePlayer();
  const others = LP.state.players.filter(p => p.id !== active.id);
  let targetId = others[0].id;

  const renderTrade = () => {
    const target = LP.state.players[targetId];
    document.getElementById('choiceModalTitle').innerHTML = '🤝 Handel z graczem';
    document.getElementById('choiceModalBody').innerHTML = `
      <label>Partner handlowy:
        <select id="ptTargetSelect" style="margin-left:8px;padding:4px;">
          ${others.map(o => `<option value="${o.id}" ${o.id === targetId ? 'selected' : ''}>${o.name} (🪙${o.coins} 🪵${o.raw} 💎${o.luxury})</option>`).join('')}
        </select>
      </label>
      <div style="display:grid;grid-template-columns:1fr 1fr;gap:10px;margin-top:12px;">
        <div class="panel">
          <h4>${active.name} daje:</h4>
          <div>🪙 Monety: <input type="number" id="ptGiveC" min="0" max="${active.coins}" value="0" style="width:55px;"></div>
          <div>🪵 Surowce: <input type="number" id="ptGiveR" min="0" max="${active.raw}" value="0" style="width:55px;"></div>
          <div>💎 Luksusowe: <input type="number" id="ptGiveL" min="0" max="${active.luxury}" value="0" style="width:55px;"></div>
        </div>
        <div class="panel">
          <h4>${target.name} daje:</h4>
          <div>🪙 Monety: <input type="number" id="ptRecC" min="0" max="${target.coins}" value="0" style="width:55px;"></div>
          <div>🪵 Surowce: <input type="number" id="ptRecR" min="0" max="${target.raw}" value="0" style="width:55px;"></div>
          <div>💎 Luksusowe: <input type="number" id="ptRecL" min="0" max="${target.luxury}" value="0" style="width:55px;"></div>
        </div>
      </div>
    `;
    document.getElementById('ptTargetSelect').onchange = (e) => {
      targetId = parseInt(e.target.value, 10);
      renderTrade();
    };
    document.getElementById('choiceModalActions').innerHTML = `
      <button class="btn-secondary" onclick="LP.closeModal('choiceModal')">Anuluj</button>
      <button class="btn-success" id="ptConfirmBtn">Zatwierdź wymianę</button>
    `;
    document.getElementById('ptConfirmBtn').onclick = () => {
      const g = {
        coins: Math.max(0, Math.min(active.coins, parseInt(document.getElementById('ptGiveC').value, 10) || 0)),
        raw: Math.max(0, Math.min(active.raw, parseInt(document.getElementById('ptGiveR').value, 10) || 0)),
        luxury: Math.max(0, Math.min(active.luxury, parseInt(document.getElementById('ptGiveL').value, 10) || 0))
      };
      const r = {
        coins: Math.max(0, Math.min(target.coins, parseInt(document.getElementById('ptRecC').value, 10) || 0)),
        raw: Math.max(0, Math.min(target.raw, parseInt(document.getElementById('ptRecR').value, 10) || 0)),
        luxury: Math.max(0, Math.min(target.luxury, parseInt(document.getElementById('ptRecL').value, 10) || 0))
      };
      active.coins += r.coins - g.coins;
      active.raw += r.raw - g.raw;
      active.luxury += r.luxury - g.luxury;
      target.coins += g.coins - r.coins;
      target.raw += g.raw - r.raw;
      target.luxury += g.luxury - r.luxury;
      active.consecutiveFlipsWithoutBuy = 0;
      LP.log(`🤝 Handel: ${active.name} (${LP.formatCost(g)}) ⇄ ${target.name} (${LP.formatCost(r)}).`);
      LP.closeModal('choiceModal');
      LP.endPlayerAction();
    };
  };

  renderTrade();
  LP.openModal('choiceModal');
};

// === MODAL NAJAZDU ===
LP.renderRaidModal = function() {
  const r = LP.raidState;
  if (!r) return;
  const s = LP.state;
  const atk = s.players[r.attackerId];
  const def = s.players[r.defenderId];

  const atkDiceCount = LP.getRaidDiceCount(r.attackerId, true);
  const defDiceCount = LP.getRaidDiceCount(r.defenderId, false);
  const atkBonus = LP.getRaidStaticBonus(r.attackerId, true);
  const defBonus = LP.getRaidStaticBonus(r.defenderId, false);

  let html = `
    <div style="display:grid;grid-template-columns:1fr 1fr;gap:12px;margin-bottom:12px;">
      <div class="panel" style="border-color:${atk.color}">
        <h3 style="color:${atk.color}">⚔️ Atakujący: ${atk.name}</h3>
        <div>Kości: <strong>${atkDiceCount}</strong> • Bonus stały: <strong>+${atkBonus}</strong></div>
        ${r.attackerDice.length ? `<div class="dice-row">${r.attackerDice.map(v => `<div class="die-face val-${v}">${LP.dieSymbol(v)}<span style="font-size:10px;">${v}</span></div>`).join('')}</div><strong>Suma: ${r.attackerTotal} pkt</strong>` : ''}
      </div>
      <div class="panel" style="border-color:${def.color}">
        <h3 style="color:${def.color}">🛡️ Broniący: ${def.name}</h3>
        <div>Kości: <strong>${defDiceCount}</strong> • Bonus stały: <strong>+${defBonus}</strong></div>
        ${r.defenderDice.length ? `<div class="dice-row">${r.defenderDice.map(v => `<div class="die-face val-${v}">${LP.dieSymbol(v)}<span style="font-size:10px;">${v}</span></div>`).join('')}</div><strong>Suma: ${r.defenderTotal} pkt</strong>` : ''}
      </div>
    </div>
  `;

  let actions = '';

  if (r.step === 'SUPPORT') {
    html += `
      <div class="panel">
        <h4>📢 „Kto nas wesprze?” (Wsparcie = +1 kość, obietnice nie są wiążące!)</h4>
        ${r.supporters.map((sup, idx) => {
          const sp = s.players[sup.playerId];
          return `
            <div style="display:flex;justify-content:space-between;align-items:center;margin-top:8px;gap:8px;flex-wrap:wrap;">
              <strong style="color:${sp.color}">${sp.name}</strong>
              <div style="display:flex;gap:5px;">
                <button class="${sup.choice === 'attacker' ? 'btn-danger' : 'btn-secondary'}" onclick="LP.setRaidSupport(${idx}, 'attacker')">Wesprzyj ${atk.name}</button>
                <button class="${sup.choice === 'none' ? '' : 'btn-secondary'}" onclick="LP.setRaidSupport(${idx}, 'none')">Neutralny</button>
                <button class="${sup.choice === 'defender' ? 'btn-success' : 'btn-secondary'}" onclick="LP.setRaidSupport(${idx}, 'defender')">Wesprzyj ${def.name}</button>
              </div>
            </div>
          `;
        }).join('')}
      </div>
    `;
    actions = `<button class="btn-danger" onclick="LP.confirmRaidSupport()">Dalej → Przygotowanie rzutu</button>`;
  } else if (r.step === 'PRE_ROLL') {
    const atkKnights = atk.built.filter(c => c.faction === 'rycerstwo');
    html += `
      <div class="panel">
        <h4>🧀 Ser Godwin herbu Ementaler (${def.name})</h4>
        <p>Jako broniący się możesz wykluczyć 1 kartę Rycerstwa atakującego z tej walki:</p>
        <div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:8px;">
          ${atkKnights.map(c => `
            <button class="btn-danger" onclick="LP.excludeAttackerCard('${c.uid}')">Wyklucz: ${c.name}</button>
          `).join('')}
        </div>
      </div>
    `;
  } else if (r.step === 'READY_TO_ROLL') {
    html += `<p style="text-align:center;">Wszystkie deklaracje zakończone. Strony rzucają kośćmi jednocześnie!</p>`;
    actions = `<button class="btn-danger" onclick="LP.executeRaidRoll()">🎲 RZUĆ KOŚĆMI!</button>`;
  } else if (r.step === 'LOOT') {
    const winner = s.players[r.winnerId];
    const loser = s.players[r.loserId];
    const pickedTotal = r.lootPicked.coins + r.lootPicked.raw + r.lootPicked.luxury;
    const rem = r.lootBudget - pickedTotal;
    html += `
      <div class="panel">
        <h4>🏆 Zwycięża ${winner.name}! Wybierz łup od ${loser.name} (pozostało do wybrania: ${rem}/${r.lootBudget})</h4>
        <div style="display:flex;gap:12px;flex-wrap:wrap;margin-top:8px;">
          <div>🪙 Monety (ma ${loser.coins}): <strong>${r.lootPicked.coins}</strong>
            <button onclick="LP.adjustLoot('coins', 1)" ${rem > 0 && r.lootPicked.coins < loser.coins ? '' : 'disabled'}>+</button>
            <button class="btn-secondary" onclick="LP.adjustLoot('coins', -1)" ${r.lootPicked.coins > 0 ? '' : 'disabled'}>-</button>
          </div>
          <div>🪵 Surowce (ma ${loser.raw}): <strong>${r.lootPicked.raw}</strong>
            <button onclick="LP.adjustLoot('raw', 1)" ${rem > 0 && r.lootPicked.raw < loser.raw ? '' : 'disabled'}>+</button>
            <button class="btn-secondary" onclick="LP.adjustLoot('raw', -1)" ${r.lootPicked.raw > 0 ? '' : 'disabled'}>-</button>
          </div>
          <div>💎 Luksusowe (ma ${loser.luxury}): <strong>${r.lootPicked.luxury}</strong>
            <button onclick="LP.adjustLoot('luxury', 1)" ${rem > 0 && r.lootPicked.luxury < loser.luxury ? '' : 'disabled'}>+</button>
            <button class="btn-secondary" onclick="LP.adjustLoot('luxury', -1)" ${r.lootPicked.luxury > 0 ? '' : 'disabled'}>-</button>
          </div>
        </div>
      </div>
    `;
    actions = `<button class="btn-success" ${rem === 0 ? '' : 'disabled'} onclick="LP.finishRaid()">Zabierz łup i zakończ najazd</button>`;
  } else if (r.step === 'RESULT') {
    const msg = r.winnerId === null
      ? '🤝 Remis! Obie strony rozchodzą się bez strat.'
      : `🏆 Zwycięża ${s.players[r.winnerId].name}!`;
    html += `<h3 style="text-align:center;color:var(--gold-bright);">${msg}</h3>`;
    actions = `<button class="btn-success" onclick="LP.finishRaid()">${r.isTiebreaker && r.winnerId === null ? '🎲 Powtórz pojedynek!' : 'Zakończ najazd'}</button>`;
  }

  document.getElementById('raidModalBody').innerHTML = html;
  document.getElementById('raidModalActions').innerHTML = actions;
  LP.openModal('raidModal');
};

LP.setRaidSupport = function(supIdx, choice) {
  LP.raidState.supporters[supIdx].choice = choice;
  LP.renderRaidModal();
};

LP.confirmRaidSupport = function() {
  LP.raidState.step = 'PRE_ROLL';
  LP.advanceRaidPreRollCheck();
  LP.renderRaidModal();
};

LP.excludeAttackerCard = function(uid) {
  LP.raidState.excludedAttackerCardUid = uid;
  LP.log(`🧀 Ser Godwin wyklucza kartę rycerstwa przeciwnika z tej walki!`, 'raid');
  LP.raidState.step = 'READY_TO_ROLL';
  LP.renderRaidModal();
};

LP.adjustLoot = function(resKey, delta) {
  LP.raidState.lootPicked[resKey] += delta;
  LP.renderRaidModal();
};

LP.showGameOverModal = function(winners) {
  LP.showChoiceModal(
    '🏆 KONIEC GRY — ŁASKA PAŃSKA ZDOBYTA!',
    `<p style="font-size:16px;">Zwycięża: <strong style="color:var(--gold-bright);">${winners.map(w => w.name).join(', ')}</strong>!</p>
     <p>Król jest zachwycony (albo w końcu zasnął na tronie). Dziękujemy za playtest!</p>`,
    [{ label: 'Zagraj ponownie', onClick: () => LP.openModal('setupModal') }]
  );
};
