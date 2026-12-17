// Renders the sample jersey pictures in public/demo/kits.
// Each shirt is shaded from a height map (rounded edges, seams, folds and fabric weave).
// They are original designs: no club crests, sponsor logos or player likenesses.
// Replace them with photos of your own stock.
//
// Usage: node scripts/render-kits.mjs [kit-name ...]
import { mkdirSync } from "node:fs";
import { fileURLToPath } from "node:url";
import sharp from "sharp";

const OUT = fileURLToPath(new URL("../public/demo/kits/", import.meta.url));
mkdirSync(OUT, { recursive: true });

export const KITS = {
  "japan-2006": { base: "#16318f", second: "#5f93de", style: "flames", trim: "#ffffff", number: "10", name: "NAKA" },
  "barcelona-2017": { base: "#1c2a6b", second: "#97173f", style: "stripes", trim: "#97173f", ink: "#f2c14e", number: "10", name: "CAPTAIN" },
  "juventus-home": { base: "#f1f1ef", second: "#17171a", style: "stripes", trim: "#17171a", ink: "#c9a227", number: "9", name: "FORZA" },
  "chelsea-home": { base: "#1245bd", second: "#1b51cc", style: "pinstripes", trim: "#f4f6fb", number: "7", name: "BLUES" },
  "argentina-home": { base: "#f3f6f9", second: "#74b9ea", style: "stripes", trim: "#16213a", ink: "#16213a", number: "10", name: "ALBICELESTE" },
  "brazil-home": { base: "#f7d20c", second: "#efc400", style: "diamonds", trim: "#0b8444", ink: "#0b6b3a", number: "11", name: "SELECAO" },
  "portugal-home": { base: "#ae1020", second: "#0d6338", style: "chevron", trim: "#d9b04a", number: "7", name: "NAVEGADOR" },
  "germany-away": { base: "#1b1c21", second: "#c8102e", style: "chevron", trim: "#f2c14e", number: "17", name: "ADLER" },
  "milan-retro": { base: "#c20f2c", second: "#131315", style: "stripes", trim: "#f5f5f5", number: "3", name: "ROSSO" },
  "united-retro": { base: "#b30e1f", second: "#a30b1a", style: "diamonds", trim: "#141416", number: "7", name: "LEGEND" },
  "miami-home": { base: "#f3b4c9", second: "#eea6be", style: "pinstripes", trim: "#17171a", ink: "#17171a", number: "10", name: "MIAMI" },
  "training-black": { base: "#191a1f", second: "#d32a3a", style: "sash", trim: "#d32a3a", number: "", name: "TRAINING" },
  "training-teal": { base: "#0f6d69", second: "#0b5754", style: "pinstripes", trim: "#dcefed", number: "", name: "TRAINING" },
  "custom-team": { base: "#561d86", second: "#efbd45", style: "hoops", trim: "#efbd45", number: "00", name: "YOUR NAME" },
};

// ---- Shapes, in a 1000 x 1000 design space ----

const mirror = (d) =>
  d.replace(/(-?\d+(?:\.\d+)?),(-?\d+(?:\.\d+)?)/g, (_, x, y) => `${1000 - Number(x)},${y}`);

const TORSO =
  "L700,166 C708,220 706,300 694,372 C686,460 676,560 684,645 C691,735 702,815 708,876 C640,901 360,901 292,876 C298,815 309,735 316,645 C324,560 314,460 306,372 C294,300 292,220 300,166 Z";

const FLAT_SLEEVE =
  "M300,166 C266,176 240,196 220,224 C190,268 158,320 133,371 C158,399 198,422 238,434 C258,407 282,387 306,372 C294,300 292,220 300,166 Z";
// Sleeves hang straighter when the shirt is on a hanger.
const HUNG_SLEEVE =
  "M300,166 C268,178 250,204 240,250 C226,318 214,385 206,448 C232,466 268,473 303,468 C305,436 306,404 306,372 C294,300 292,220 300,166 Z";

const FRONT_TOP = "M410,128 C440,108 560,108 590,128";
const BACK_TOP = "M410,128 C440,154 560,154 590,128";

