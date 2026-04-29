/**
 * 4-level Bayer dithering, mirroring CrossPoint's
 * lib/Epub/Epub/converters/DitherUtils.h implementation.
 */
const BAYER_4X4 = [
  [0, 8, 2, 10],
  [12, 4, 14, 6],
  [3, 11, 1, 9],
  [15, 7, 13, 5],
];

const LEVELS = [0, 85, 170, 255];

function applyBayerDither4Level(gray: number, x: number, y: number): number {
  const bayer = BAYER_4X4[y & 3][x & 3];
  const dither = (bayer - 8) * 5;
  const adjusted = Math.max(0, Math.min(255, gray + dither));
  if (adjusted < 64) return 0;
  if (adjusted < 128) return 1;
  if (adjusted < 192) return 2;
  return 3;
}

export async function ditherImage(src: string): Promise<string> {
  const img = await loadImage(src);
  const canvas = document.createElement("canvas");
  canvas.width = img.naturalWidth;
  canvas.height = img.naturalHeight;
  const ctx = canvas.getContext("2d", { willReadFrequently: true });
  if (!ctx) return src;

  ctx.drawImage(img, 0, 0);
  const data = ctx.getImageData(0, 0, canvas.width, canvas.height);
  const pixels = data.data;

  for (let y = 0; y < canvas.height; y++) {
    for (let x = 0; x < canvas.width; x++) {
      const i = (y * canvas.width + x) * 4;
      const gray = Math.round(0.299 * pixels[i] + 0.587 * pixels[i + 1] + 0.114 * pixels[i + 2]);
      const level = applyBayerDither4Level(gray, x, y);
      const v = LEVELS[level];
      pixels[i] = v;
      pixels[i + 1] = v;
      pixels[i + 2] = v;
    }
  }

  ctx.putImageData(data, 0, 0);
  return canvas.toDataURL("image/png");
}

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.onload = () => resolve(img);
    img.onerror = reject;
    img.src = src;
  });
}

export async function ditherAllImages(root: HTMLElement): Promise<void> {
  const imgs = Array.from(root.querySelectorAll("img"));
  await Promise.all(
    imgs.map(async (img) => {
      const src = img.getAttribute("src");
      if (!src || img.dataset.dithered === "1") return;
      try {
        const dataUrl = await ditherImage(src);
        img.src = dataUrl;
        img.dataset.dithered = "1";
        img.style.filter = "none";
      } catch {
        /* leave original on failure */
      }
    })
  );
}
