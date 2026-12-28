let stream = null;

export const isCameraSupported = () => Boolean(navigator.mediaDevices && navigator.mediaDevices.getUserMedia);
export const isCameraOpen = () => Boolean(stream);

export function stopCamera() {
  if (!stream) return;
  stream.getTracks().forEach(t => t.stop());
  stream = null;
}

export async function openCamera(video) {
  stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'user', width: 320, height: 320 }, audio: false });
  video.srcObject = stream;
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
  return canvas.toDataURL('image/jpeg', 0.65);
}