function shapes(view, pose) {
  const sleeve = pose === "hung" ? HUNG_SLEEVE : FLAT_SLEEVE;
  const top = view === "back" ? BACK_TOP : FRONT_TOP;
  const body = `<path d="${top} ${TORSO}"/>`;
  return {
    parts: [body, `<path d="${sleeve}"/>`, `<path d="${mirror(sleeve)}"/>`],
    opening: view === "front" ? "M410,128 C440,108 560,108 590,128 C576,184 542,212 500,212 C458,212 424,184 410,128 Z" : null,
  };
}

// ---- Colour layer ----

const range = (n) => Array.from({ length: n }, (_, i) => i);

function pattern({ style, base, second }) {
  switch (style) {
    case "stripes":
      return range(9).map((i) => `<rect x="${150 + i * 84}" y="0" width="42" height="1200" fill="${second}"/>`).join("");
    case "pinstripes":
      return range(40).map((i) => `<rect x="${110 + i * 20}" y="0" width="5" height="1200" fill="${second}"/>`).join("");
    case "hoops":
      return range(9).map((i) => `<rect x="0" y="${268 + i * 104}" width="1000" height="48" fill="${second}"/>`).join("");
    case "diamonds":
      return range(26)
        .flatMap((row) =>
          range(24).map((col) => {
            const x = 90 + col * 36 + (row % 2) * 18;
            const y = 90 + row * 34;
            return `<path d="M${x},${y - 13} l13,13 l-13,13 l-13,-13 Z" fill="${second}"/>`;
          }),
        )
        .join("");
    case "sash":
      return `<path d="M300,150 L410,120 L720,880 L600,900 Z" fill="${second}"/><path d="M425,118 L450,112 L750,860 L732,872 Z" fill="${second}"/>`;
    case "chevron":
      return `<path d="M270,300 L500,440 L730,300 L730,392 L500,532 L270,392 Z" fill="${second}"/><path d="M270,418 L500,558 L730,418 L730,440 L500,580 L270,440 Z" fill="${second}"/>`;
    case "flames":
      return `<defs><linearGradient id="fl" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${second}"/><stop offset="1" stop-color="${second}" stop-opacity=".25"/></linearGradient></defs>
        <path d="M316,880 C300,740 396,700 340,560 C440,650 396,730 430,800 C456,700 540,640 478,430 C610,570 512,680 566,770 C610,700 668,660 632,540 C740,660 668,760 700,880 Z" fill="url(#fl)"/>`;
    default:
      return `<rect width="1000" height="1200" fill="${base}"/>`;
  }
}

const dashed = (d, colour) =>
  `<path d="${d}" fill="none" stroke="${colour}" stroke-width="1.6" stroke-dasharray="7 5" stroke-opacity=".5"/>`;

const emblem = (x, y, kit) => `<g transform="translate(${x} ${y})">
  <path d="M-34,-40 L34,-40 L34,2 C34,28 16,42 0,50 C-16,42 -34,28 -34,2 Z" fill="${kit.trim}" stroke="#ffffff" stroke-width="4"/>
  <path d="M-34,-40 L34,-40 L34,2 C34,28 16,42 0,50 C-16,42 -34,28 -34,2 Z" fill="none" stroke="#000000" stroke-opacity=".28" stroke-width="1.5"/>
  <path d="M0,-24 L7,-7 L25,-6 L11,5 L16,23 L0,13 L-16,23 L-11,5 L-25,-6 L-7,-7 Z" fill="${kit.trim.toLowerCase() === "#ffffff" || kit.trim.startsWith("#f") || kit.trim.startsWith("#dc") ? kit.base : "#ffffff"}"/>
</g>`;

const printed = (text, x, y, size, fill, outline, spacing = 0) =>
  `<text x="${x}" y="${y}" font-family="Arial Narrow, Arial, sans-serif" font-weight="800" font-size="${size}" letter-spacing="${spacing}" text-anchor="middle" fill="${fill}" stroke="${outline}" stroke-width="${Math.max(2, size * 0.035)}" paint-order="stroke">${text}</text>`;

