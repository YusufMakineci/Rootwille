// Üst çubuk (ses, ayar, çıkış) ve Firebase ayar penceresi.
import { state } from '../state.js';
import { audio, playClick, startMenuMusic, stopMenuMusic } from '../services/audio.js';
import { saveFirebaseUrl } from '../services/roomStore.js';
import { stopPolling } from '../services/roomSync.js';
import { $, showToast } from '../ui/dom.js';
import { showScreen, updateTopbar, isInMenu } from '../ui/router.js';

export function initTopbar() {
  $('btnHome').onclick = () => {
    stopPolling();
    state.roleMode = null;
    showScreen('screenHome');
  };

  $('btnOpenSettings').onclick = () => {
    $('inputFbUrl').value = state.fbUrl;
    $('modalSettings').classList.remove('hidden');
  };
  $('btnCloseSettings').onclick = () => $('modalSettings').classList.add('hidden');
  $('btnSaveSettings').onclick = () => {
    saveFirebaseUrl($('inputFbUrl').value);
    $('modalSettings').classList.add('hidden');
    updateTopbar();
    showToast('Firebase URL kaydedildi!');
  };

  // Ses açılınca müziği aşağıdaki genel tıklama dinleyicisi başlatır.
  $('btnToggleAudio').onclick = () => {
    audio.muted = !audio.muted;
    $('btnToggleAudio').textContent = audio.muted ? '🔇 SES' : '🔊 SES';
    $('btnToggleAudio').classList.toggle('red', audio.muted);
    if (audio.muted) stopMenuMusic();
  };

  // Tarayıcılar sesi ilk etkileşimden önce engellediği için menü müziği de burada başlar.
  document.addEventListener('click', (e) => {
    if (!e.target.closest('button')) return;
    playClick();
    if (isInMenu()) startMenuMusic();
  });

  updateTopbar();
}
