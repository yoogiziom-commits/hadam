// js/ui/main.js
// Inicjalizacja gry, obsługa ekranu startowego i Panelu Testerskiego (Debug)

window.LP = window.LP || {};

LP.updateSetupPlayerInputs = function() {
  const count = parseInt(document.getElementById('playerCountSelect').value, 10);
  const container = document.getElementById('playerNamesContainer');
  const defaults = ['Baron Zbyszko', 'Hrabia Knur', 'Księżna Jadwiga', 'Rycerz Ementaler'];
  let html = '';
  for (let i = 0; i < count; i++) {
    html += `
      <div style="margin-bottom:6px;display:flex;align-items:center;gap:8px;">
        <span class="player-star" style="background:${LP.PLAYER_COLORS[i]}">${i + 1}</span>
        <input type="text" id="pName_${i}" value="${defaults[i]}" style="flex:1;padding:6px 8px;border-radius:6px;border:1px solid #8c6e46;background:#1c120b;color:#fff;">
      </div>
    `;
  }
  container.innerHTML = html;
};

LP.startFromSetup = function() {
  const count = parseInt(document.getElementById('playerCountSelect').value, 10);
  const names = [];
  for (let i = 0; i < count; i++) {
    names.push(document.getElementById(`pName_${i}`).value || `Baron ${i + 1}`);
  }
  const hotSeatPrivacy = document.getElementById('hotSeatCheck').checked;
  LP.closeModal('setupModal');
  LP.initGame(names, { hotSeatPrivacy });
  LP.render();
};

// Panel Testerski (Debug)
LP.toggleDebug = function() {
  document.getElementById('debugDrawer').classList.toggle('hidden');
};

LP.debugAddRes = function(type, amount) {
  const p = LP.getActivePlayer();
  if (!p) return;
  p[type] = (p[type] || 0) + amount;
  LP.log(`🛠️ [TEST] ${p.name} otrzymuje +${amount} (${type}).`, 'system');
  LP.render();
};

LP.debugTriggerEvent = function() {
  if (!LP.state) return;
  LP.triggerNextEvent();
};

window.addEventListener('DOMContentLoaded', () => {
  LP.updateSetupPlayerInputs();
  LP.openModal('setupModal');
});