function colourLayer(kit, view, pose) {
  const ink = kit.ink ?? "#ffffff";
  const outline = ink === "#ffffff" ? "#0000004d" : "#ffffffcc";
  const body = `<rect width="1000" height="1200" fill="${kit.base}"/>${pattern(kit)}`;

  const sleeve = pose === "hung" ? HUNG_SLEEVE : FLAT_SLEEVE;
  const cuff = pose === "hung"
    ? "M206,448 C232,466 268,473 303,468"
    : "M133,371 C158,399 198,422 238,434";
  const sleeves = [sleeve, mirror(sleeve)]
    .map((d) => `<path d="${d}" fill="${kit.base}" stroke="${kit.base}" stroke-width="3"/>`)
    .join("");
  const cuffs = [cuff, mirror(cuff)]
    .map((d) => `<path d="${d}" fill="none" stroke="${kit.trim}" stroke-width="40"/>`)
    .join("");

  const top = view === "back" ? BACK_TOP : FRONT_TOP;
  const parts = [body, sleeves, cuffs];

  // Stitch lines along hem, cuffs and armholes.
  const stitch = kit.base === "#f1f1ef" || kit.base === "#f3f6f9" ? "#555555" : "#ffffff";
  parts.push(dashed("M295,858 C362,882 638,882 705,858", stitch));
  parts.push(dashed("M313,170 C305,230 308,300 318,368", stitch), dashed(mirror("M313,170 C305,230 308,300 318,368"), stitch));

  if (view === "front") {
    // Inside of the back, seen through the neck opening.
    parts.push(
      `<path d="M410,128 C440,108 560,108 590,128 C576,184 542,212 500,212 C458,212 424,184 410,128 Z" fill="${kit.base}"/>`,
      `<path d="M410,128 C440,108 560,108 590,128 C576,184 542,212 500,212 C458,212 424,184 410,128 Z" fill="#000000" fill-opacity=".42"/>`,
      `<rect x="480" y="146" width="40" height="26" rx="2" fill="#f4f4f4" fill-opacity=".9"/>`,
      printed("M", 500, 166, 20, "#222222", "none"),
      `<path d="${FRONT_TOP}" fill="none" stroke="${kit.trim}" stroke-width="30"/>`,
      `<path d="M410,128 C424,184 458,212 500,212 C542,212 576,184 590,128" fill="none" stroke="${kit.trim}" stroke-width="27" stroke-linecap="round"/>`,
      dashed("M386,142 C400,216 446,248 500,248 C554,248 600,216 614,142", stitch),
      emblem(598, 305, kit),
      `<circle cx="402" cy="296" r="19" fill="none" stroke="${ink}" stroke-width="7"/><circle cx="402" cy="296" r="6" fill="${ink}"/>`,
    );
    if (kit.number) parts.push(printed(kit.number, 500, 470, 150, ink, outline));
    else parts.push(printed(kit.name, 500, 420, 58, ink, "none", 6));
  } else {
    parts.push(`<path d="${top}" fill="none" stroke="${kit.trim}" stroke-width="30"/>`);
    const nameSize = kit.name.length > 8 ? 46 : 60;
    parts.push(printed(kit.name, 500, 300, nameSize, ink, outline, 6));
    if (kit.number) parts.push(printed(kit.number, 500, 555, 250, ink, outline));
  }
  return parts.join("");
}

// ---- Folds, as a greyscale drawing: lighter than mid grey is raised ----

const stroke = (d, tone, width, opacity) =>
  `<path d="${d}" fill="none" stroke="${tone > 0 ? "#ffffff" : "#000000"}" stroke-width="${width}" stroke-opacity="${opacity}" stroke-linecap="round"/>`;

