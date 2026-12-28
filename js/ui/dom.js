export const $ = (id) => document.getElementById(id);

export function showToast(msg) {
  const el = $('toast');
  el.textContent = msg;
  el.classList.remove('hidden');
  setTimeout(() => el.classList.add('hidden'), 2600);
}

export function avatarHtml(photo) {
  return photo ? `<img src="${photo}" class="player-avatar-sm" alt="" />` : '';
}

// Fotoğraf varsa resmi, yoksa yedek vizörü gösterir.
export function setPhotoOrFallback(img, fallback, photo) {
  if (photo) img.src = photo;
  img.classList.toggle('hidden', !photo);
  fallback.classList.toggle('hidden', Boolean(photo));
}

// Tek seçimli oyuncu butonları (gece hedefi ve oylama).
export function renderTargets(box, players, selectedClass, onSelect) {
  box.innerHTML = '';
  players.forEach(p => {
    const b = document.createElement('button');
    b.className = 'target-btn';
    b.innerHTML = `${avatarHtml(p.photo)}<span>${p.name}</span>`;
    b.onclick = () => {
      if (onSelect(p) === false) return;
      [...box.children].forEach(c => c.classList.remove(selectedClass));
      b.classList.add(selectedClass);
    };
    box.appendChild(b);
  });
}
