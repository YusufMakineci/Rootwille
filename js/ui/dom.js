export const $ = (id) => document.getElementById(id);

export function showToast(msg) {
  const el = $('toast');
  el.textContent = msg;
  el.classList.remove('hidden');
  setTimeout(() => el.classList.add('hidden'), 2600);
}

// Girişteki ilk 4 rakamı döndürür; eksikse null.
export function readRoomCode(inputId) {
  const code = ($(inputId).value || '').replace(/\D/g, '').slice(0, 4);
  return code.length === 4 ? code : null;
}

export function avatarHtml(photo) {
  return photo ? `<img src="${photo}" class="player-avatar-sm" alt="" />` : '';
}

export function playerCardHtml(p, badgesHtml) {
  return `
    <div class="p-card ${p.alive ? '' : 'dead'}">
      <div style="display:flex;align-items:center;gap:10px;">${avatarHtml(p.photo)}<span class="p-name">${p.name}</span></div>
      ${badgesHtml}
    </div>
  `;
}

// Tek seçimli oyuncu butonları (gece hedefi ve oylama).
export function renderTargets(box, players, selectedId, selectedClass, onSelect) {
  box.innerHTML = '';
  players.forEach(p => {
    const b = document.createElement('button');
    b.className = 'target-btn' + (selectedId === p.id ? ' ' + selectedClass : '');
    b.innerHTML = `${avatarHtml(p.photo)}<span>${p.name}</span>`;
    b.onclick = () => onSelect(p.id);
    box.appendChild(b);
  });
}