function folds(view, pose) {
  const both = (d, tone, width, opacity) => stroke(d, tone, width, opacity) + stroke(mirror(d), tone, width, opacity * 0.85);
  const hung = pose === "hung";
  const broad = [
    // Drape from the shoulders and the underarm.
    both("M318,372 C372,420 408,500 420,610", -1, 38, 0.55),
    both("M332,352 C396,398 434,474 448,590", 1, 34, 0.45),
    stroke("M372,640 C352,720 372,800 348,884", -1, 30, 0.5),
    stroke("M404,650 C392,730 410,800 392,886", 1, 32, 0.45),
    stroke("M612,600 C650,690 618,790 648,884", -1, 34, 0.42),
    stroke("M575,640 C602,720 580,800 600,888", 1, 30, 0.4),
    stroke("M500,520 C488,640 512,760 496,892", 1, 90, 0.16),
  ];
  const fine = [
    stroke("M318,610 C360,628 396,626 438,606", -1, 13, 0.5),
    stroke("M322,634 C364,650 392,650 430,634", 1, 12, 0.4),
    stroke("M684,590 C646,616 604,620 566,606", -1, 12, 0.42),
    stroke("M678,668 C650,682 622,684 596,676", 1, 11, 0.36),
    both("M320,372 C350,368 372,352 396,330", -1, 12, 0.5),
    both("M322,394 C356,396 384,384 414,362", 1, 11, 0.36),
    both(hung ? "M296,220 C270,300 262,370 258,440" : "M290,206 C250,260 214,320 186,388", -1, 15, 0.4),
    both(hung ? "M270,260 C246,320 238,380 232,450" : "M300,300 C262,330 236,362 214,404", 1, 13, 0.4),
    // Collar ribbing and hem.
    view === "front"
      ? stroke("M393,134 C407,200 452,229 500,229 C548,229 593,200 607,134", -1, 7, 0.9)
      : stroke("M404,142 C434,174 566,174 596,142", -1, 7, 0.9),
    stroke("M294,854 C362,878 638,878 706,854", -1, 5, 0.6),
  ];
  return { broad: broad.join(""), fine: fine.join("") };
}

// ---- Rasterising and shading ----

const svg = (box, width, height, body) =>
  Buffer.from(
    `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="${box.join(" ")}" preserveAspectRatio="none">${body}</svg>`,
  );

async function raster(box, width, height, body, blur = 0) {
  let image = sharp(svg(box, width, height, body)).ensureAlpha();
  if (blur >= 0.3) image = image.blur(blur);
  return image.raw().toBuffer();
}

const alphaOf = (rgba) => {
  const out = new Float32Array(rgba.length / 4);
  for (let i = 0; i < out.length; i++) out[i] = rgba[i * 4 + 3] / 255;
  return out;
};

/** Distance in pixels from each inside pixel to the nearest outside one (two-pass chamfer). */
function distance(mask, w, h) {
  const d = new Float32Array(w * h);
  for (let i = 0; i < d.length; i++) d[i] = mask[i] > 0.5 ? 1e6 : 0;
  const relax = (i, j, cost) => {
    if (d[j] + cost < d[i]) d[i] = d[j] + cost;
  };
  for (let y = 1; y < h - 1; y++) {
    for (let x = 1; x < w - 1; x++) {
      const i = y * w + x;
      if (d[i] === 0) continue;
      relax(i, i - 1, 1);
      relax(i, i - w, 1);
      relax(i, i - w - 1, 1.414);
      relax(i, i - w + 1, 1.414);
    }
  }
  for (let y = h - 2; y > 0; y--) {
    for (let x = w - 2; x > 0; x--) {
      const i = y * w + x;
      if (d[i] === 0) continue;
      relax(i, i + 1, 1);
      relax(i, i + w, 1);
      relax(i, i + w + 1, 1.414);
      relax(i, i + w - 1, 1.414);
    }
  }
  return d;
}

function boxBlur(values, w, h, radius) {
  if (radius < 1) return values;
  const pass = (src, count, length, stride, step) => {
    const out = new Float32Array(src.length);
    for (let line = 0; line < count; line++) {
      const start = line * stride;
      let sum = 0;
      const at = (k) => src[start + Math.min(length - 1, Math.max(0, k)) * step];
      for (let k = -radius; k <= radius; k++) sum += at(k);
      for (let k = 0; k < length; k++) {
        out[start + k * step] = sum / (radius * 2 + 1);
        sum += at(k + radius + 1) - at(k - radius);
      }
    }
    return out;
  };
  return pass(pass(values, h, w, w, 1), w, h, 1, w);
}

