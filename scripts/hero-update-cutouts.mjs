// Cuts the hanging jerseys in public/Update-Hero-Images (front + back on a checkerboard) into the hero cut-outs.
// Run: TOL=4 CLOSE=argentina,colombia ONLY=argentina,colombia node scripts/hero-update-cutouts.mjs (white shirts)
//      SAT=spain ONLY=spain node scripts/hero-update-cutouts.mjs (blue shirt); the rest need no flags.
// Cuts the front and back of each jersey, wooden hanger included, out of public/Hanged-Jersey
// for the homepage hero. The checkerboard in those pictures is real pixels, not transparency.
// Run: node scripts/hanger-cutouts.mjs
import { fileURLToPath } from "node:url";
import sharp from "sharp";

const IN = fileURLToPath(new URL("../public/Update-Hero-Images/", import.meta.url));
const OUT = fileURLToPath(new URL("../public/Jersey/cutouts/", import.meta.url));
const CANVAS = { width: 800, height: 1240 };
const SCALE = 1.46; // source pixels -> canvas, the same for every jersey

const FILES = { argentina: "J-01", colombia: "J-02", croatia: "J-03", japan: "J-04", portugal: "J-05", france: "J-06", spain: "J-07" };
// White cloth cannot be told apart from the checkerboard, so these two shirts are outlined by hand
// (points are x,y within that half of the picture, y counted from OUTLINE_TOP).
const OUTLINE_TOP = 300;
const OUTLINES = {};
// The metal hook on those two fronts, which is as grey as the checkerboard (source pixels).
const HOOK = '<polyline points="570,187 580,172 595,153 610,144 626,142 642,145 660,155 671,171 674,190 670,207 660,224 646,240 637,255 635,278" fill="none" stroke="white" stroke-width="14" stroke-linecap="round" stroke-linejoin="round"/>';
// The checkerboard seen between each hanger and its collar, traced by hand (x,y within that half of the
// picture). France has none: its white collar fills that space.
const GAPS = {};
// Where the lower arms of the hanger are, on outlined shirts. Outside it the hand outline alone applies.
const HANGER_X = { front: [490, 785], back: [430, 725] };
const TOLERANCE = Number(process.env.TOL ?? 9); // how far a pixel may be from a checkerboard tone
const RADIUS = 48; // about one checkerboard square, in source pixels
const SHARE = 0.12; // how much of each tone must be that close
const HANGER_ONLY = 420; // above this source row an outlined shirt still uses the automatic cut
const GAP_BAND = [260, 480]; // source rows holding the gap between hanger and collar

