import { state } from '../state.js';
import { stopCamera, openCamera, isCameraSupported, isCameraOpen, captureSquare } from '../services/camera.js';
import { $, showToast } from '../ui/dom.js';
import { showScreen } from '../ui/router.js';

export function openPhotoStep() {
  $('photoTitle').textContent = `${state.myName}, fotoğrafın`;
  showScreen('screenPhoto');
  startCamera();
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
  state.myPhoto = '';
  const status = $('camStatus');
  if (!isCameraSupported()) {
    status.textContent = 'Kamera yok. Galeriden seçebilir ya da fotoğrafsız girebilirsin.';
    return;
  }
  try {
    if (await openCamera($('camVideo'))) status.textContent = 'Hazır! Çek 📸';
  } catch (_e) {
    status.textContent = 'Kamera izni verilmedi. Galeriden seçebilir ya da fotoğrafsız girebilirsin.';
  }
}

function showCaptured(dataUrl) {
  state.myPhoto = dataUrl;
  $('camPreview').src = dataUrl;
  setPreviewMode(true);
}

function snapPhoto() {
  const video = $('camVideo');
  if (!isCameraOpen() || video.readyState < HTMLMediaElement.HAVE_CURRENT_DATA) return showToast('Kamera hazır değil.');
  showCaptured(captureSquare(video, video.videoWidth, video.videoHeight, $('camCanvas'), { mirror: true }));
}

function loadPhotoFile(e) {
  const file = e.target.files && e.target.files[0];
  if (!file) return;
  const reader = new FileReader();
  reader.onload = (ev) => {
    const img = new Image();
    img.onload = () => showCaptured(captureSquare(img, img.width, img.height, $('camCanvas')));
    img.src = ev.target.result;
  };
  reader.readAsDataURL(file);
  e.target.value = '';
}

export function initPhoto({ onDone }) {
  $('btnSnapPhoto').onclick = snapPhoto;
  $('btnRetakePhoto').onclick = startCamera;
  $('inputFilePhoto').onchange = loadPhotoFile;

  // Yavaş bağlantıda iki kez basılırsa odaya iki kez girilmez
  let sending = false;
  const finish = async () => {
    if (sending) return;
    sending = true;
    stopCamera();
    try { await onDone(); } finally { sending = false; }
  };
  $('btnConfirmPhoto').onclick = finish;
  $('btnSkipPhoto').onclick = () => {
    state.myPhoto = '';
    finish();
  };
}