// Smooth, repeatable value noise.
const hash = (x, y) => {
  const n = Math.sin(x * 127.1 + y * 311.7) * 43758.5453;
  return n - Math.floor(n);
};
function noise(x, y) {
  const xi = Math.floor(x);
  const yi = Math.floor(y);
  const fx = x - xi;
  const fy = y - yi;
  const u = fx * fx * (3 - 2 * fx);
  const v = fy * fy * (3 - 2 * fy);
  const a = hash(xi, yi) + (hash(xi + 1, yi) - hash(xi, yi)) * u;
  const b = hash(xi, yi + 1) + (hash(xi + 1, yi + 1) - hash(xi, yi + 1)) * u;
  return a + (b - a) * v - 0.5;
}

const normalise = (x, y, z) => {
  const length = Math.hypot(x, y, z);
  return [x / length, y / length, z / length];
};
const LIGHT = normalise(-0.42, -0.52, 0.74);
const FILL = normalise(0.7, -0.1, 0.7);
const HALF = normalise(LIGHT[0], LIGHT[1], LIGHT[2] + 1);

/**
 * The shirt on a transparent background.
 * `box` is the part of the design space to show, as [x, y, width, height].
 */
export async function renderShirt(kit, { view = "front", pose = "flat", box = [0, 0, 1000, 1000], width = 1600, height = 1600 }) {
  const scale = width / box[2]; // pixels per design unit
  const { parts, opening } = shapes(view, pose);
  const white = (body) => `<g fill="#ffffff">${body}</g>`;
  const grey = `<rect x="-200" y="-200" width="1600" height="1800" fill="#808080"/>`;
  const drawing = folds(view, pose);

  const [union, colour, broad, fine, hole, ...partMasks] = await Promise.all([
    raster(box, width, height, white(parts.join(""))).then(alphaOf),
    raster(box, width, height, colourLayer(kit, view, pose)),
    raster(box, width, height, grey + drawing.broad, 15 * scale),
    raster(box, width, height, grey + drawing.fine, 4.5 * scale),
    opening ? raster(box, width, height, `<path d="${opening}" fill="#fff"/>`).then(alphaOf) : null,
    ...parts.map((part) => raster(box, width, height, white(part)).then(alphaOf)),
  ]);

  const size = width * height;
  const edge = 46 * scale;
  const dome = (d) => {
    const t = Math.min(1, d / edge);
    return Math.sqrt(1 - (1 - t) * (1 - t));
  };
  const whole = distance(union, width, height);
  const separate = partMasks.map((mask) => distance(mask, width, height));

  let relief = new Float32Array(size);
  for (let i = 0; i < size; i++) {
    let part = 0;
    for (const d of separate) part = Math.max(part, dome(d[i]));
    // Mostly the outline's roundness, with a shallower groove where panels are sewn together.
    relief[i] = 22 * dome(whole[i]) + 4.5 * part;
  }
  relief = boxBlur(relief, width, height, Math.round(3 * scale));

  const heights = new Float32Array(size);
  for (let y = 0; y < height; y++) {
    const v = box[1] + y / scale;
    for (let x = 0; x < width; x++) {
      const i = y * width + x;
      const u = box[0] + x / scale;
      const wrinkle = noise(u / 62, v / 118) * 7 + noise(u / 24, v / 40) * 2.2 + noise(u / 9, v / 13) * 0.5;
      let value = relief[i] + ((broad[i * 4] - 128) / 127) * 15 + ((fine[i * 4] - 128) / 127) * 5 + wrinkle;
      if (hole && hole[i] > 0) value = value * (1 - hole[i]) + 6 * hole[i];
      heights[i] = value;
    }
  }
  const soft = boxBlur(heights, width, height, Math.round(16 * scale));

  const out = Buffer.alloc(size * 4);
  const reach = Math.max(1, Math.round(scale));
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const i = y * width + x;
      const alpha = union[i];
      if (alpha === 0) continue;

      const gx = (heights[y * width + Math.min(width - 1, x + reach)] - heights[y * width + Math.max(0, x - reach)]) / ((2 * reach) / scale);
      const gy = (heights[Math.min(height - 1, y + reach) * width + x] - heights[Math.max(0, y - reach) * width + x]) / ((2 * reach) / scale);
      const [nx, ny, nz] = normalise(-gx * 0.95, -gy * 0.95, 1);

      const diffuse = Math.max(0, nx * LIGHT[0] + ny * LIGHT[1] + nz * LIGHT[2]) / LIGHT[2];
      const bounce = Math.max(0, nx * FILL[0] + ny * FILL[1] + nz * FILL[2]) - FILL[2];
      const hollow = Math.max(-1, Math.min(1, (heights[i] - soft[i]) / 6));
      let light = 0.44 + 0.56 * diffuse + 0.1 * bounce + 0.07 * hollow;

      // Knitted mesh and a little grain.
      const u = box[0] + x / scale;
      const v = box[1] + y / scale;
      const weave = Math.sin((u * Math.PI) / 2.1) * Math.sin((v * Math.PI) / 2.1);
      light *= 1 + 0.028 * weave + 0.035 * (hash(x, y) - 0.5);

      const sheen = Math.pow(Math.max(0, nx * HALF[0] + ny * HALF[1] + nz * HALF[2]), 18) * 17 - 2.6;

      // Bend stripes and print gently with the folds, using the smoothed surface so edges stay clean.
      const bendX = soft[y * width + Math.min(width - 1, x + reach)] - soft[y * width + Math.max(0, x - reach)];
      const bendY = soft[Math.min(height - 1, y + reach) * width + x] - soft[Math.max(0, y - reach) * width + x];
      const shift = (9 * scale) / ((2 * reach) / scale);
      const sx = Math.min(width - 1, Math.max(0, Math.round(x - bendX * shift)));
      const sy = Math.min(height - 1, Math.max(0, Math.round(y - bendY * shift)));
      const from = (sy * width + sx) * 4;

      for (let c = 0; c < 3; c++) {
        const base = colour[from + c];
        let value = light <= 1 ? base * light : base + (255 - base) * (light - 1) * 0.42 + base * (light - 1) * 0.35;
        // Dark fabrics need an added highlight to keep their folds visible.
        value += sheen + (light - 1) * 22;
        out[i * 4 + c] = Math.max(0, Math.min(255, value));
      }
      out[i * 4 + 3] = Math.round(alpha * 255);
    }
  }
  return { data: out, width, height };
}