for (const [id, file] of Object.entries(FILES)) {
  if (process.env.ONLY && !process.env.ONLY.split(",").includes(id)) continue;
  const { data, info } = await sharp(`${IN}${file}.jpeg`).toColourspace("srgb").ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  const { width, height } = info;

  // Backdrop: the checkerboard, found by its two grey tones. A pixel counts only if it is one of the tones
  // and the other tone is close by, so that smooth white or grey cloth is left alone.
  const n = width * height;
  const grey = new Int16Array(n).fill(-1);
  for (let i = 0; i < n; i++) {
    const r = data[i * 4], g = data[i * 4 + 1], b = data[i * 4 + 2];
    if (Math.max(r, g, b) - Math.min(r, g, b) <= 14) grey[i] = (r + g + b) / 3;
  }
  // The two tones, read from the top rows, which are all checkerboard.
  const histogram = new Array(256).fill(0);
  for (let i = 0; i < width * 20; i++) if (grey[i] >= 0) histogram[grey[i]]++;
  const peak = (from, to) => histogram.reduce((best, count, v) => (v >= from && v < to && count > histogram[best] ? v : best), from);
  // The lighter tone is the brightest strong peak; the darker one is the strongest peak well below it.
  const strong = histogram.reduce((m, c) => Math.max(m, c), 0) * 0.35;
  let light = 0;
  for (let v = 255; v >= 100; v--) if (histogram[v] >= strong) { light = peak(v - 3, v + 4); break; }
  const dark = peak(100, light - 14);
  const near = (tone) => Uint8Array.from(grey, (v) => (v >= 0 && Math.abs(v - tone) <= TOLERANCE ? 1 : 0));
  const isDark = near(dark), isLight = near(light);
  // How many pixels of a tone lie within RADIUS, from a summed-area table.
  const counter = (mask) => {
    const sum = new Int32Array((width + 1) * (height + 1));
    for (let y = 0; y < height; y++) {
      let row = 0;
      for (let x = 0; x < width; x++) {
        row += mask[y * width + x];
        sum[(y + 1) * (width + 1) + x + 1] = sum[y * (width + 1) + x + 1] + row;
      }
    }
    return (x, y) => {
      const x0 = Math.max(0, x - RADIUS), x1 = Math.min(width, x + RADIUS + 1);
      const y0 = Math.max(0, y - RADIUS), y1 = Math.min(height, y + RADIUS + 1);
      const at = (px, py) => sum[py * (width + 1) + px];
      return (at(x1, y1) - at(x0, y1) - at(x1, y0) + at(x0, y0)) / ((x1 - x0) * (y1 - y0));
    };
  };
  const darkNear = counter(isDark), lightNear = counter(isLight);
  const bySaturation = (process.env.SAT ?? "").split(",").includes(id);
  const isBackdrop = (i) => {
    // Below the hanger, a coloured shirt is told from the backdrop by its colour alone.
    if (bySaturation && i >= width * 205) {
      const r = data[i * 4], g = data[i * 4 + 1], b = data[i * 4 + 2];
      if (Math.max(r, g, b) - Math.min(r, g, b) <= 24 && r + g + b > 450) return true;
    }
    const v = grey[i];
    if (v < dark - TOLERANCE || v > light + TOLERANCE) return false;
    const x = i % width, y = (i / width) | 0;
    return darkNear(x, y) >= SHARE && lightNear(x, y) >= SHARE;
  };

  const back = new Uint8Array(n);
  const flood = (seeds) => {
    const found = [];
    const visit = (i) => {
      if (!back[i] && isBackdrop(i)) { back[i] = 1; found.push(i); }
    };
    seeds.forEach(visit);
    for (let k = 0; k < found.length; k++) {
      const i = found[k], x = i % width;
      if (x > 0) visit(i - 1);
      if (x < width - 1) visit(i + 1);
      if (i >= width) visit(i - width);
      if (i < width * (height - 1)) visit(i + width);
    }
    return found;
  };
  const edges = [];
  for (let x = 0; x < width; x++) edges.push(x, (height - 1) * width + x);
  for (let y = 0; y < height; y++) edges.push(y * width, y * width + width - 1);
  flood(edges);
  // The checkerboard also shows through between each hanger and its collar, cut off from the edge.
  // Any sizeable patch of it in that band is removed too.
  for (let y = GAP_BAND[0]; y < GAP_BAND[1]; y++) {
    for (let x = 0; x < width; x++) {
      const i = y * width + x;
      if (back[i]) continue;
      const patch = flood([i]);
      if (patch.length < 400) for (const p of patch) back[p] = 2; // too small: keep it
    }
  }
  for (let i = 0; i < n; i++) if (back[i] === 2) back[i] = 0;

  for (const [side, from, to] of [["front", 0, width / 2], ["back", width / 2, width]]) {
    // Only the largest shape on this side is the jersey; anything else is leftover checkerboard.
    const label = new Uint8Array(n);
    let jersey = [];
    for (let y = 1; y < height - 1; y++) {
      for (let x = Math.max(1, from); x < Math.min(width - 1, to); x++) {
        if (back[y * width + x] || label[y * width + x]) continue;
        const shape = [y * width + x];
        label[shape[0]] = 1;
        for (let k = 0; k < shape.length; k++) {
          for (const j of [shape[k] - 1, shape[k] + 1, shape[k] - width, shape[k] + width]) {
            const jx = j % width;
            if (j >= 0 && j < n && jx >= from && jx < to && !back[j] && !label[j]) { label[j] = 1; shape.push(j); }
          }
        }
        if (shape.length > jersey.length) jersey = shape;
      }
    }
    const keep = new Uint8Array(n);
    const outline = OUTLINES[id]?.[side];
    // Outlined shirts take only the hook and hanger from the automatic cut.
    const hanger = (i) => {
      const x = (i % width) - from, y = (i / width) | 0;
      return y < 360 || (y < HANGER_ONLY && x >= HANGER_X[side][0] && x <= HANGER_X[side][1]);
    };
    for (const i of jersey) if (!outline || hanger(i)) keep[i] = 1;
    if (outline) {
      const points = outline.split(" ").map((p) => p.split(",").map(Number)).map(([x, y]) => `${x + from},${y + OUTLINE_TOP}`).join(" ");
      const inside = await sharp(Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}"><rect width="100%" height="100%" fill="black"/><polygon points="${points}" fill="white"/>${side === "front" ? HOOK : ""}</svg>`)).extractChannel(0).raw().toBuffer();
      for (let i = 0; i < n; i++) if (inside[i] > 127) keep[i] = 1;
      // Pulled in a few pixels, so that no checkerboard is left along a hand-drawn edge.
      const core = await sharp(inside, { raw: { width, height, channels: 1 } }).blur(7).toColourspace("b-w").raw().toBuffer();
      for (let i = width * 360; i < n; i++) if (core[i] < 245 && !hanger(i)) keep[i] = 0;
    }
    // Right under the opening is all collar; without this the seam between the two cuts leaves a slit.
    if (outline) for (let y = 400; y < 460; y++) for (let x = 510; x < 760; x++) keep[y * width + from + x - (side === "back" ? 60 : 0)] = 1;
    const gap = GAPS[id]?.[side];
    if (gap) {
      const points = gap.split(" ").map((p) => p.split(",").map(Number)).map(([x, y]) => `${x + from},${y}`).join(" ");
      const hole = await sharp(Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}"><rect width="100%" height="100%" fill="black"/><polygon points="${points}" fill="white"/></svg>`)).extractChannel(0).raw().toBuffer();
      for (let i = 0; i < n; i++) if (hole[i] > 127) keep[i] = 0;
    }
    if ((process.env.CLOSE ?? "").split(",").includes(id)) {
      // White cloth looks like the checkerboard, so its edge gets bitten into. A closing puts it back.
      const sigma = Number(process.env.SIGMA ?? 14);
      const mask = Buffer.alloc(n);
      for (let i = 0; i < n; i++) mask[i] = keep[i] ? 255 : 0;
      const grown = await sharp(mask, { raw: { width, height, channels: 1 } }).blur(sigma).threshold(20).raw().toBuffer();
      const closed = await sharp(grown, { raw: { width, height, channels: 1 } }).blur(sigma).threshold(235).raw().toBuffer();
      for (let i = 0; i < n; i++) if (closed[i] > 127 && (i % width) >= from && (i % width) < to && i >= width * 360) keep[i] = 1;
    }
    const alpha = new Uint8Array(width * height);
    let left = width, right = 0, top = height, bottom = 0;
    for (let y = 1; y < height - 1; y++) {
      for (let x = Math.max(1, from); x < Math.min(width - 1, to); x++) {
        const i = y * width + x;
        // One pixel in from the edge, to lose the grey fringe.
        if (!keep[i] || !keep[i - 1] || !keep[i + 1] || !keep[i - width] || !keep[i + width]) continue;
        alpha[i] = 255;
        left = Math.min(left, x); right = Math.max(right, x);
        top = Math.min(top, y); bottom = Math.max(bottom, y);
      }
    }
    const soft = await sharp(alpha, { raw: { width, height, channels: 1 } }).blur(0.8).toColourspace("b-w").raw().toBuffer();
    const rgba = Buffer.from(data);
    for (let i = 0; i < soft.length; i++) rgba[i * 4 + 3] = soft[i];

    const w = right - left + 1, h = bottom - top + 1;
    const piece = await sharp(rgba, { raw: { width, height, channels: 4 } })
      .extract({ left, top, width: w, height: h })
      .resize({ width: Math.round(w * SCALE) })
      .png()
      .toBuffer({ resolveWithObject: true });
    // The hook starts at the very top of the canvas, so that it sits on the rod.
    const canvas = await sharp({ create: { ...CANVAS, channels: 4, background: { r: 0, g: 0, b: 0, alpha: 0 } } })
      .composite([{ input: piece.data, left: Math.round((CANVAS.width - piece.info.width) / 2), top: 0 }])
      .png()
      .toBuffer();
    await sharp(canvas)
      .webp({ quality: 92, alphaQuality: 100 })
      .toFile(`${OUT}${id}-hung2-${side}.webp`);
    console.log(id, side, piece.info.width, piece.info.height);
  }
}
