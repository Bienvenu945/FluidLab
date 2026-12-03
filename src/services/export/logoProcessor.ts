const MAX_RAW_LOGO_BYTES = 2 * 1024 * 1024;
const MAX_OUTPUT_WIDTH = 280;
const MAX_OUTPUT_HEIGHT = 96;

/**
 * Validates an uploaded image file (PNG, JPEG, WebP, SVG) and rasterizes it
 * onto an offscreen canvas into a compact, sanitized PNG Data URL suitable for jsPDF and localStorage.
 */
export async function processUploadedLogoFile(file: File): Promise<string> {
  if (file.size > MAX_RAW_LOGO_BYTES) {
    throw new Error('Image trop volumineuse (max 2 Mo).');
  }

  const lower = file.name.toLowerCase();
  const allowedExt = ['.png', '.jpg', '.jpeg', '.webp', '.svg'];
  if (!allowedExt.some((ext) => lower.endsWith(ext))) {
    throw new Error('Format non supporté. Utilisez PNG, JPEG, WebP ou SVG.');
  }

  const objectUrl = URL.createObjectURL(file);
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new Image();
      el.onload = () => resolve(el);
      el.onerror = () => reject(new Error('Impossible de décoder l’image sélectionnée.'));
      el.src = objectUrl;
    });

    const w = img.naturalWidth || MAX_OUTPUT_WIDTH;
    const h = img.naturalHeight || MAX_OUTPUT_HEIGHT;
    const scale = Math.min(1, MAX_OUTPUT_WIDTH / w, MAX_OUTPUT_HEIGHT / h);
    const targetW = Math.max(1, Math.round(w * scale));
    const targetH = Math.max(1, Math.round(h * scale));

    const canvas = document.createElement('canvas');
    canvas.width = targetW;
    canvas.height = targetH;
    const ctx = canvas.getContext('2d');
    if (!ctx) {
      throw new Error('Contexte graphique indisponible dans ce navigateur.');
    }

    ctx.clearRect(0, 0, targetW, targetH);
    ctx.drawImage(img, 0, 0, targetW, targetH);

    const pngDataUrl = canvas.toDataURL('image/png');
    if (pngDataUrl.length > 320_000) {
      return canvas.toDataURL('image/jpeg', 0.88);
    }
    return pngDataUrl;
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
}