const toSharp = ({ data, width, height }) => sharp(data, { raw: { width, height, channels: 4 } });

/** A soft shadow shaped like the picture it sits under. */
async function shadowOf({ data, width, height }, blur, opacity) {
  const shade = Buffer.alloc(width * height * 4);
  for (let i = 0; i < width * height; i++) shade[i * 4 + 3] = data[i * 4 + 3] * opacity;
  return sharp(shade, { raw: { width, height, channels: 4 } }).blur(blur).png().toBuffer();
}

/** The shirt on a light studio backdrop. */
async function studio(shirt, file) {
  const { width, height } = shirt;
  const backdrop = svg(
    [0, 0, 100, 100],
    width,
    height,
    `<defs><radialGradient id="g" cx=".5" cy=".42" r=".75"><stop offset="0" stop-color="#f8f8f8"/><stop offset="1" stop-color="#ededed"/></radialGradient></defs><rect width="100" height="100" fill="url(#g)"/>`,
  );
  const shadow = await shadowOf(shirt, width * 0.018, 0.22);
  const picture = await toSharp(shirt).png().toBuffer();
  const lower = await sharp(shadow).extract({ left: 0, top: 0, width, height: height - Math.round(height * 0.016) }).toBuffer();
  await sharp(backdrop)
    .composite([
      { input: lower, left: 0, top: Math.round(height * 0.016) },
      { input: picture },
    ])
    .removeAlpha()
    .webp({ quality: 90, smartSubsample: true })
    .toFile(OUT + file);
}

// The canvas the clothing rail expects (200 x 310), expressed in design units.
const RAIL_BOX = [155.17, 80.52, 689.66, 1068.97];

