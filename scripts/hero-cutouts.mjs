// Turns the front and back pictures in public/Jersey into the transparent cut-outs
// that hang on the homepage rail (public/Jersey/cutouts).
// After replacing a picture, run: node scripts/hero-cutouts.mjs
import { mkdirSync } from "node:fs";
import { fileURLToPath } from "node:url";
import sharp from "sharp";

const IN = fileURLToPath(new URL("../public/Jersey/", import.meta.url));
const OUT = `${IN}cutouts/`;

// How light (0-255, all three channels) a pixel connected to the edge must be to count as backdrop.
// Lower it for a dark shirt with a white fringe, never for a white one.
const JERSEYS = {
  argentina: 252,
  colombia: 244,
  croatia: 244,
  japan: 252,
  portugal: 244,
  france: 244,
  spain: 244,
};

// The rail's 200 x 310 canvas at 4x. Every shirt gets the same collar height and size limit.
const CANVAS = { width: 800, height: 1240 };
const SHIRT = { width: 740, height: 950, top: 55 };

/** Makes the backdrop transparent. White inside the shirt is kept because the fill starts at the edges. */
async function cutOut(file, white) {
  const { data, info } = await sharp(IN + file).flatten({ background: "#ffffff" }).toColourspace("srgb").ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  const { width, height } = info;
  const seen = new Uint8Array(width * height);
  const queue = [];
  const visit = (x, y) => {
    if (x < 0 || y < 0 || x >= width || y >= height) return;
    const i = y * width + x;
    if (seen[i] || Math.min(data[i * 4], data[i * 4 + 1], data[i * 4 + 2]) < white) return;
    seen[i] = 1;
    queue.push(i);
  };
  for (let x = 0; x < width; x++) { visit(x, 0); visit(x, height - 1); }
  for (let y = 0; y < height; y++) { visit(0, y); visit(width - 1, y); }
  while (queue.length) {
    const i = queue.pop();
    const x = i % width;
    const y = (i - x) / width;
    visit(x + 1, y); visit(x - 1, y); visit(x, y + 1); visit(x, y - 1);
  }

  // Pull the edge in by a pixel to lose the white fringe, then soften it.
  const alpha = new Uint8Array(width * height);
  let left = width, right = 0, top = height, bottom = 0;
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const i = y * width + x;
      if (seen[i] || seen[i - 1] || seen[i + 1] || seen[i - width] || seen[i + width]) continue;
      alpha[i] = 255;
      left = Math.min(left, x); right = Math.max(right, x);
      top = Math.min(top, y); bottom = Math.max(bottom, y);
    }
  }
  const soft = await sharp(alpha, { raw: { width, height, channels: 1 } }).blur(0.6).toColourspace("b-w").raw().toBuffer();
  for (let i = 0; i < soft.length; i++) data[i * 4 + 3] = soft[i];

  return sharp(data, { raw: { width, height, channels: 4 } })
    .extract({ left, top, width: right - left + 1, height: bottom - top + 1 })
    .resize({ width: SHIRT.width, height: SHIRT.height, fit: "inside" })
    .png()
    .toBuffer({ resolveWithObject: true });
}

mkdirSync(OUT, { recursive: true });
for (const [name, white] of Object.entries(JERSEYS)) {
  for (const side of ["front", "back"]) {
    const file = `${name[0].toUpperCase()}${name.slice(1)}-${side === "front" ? "Front" : "Back"}.webp`;
    const { data, info } = await cutOut(file, white);
    await sharp({ create: { ...CANVAS, channels: 4, background: { r: 0, g: 0, b: 0, alpha: 0 } } })
      .composite([{ input: data, left: Math.round((CANVAS.width - info.width) / 2), top: SHIRT.top }])
      .webp({ quality: 90, alphaQuality: 95 })
      .toFile(`${OUT}${name}-${side}.webp`);
    console.log(`${file} -> cutouts/${name}-${side}.webp (${info.width} x ${info.height})`);
  }
}
