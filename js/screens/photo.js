import { state } from '../state.js';
import { stopCamera, openCamera, isCameraSupported, isCameraOpen, captureSquare } from '../services/camera.js';
import { $, showToast } from '../ui/dom.js';
import { showScreen } from '../ui/router.js';

let onAllDone = () => {};

export function startPhotoRegistration() {
  state.photoIdx = 0;
  openPhotoStep();
}

function openPhotoStep() {
  const p = state.players[state.photoIdx];
  if (!p) {
    stopCamera();
    onAllDone();
    return;
  }
  $('photoProgressPill').textContent = `KAYIT ${state.photoIdx + 1} / ${state.players.length}`;
  $('photoPlayerName').textContent = `${p.name}, sıra sizde!`;
  showScreen('screenPhoto');
  startCamera();
}

function nextPlayer() {
  state.photoIdx += 1;
  openPhotoStep();
}

// Canlı kamera görüntüsü ile çekilmiş fotoğraf önizlemesi arasında geçiş yapar.
function setPreviewMode(hasPhoto) {
  $('camVideo').classList.toggle('hidden', hasPhoto);
  $('camPreview').classList.toggle('hidden', !hasPhoto);
  $('btnSnapPhoto').classList.toggle('hidden', hasPhoto);
  $('btnRetakePhoto').classList.toggle('hidden', !hasPhoto);
  $('btnConfirmPhoto').disabled = !hasPhoto;
}

async function startCamera() {
  stopCamera();
  setPreviewMode(false);
  state.currentPhotoData = null;
  const status = $('camStatus');
  status.textContent = 'Kamera açılıyor...';

  if (!isCameraSupported()) {
    status.textContent = 'Kamera izni yok — aşağıdaki yedek butonu kullanabilirsin.';
    return;
  }
  try {
    await openCamera($('camVideo'));
    status.textContent = 'Hazır! Gülümse ve çek 📸';
  } catch (_e) {
    status.textContent = 'Kamera açılamadı — aşağıdaki yedek butondan çekebilirsin.';
  }
}

function showCaptured(dataUrl, statusText) {
  state.currentPhotoData = dataUrl;
  $('camPreview').src = dataUrl;
  setPreviewMode(true);
  $('camStatus').textContent = statusText;
}

function snapPhoto() {
  const video = $('camVideo');
  if (!isCameraOpen() || !video.videoWidth) {
    showToast('Kamera hazır değil, yedek butonu kullan.');
    return;
  }
  const dataUrl = captureSquare(video, video.videoWidth, video.videoHeight, $('camCanvas'), { mirror: true });
  showCaptured(dataUrl, 'Harika çıktı! Onayla ve sonraki oyuncuya ver.');
}

function loadPhotoFile(e) {
  const file = e.target.files && e.target.files[0];
  if (!file) return;
  const reader = new FileReader();
  reader.onload = (ev) => {
    const img = new Image();
    img.onload = () => showCaptured(captureSquare(img, img.width, img.height, $('camCanvas')), 'Fotoğraf yüklendi!');
    img.src = ev.target.result;
  };
  reader.readAsDataURL(file);
  e.target.value = '';
}

export function initPhoto({ onDone }) {
  onAllDone = onDone;
  $('btnSnapPhoto').onclick = snapPhoto;
  $('btnRetakePhoto').onclick = startCamera;
  $('inputFilePhoto').onchange = loadPhotoFile;
  $('btnSkipPhoto').onclick = nextPlayer;
  $('btnConfirmPhoto').onclick = () => {
    const p = state.players[state.photoIdx];
    if (p) p.photo = state.currentPhotoData || '';
    nextPlayer();
  };
}
