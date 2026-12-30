let stream = null;
let request = 0;

export const isCameraSupported = () => Boolean(navigator.mediaDevices && navigator.mediaDevices.getUserMedia);
export const isCameraOpen = () => Boolean(stream);

export function stopCamera() {
  request += 1;
  if (!stream) return;
  stream.getTracks().forEach(t => t.stop());
  stream = null;
}

// Kamera açılana kadar ekrandan çıkıldıysa akışı hemen kapatır ve false döner.
export async function openCamera(video) {
  const current = ++request;
  const opened = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'user', width: 280, height: 280 }, audio: false });
  if (current !== request) {
    opened.getTracks().forEach(t => t.stop());
    return false;
  }
  stream = opened;
  video.srcObject = stream;
  return true;
}

// Kaynağın ortasından kare kırpar ve küçük bir JPEG data URL döndürür.
export function captureSquare(source, width, height, canvas, { mirror = false } = {}) {
  const ctx = canvas.getContext('2d');
  const size = Math.min(width, height);
  ctx.save();
  if (mirror) {
    ctx.translate(canvas.width, 0);
    ctx.scale(-1, 1);
  }
  ctx.drawImage(source, (width - size) / 2, (height - size) / 2, size, size, 0, 0, canvas.width, canvas.height);
  ctx.restore();
  return canvas.toDataURL('image/jpeg', 0.6);
}
