// Lector de códigos de barras con la cámara trasera (ZXing).
let loading;
function loadZXing() {
  if (window.ZXing) return Promise.resolve(window.ZXing);
  loading ||= new Promise((resolve, reject) => {
    const s = document.createElement('script');
    s.src = './vendor/zxing.min.js';
    s.onload = () => resolve(window.ZXing);
    s.onerror = () => reject(new Error('No se pudo cargar el lector'));
    document.head.appendChild(s);
  });
  return loading;
}

// Arranca el escáner en un <video>. Llama onCode(código) una vez y para.
// Devuelve una función para pararlo.
export async function startScanner(video, onCode, onError) {
  const ZXing = await loadZXing();
  const hints = new Map();
  hints.set(ZXing.DecodeHintType.POSSIBLE_FORMATS, [
    ZXing.BarcodeFormat.EAN_13, ZXing.BarcodeFormat.EAN_8,
    ZXing.BarcodeFormat.UPC_A, ZXing.BarcodeFormat.UPC_E, ZXing.BarcodeFormat.CODE_128,
  ]);
  hints.set(ZXing.DecodeHintType.TRY_HARDER, true);
  const reader = new ZXing.BrowserMultiFormatReader(hints, 250);
  let done = false;
  const stop = () => {
    done = true;
    try { reader.reset(); } catch {}
  };
  video.setAttribute('playsinline', '');
  video.muted = true;
  try {
    await reader.decodeFromConstraints(
      { video: { facingMode: { ideal: 'environment' }, width: { ideal: 1280 }, height: { ideal: 720 } } },
      video,
      (result) => {
        if (result && !done) {
          done = true;
          if (navigator.vibrate) navigator.vibrate(60);
          const code = result.getText();
          stop();
          onCode(code);
        }
      }
    );
  } catch (e) {
    stop();
    onError?.(e);
  }
  return stop;
}