async function renderKit(key) {
  const kit = KITS[key];
  for (const view of ["front", "back"]) {
    await studio(await renderShirt(kit, { view }), `${key}-${view}.webp`);
  }
  // Close-ups of the fabric and print.
  await studio(await renderShirt(kit, { view: "front", box: [330, 90, 380, 380], width: 1400, height: 1400 }), `${key}-detail.webp`);
  await studio(await renderShirt(kit, { view: "back", box: [300, 220, 400, 400], width: 1400, height: 1400 }), `${key}-print.webp`);

  for (const view of ["front", "back"]) {
    const shirt = await renderShirt(kit, { view, pose: "hung", box: RAIL_BOX, width: 800, height: 1240 });
    await toSharp(shirt).webp({ quality: 90, alphaQuality: 90 }).toFile(`${OUT}${key}-rail-${view}.webp`);
  }
}

// ---- Homepage artwork built from the same shirts ----

async function placed(key, { size, angle, view = "front" }) {
  const shirt = await renderShirt(KITS[key], { view, width: size, height: size });
  const picture = await toSharp(shirt).png().toBuffer();
  const rotate = (input) => sharp(input).rotate(angle, { background: { r: 0, g: 0, b: 0, alpha: 0 } }).png().toBuffer();
  return { picture: await rotate(picture), shadow: await rotate(await shadowOf(shirt, size * 0.025, 0.45)) };
}

/** Composites shirts, cropping any that hang over the edge. */
async function scene(file, width, height, background, items) {
  const margin = 700;
  const layers = [];
  for (const item of items) {
    const { picture, shadow } = await placed(item.key, item);
    layers.push({ input: shadow, left: item.x + margin, top: item.y + margin + Math.round(item.size * 0.02) });
    layers.push({ input: picture, left: item.x + margin, top: item.y + margin });
  }
  const canvas = await sharp(svg([0, 0, width, height], width, height, background))
    .extend({ top: margin, bottom: margin, left: margin, right: margin, background: "#000000" })
    .png()
    .toBuffer();
  const flat = await sharp(canvas).composite(layers).png().toBuffer();
  await sharp(flat).extract({ left: margin, top: margin, width, height }).removeAlpha().webp({ quality: 88 }).toFile(OUT + file);
}

async function renderScenes() {
  const red = `<defs><radialGradient id="g" cx=".5" cy=".3" r=".9"><stop offset="0" stop-color="#a61c2c"/><stop offset="1" stop-color="#2b0309"/></radialGradient></defs><rect width="890" height="1032" fill="url(#g)"/>`;
  const tiles = {
    clubs: ["barcelona-2017", "chelsea-home"],
    national: ["argentina-home", "portugal-home"],
    retro: ["milan-retro", "japan-2006"],
    international: ["germany-away", "miami-home"],
    training: ["training-teal", "training-black"],
    custom: ["custom-team", "custom-team"],
  };
  for (const [name, [behind, ahead]] of Object.entries(tiles)) {
    await scene(`category-${name}.webp`, 890, 1032, red, [
      { key: behind, view: "back", size: 700, angle: 9, x: 230, y: 20 },
      { key: ahead, size: 780, angle: -7, x: -80, y: 200 },
    ]);
  }

  const concrete = `<defs><filter id="n" x="0" y="0" width="100%" height="100%"><feTurbulence type="fractalNoise" baseFrequency=".008 .012" numOctaves="5" seed="4"/><feColorMatrix type="saturate" values="0"/></filter></defs>
    <rect width="2400" height="1323" fill="#979793"/><rect width="2400" height="1323" filter="url(#n)" opacity=".45"/>`;
  await scene("retro.webp", 2400, 1323, concrete, [
    { key: "united-retro", size: 960, angle: -10, x: -150, y: 150 },
    { key: "japan-2006", size: 680, angle: 11, x: 470, y: -110 },
    { key: "milan-retro", size: 760, angle: 12, x: 1750, y: -60 },
    { key: "argentina-home", size: 760, angle: -9, x: 1240, y: 520 },
    { key: "barcelona-2017", size: 900, angle: 8, x: 1650, y: 520 },
  ]);
}

// Kit names render only those kits; no names renders everything.
const only = process.argv.slice(2);
for (const key of only.length ? only : Object.keys(KITS)) {
  await renderKit(key);
  console.log(`rendered ${key}`);
}
if (only.length === 0) {
  await renderScenes();
  console.log("rendered homepage artwork");
}
