// Üst çubuk (ses, ayar, ana menü) ve Firebase ayar penceresi.
import { state } from '../state.js';
import { audio, playClickSound, startMenuMusic, stopMenuMusic, updateAudioButton } from '../services/audio.js';
import { saveFirebaseUrl, stopPolling } from '../services/sync.js';
import { $, showToast } from '../ui/dom.js';
import { showScreen, updateSyncBadge, isInMenu } from '../ui/router.js';

export function initTopbar() {
  $('btnHome').onclick = () => {
    stopPolling();
    showScreen('screenHome');
  };

  $('btnOpenSettings').onclick = () => {
    $('inputFbUrl').value = state.fbUrl;
    $('modalSettings').classList.remove('hidden');
  };
  $('btnCloseSettings').onclick = () => $('modalSettings').classList.add('hidden');
  $('btnSaveSettings').onclick = () => {
    saveFirebaseUrl($('inputFbUrl').value);
    updateSyncBadge();
    $('modalSettings').classList.add('hidden');
    showToast('Ayar kaydedildi!');
  };

  // Ses açılınca müziği aşağıdaki genel tıklama dinleyicisi başlatır.
  $('btnToggleAudio').onclick = () => {
    audio.muted = !audio.muted;
    updateAudioButton();
    if (audio.muted) stopMenuMusic();
  };

  // Tarayıcılar sesi ilk etkileşimden önce engellediği için menü müziği de burada başlar.
  document.addEventListener('click', (e) => {
    if (!e.target.closest('button')) return;
    playClickSound();
    if (isInMenu()) startMenuMusic();
  });

  updateAudioButton();
  updateSyncBadge();
}
