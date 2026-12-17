// Cuts the front and back of each jersey, wooden hanger included, out of public/Hanged-Jersey
// for the homepage hero. The checkerboard in those pictures is real pixels, not transparency.
// Run: node scripts/hanger-cutouts.mjs
import { fileURLToPath } from "node:url";
import sharp from "sharp";

const IN = fileURLToPath(new URL("../public/Hanged-Jersey/", import.meta.url));
const OUT = fileURLToPath(new URL("../public/Jersey/cutouts/", import.meta.url));
const CANVAS = { width: 800, height: 1240 };
const SCALE = 0.70; // source pixels -> canvas, the same for every jersey

const FILES = { france: "JE-1", japan: "JE-2", croatia: "JE-3", spain: "JE-4", argentina: "JE-5", colombia: "JE-6", portugal: "JE-7" };
// White cloth cannot be told apart from the checkerboard, so these two shirts are outlined by hand
// (points are x,y within that half of the picture, y counted from OUTLINE_TOP).
const OUTLINE_TOP = 300;
const OUTLINES = {
  "japan": {
    "front": "455,92 497,72 515,100 560,109 640,113 715,109 757,100 776,72 800,90 900,135 955,165 975,185 1010,230 1060,303 1090,400 1122,470 1160,583 1115,600 1050,628 970,655 955,628 948,700 945,800 935,900 933,1000 938,1150 945,1250 948,1312 925,1320 850,1330 720,1337 640,1338 520,1335 420,1325 328,1308 330,1200 330,1050 325,900 315,750 305,640 295,657 240,640 170,610 105,580 112,540 135,480 165,400 210,298 260,185 280,165 340,135",
    "back": "405,92 432,72 470,84 530,91 600,92 660,86 708,73 745,95 840,135 895,162 915,180 940,230 995,305 1030,400 1060,460 1097,580 1080,595 1000,633 905,657 894,632 888,690 884,750 886,850 884,950 872,1060 866,1150 872,1250 887,1313 860,1325 760,1340 640,1345 500,1342 380,1335 275,1308 278,1200 290,1100 288,950 275,850 262,700 255,632 232,658 180,642 100,606 42,578 55,530 95,440 150,305 200,200 215,182 245,162 330,125 390,95"
  },
  "argentina": {
    "front": "470,90 500,73 515,98 560,103 640,106 720,102 758,96 773,76 800,92 905,140 945,170 975,215 1030,260 1082,322 1095,400 1115,470 1136,590 1085,603 1000,620 945,628 935,700 915,800 915,900 925,1000 935,1150 942,1318 900,1335 800,1355 700,1363 560,1362 450,1350 327,1332 335,1200 352,1000 355,800 345,700 335,637 300,636 230,622 122,602 128,560 150,460 190,330 212,260 245,215 330,160 400,125",
    "back": "408,97 438,80 480,90 540,95 620,93 690,80 712,78 745,96 850,157 900,182 955,216 980,246 1000,292 1012,330 1030,400 1050,470 1075,606 1020,620 950,638 878,642 872,700 862,850 862,1000 868,1150 878,1316 830,1340 720,1360 600,1368 480,1360 380,1345 318,1325 322,1200 318,1000 300,850 285,700 280,625 200,617 112,603 118,540 135,420 152,320 175,250 200,210 280,155 340,125"
  }
};
// The metal hook on those two fronts, which is as grey as the checkerboard (source pixels).
const HOOK = '<polyline points="570,187 580,172 595,153 610,144 626,142 642,145 660,155 671,171 674,190 670,207 660,224 646,240 637,255 635,278" fill="none" stroke="white" stroke-width="14" stroke-linecap="round" stroke-linejoin="round"/>';
// The checkerboard seen between each hanger and its collar, traced by hand (x,y within that half of the
// picture). France has none: its white collar fills that space.
const GAPS = {
  japan: {
    front: "636,348 600,365 557,386 573,389 600,392 636,393 673,392 700,389 725,386 683,367",
    back: "566,347 527,368 495,384 520,388 543,391 577,391 610,390 637,387 655,384 610,369",
  },
  croatia: {
    front: "635,348 600,366 533,397 550,401 573,406 600,409 636,410 673,409 700,406 725,398 683,372",
    back: "566,347 527,368 478,391 500,395 527,400 560,402 593,401 627,398 657,393 610,370",
  },
  spain: {
    front: "636,348 600,366 534,396 553,401 580,404 607,406 637,407 673,405 700,401 727,395 683,372",
    back: "569,348 527,370 477,394 497,399 527,400 560,401 610,400 643,398 673,395 610,370",
  },
  argentina: {
    front: "636,348 600,366 548,391 567,396 593,401 633,403 667,401 700,397 723,393 683,371",
    back: "565,347 527,367 483,387 503,391 527,389 577,388 627,388 655,389 610,368",
  },
  colombia: {
    front: "639,349 600,369 547,395 567,399 600,405 633,406 667,404 700,399 725,392 683,373",
    back: "568,347 527,368 495,383 520,386 543,388 577,388 610,386 650,382 610,369",
  },
  portugal: {
    front: "636,348 600,366 548,391 567,395 600,399 633,399 667,398 700,395 725,391 683,371",
    back: "567,347 527,368 482,392 500,396 527,400 560,401 593,400 627,397 657,393 610,369",
  },
};
// Where the lower arms of the hanger are, on outlined shirts. Outside it the hand outline alone applies.
const HANGER_X = { front: [490, 785], back: [430, 725] };
const TOLERANCE = 9; // how far a pixel may be from a checkerboard tone
const RADIUS = 48; // about one checkerboard square, in source pixels
const SHARE = 0.12; // how much of each tone must be that close
const HANGER_ONLY = 420; // above this source row an outlined shirt still uses the automatic cut
const GAP_BAND = [260, 480]; // source rows holding the gap between hanger and collar

for (const [id, file] of Object.entries(FILES)) {
  const { data, info } = await sharp(`${IN}${file}.jpg`).toColourspace("srgb").ensureAlpha().raw().toBuffer({ resolveWithObject: true });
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
  const dark = peak(100, 185), light = peak(185, 256);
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
  const isBackdrop = (i) => {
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
