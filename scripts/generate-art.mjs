// Generates the fallback banner and the grass strip in public/demo (jerseys: render-kits.mjs). These are original illustrations:
// no club crests, sponsor logos or player likenesses. Replace them with your own photos.
import { mkdirSync, writeFileSync } from "node:fs";

const OUT = new URL("../public/demo/", import.meta.url);
mkdirSync(OUT, { recursive: true });

const SHAPE =
  "M158 38 L100 58 L34 150 L86 190 L118 150 L108 408 Q200 424 292 408 L282 150 L314 190 L366 150 L300 58 L242 38 Q200 82 158 38 Z";

let uid = 0;

function pattern(kit) {
  const { style = "solid", second = "#ffffff" } = kit;
  const bars = (make, count) => Array.from({ length: count }, (_, i) => make(i)).join("");
  switch (style) {
    case "stripes":
      return bars((i) => `<rect x="${58 + i * 58}" y="0" width="29" height="440" fill="${second}"/>`, 5);
    case "hoops":
      return bars((i) => `<rect x="0" y="${100 + i * 70}" width="400" height="34" fill="${second}"/>`, 5);
    case "sash":
      return `<path d="M95 50 L150 40 L320 400 L250 420 Z" fill="${second}"/>`;
    case "halves":
      return `<rect x="200" y="0" width="200" height="440" fill="${second}"/>`;
    case "chevron":
      return `<path d="M30 110 L200 215 L370 110 L370 160 L200 265 L30 160 Z" fill="${second}"/>`;
    case "flames":
      return bars(
        (i) =>
          `<path d="M${60 + i * 62} 420 C${30 + i * 62} 300 ${110 + i * 62} 260 ${70 + i * 62} 150 C${140 + i * 62} 250 ${70 + i * 62} 320 ${100 + i * 62} 420 Z" fill="${second}" opacity=".85"/>`,
        5,
      );
    case "pinstripes":
      return bars((i) => `<rect x="${40 + i * 24}" y="0" width="4" height="440" fill="${second}"/>`, 14);
    default:
      return "";
  }
}

/** A shirt in a 400 x 440 box. */
function jersey(kit, { number = "", back = false, name = "" } = {}) {
  const id = ++uid;
  const { base, trim = "#ffffff", ink = "#ffffff" } = kit;
  const chest = back
    ? `<text x="200" y="130" font-size="34" font-weight="700" letter-spacing="4" text-anchor="middle" fill="${ink}">${name}</text>
       <text x="200" y="285" font-size="150" font-weight="800" text-anchor="middle" fill="${ink}">${number}</text>`
    : `<path d="M240 118 l20 0 l0 18 q-10 14 -20 0 z" fill="${trim}" stroke="${ink}" stroke-width="2"/>
       <path d="M138 118 l24 0 l-12 14 z" fill="${ink}"/>
       ${number ? `<text x="200" y="235" font-size="78" font-weight="800" text-anchor="middle" fill="${ink}">${number}</text>` : ""}`;
  const collar = back
    ? `<path d="M158 38 Q200 58 242 38" fill="none" stroke="${trim}" stroke-width="12"/>`
    : `<path d="M158 38 Q200 82 242 38" fill="none" stroke="${trim}" stroke-width="13"/>`;
  return `<g font-family="Arial Narrow, Arial, sans-serif">
    <defs>
      <clipPath id="c${id}"><path d="${SHAPE}"/></clipPath>
      <linearGradient id="s${id}" x1="0" x2="1">
        <stop offset="0" stop-color="#000" stop-opacity=".28"/><stop offset=".25" stop-color="#000" stop-opacity="0"/>
        <stop offset=".48" stop-color="#fff" stop-opacity=".12"/><stop offset=".72" stop-color="#000" stop-opacity="0"/>
        <stop offset="1" stop-color="#000" stop-opacity=".3"/>
      </linearGradient>
    </defs>
    <g clip-path="url(#c${id})">
      <rect width="400" height="440" fill="${base}"/>
      ${pattern(kit)}
      <path d="M34 150 L86 190 L92 178 L42 140 Z" fill="${trim}"/>
      <path d="M366 150 L314 190 L308 178 L358 140 Z" fill="${trim}"/>
      <rect width="400" height="440" fill="url(#s${id})"/>
      <path d="M118 150 L108 80 M282 150 L292 80" stroke="#000" stroke-opacity=".18" stroke-width="2" fill="none"/>
    </g>
    <path d="${SHAPE}" fill="none" stroke="#000" stroke-opacity=".18" stroke-width="1.5"/>
    ${collar}
    ${chest}
  </g>`;
}

const hanger = `<g fill="none" stroke="#6b4a2f" stroke-linecap="round">
  <path d="M200 34 C200 22 214 22 214 10 C214 -4 190 -4 190 8" stroke="#555" stroke-width="3"/>
  <path d="M132 52 Q200 24 268 52" stroke-width="9"/></g>`;

const svg = (w, h, body) =>
  `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}">${body}</svg>\n`;

const save = (name, w, h, body) => writeFileSync(new URL(name, OUT), svg(w, h, body));

const KITS = {
  "japan-2006": { base: "#17338f", second: "#6fa0e6", style: "flames", number: "10", name: "NAKA" },
  "barcelona-2017": { base: "#1d2a6d", second: "#9b1b45", style: "stripes", ink: "#f2c14e", trim: "#9b1b45", number: "10", name: "CAPTAIN" },
  "juventus-home": { base: "#f4f4f4", second: "#141414", style: "stripes", trim: "#141414", ink: "#c9a227", number: "9", name: "FORZA" },
  "chelsea-home": { base: "#1245c9", style: "solid", trim: "#ffffff", number: "7", name: "BLUES" },
  "argentina-home": { base: "#f5f8fb", second: "#7cc1ee", style: "stripes", trim: "#111111", ink: "#111111", number: "10", name: "ALBICELESTE" },
  "brazil-home": { base: "#f6d70b", style: "solid", trim: "#0b8a45", ink: "#0b6b3a", number: "11", name: "SELECAO" },
  "portugal-home": { base: "#b3101f", second: "#0d6b3d", style: "chevron", trim: "#e0b84c", number: "7", name: "NAVEGADOR" },
  "germany-away": { base: "#17181c", second: "#c8102e", style: "chevron", trim: "#f2c14e", number: "17", name: "ADLER" },
  "milan-retro": { base: "#c8102e", second: "#111111", style: "stripes", trim: "#ffffff", number: "3", name: "ROSSO" },
  "united-retro": { base: "#b50f1f", style: "solid", trim: "#111111", number: "7", name: "LEGEND" },
  "miami-home": { base: "#f4b6c8", style: "solid", trim: "#111111", ink: "#111111", number: "10", name: "MIAMI" },
  "training-black": { base: "#15161a", second: "#d92b3a", style: "sash", trim: "#d92b3a", number: "", name: "TRAINING" },
  "training-teal": { base: "#0f6e6a", second: "#0b5350", style: "pinstripes", trim: "#e8f4f3", number: "", name: "TRAINING" },
  "custom-team": { base: "#5b1f8a", second: "#f2c14e", style: "hoops", trim: "#f2c14e", number: "00", name: "YOUR NAME" },
};

// Deterministic pseudo-random numbers so regenerating gives identical files.
let seed = 7;
const random = () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646;

// ---- Hero: shirts on a rail in front of shop shelves ----
{
  const folded = ["#8c6b4a", "#a58a68", "#c9b79c", "#6d4c33", "#4a5568", "#7d2e2e", "#d6cbb8", "#31465c"];
  let shelves = `<rect width="1440" height="714" fill="#2a1a10"/>`;
  for (const y of [0, 92, 184]) {
    for (let x = 10; x < 1440; x += 168) {
      let top = y + 78;
      for (let i = 0; i < 5; i++) {
        const h = 9 + random() * 7;
        top -= h;
        if (top < y) break;
        shelves += `<rect x="${x + random() * 12}" y="${top}" width="${130 + random() * 20}" height="${h - 1.5}" rx="4" fill="${folded[Math.floor(random() * folded.length)]}"/>`;
      }
    }
    shelves += `<rect y="${y + 78}" width="1440" height="14" fill="#9a6a3f"/><rect y="${y + 89}" width="1440" height="3" fill="#000" opacity=".4"/>`;
  }
  for (let x = 0; x < 1440; x += 336) shelves += `<rect x="${x}" width="12" height="300" fill="#7a5230"/>`;

  const rail = ["germany-away", "japan-2006", "portugal-home", "argentina-home", "brazil-home", "chelsea-home", "barcelona-2017", "milan-retro"];
  const shirts = rail
    .map((key, i) => {
      const kit = KITS[key];
      return `<g transform="translate(${-70 + i * 192} ${150 + (i % 2) * 8}) scale(1.02)">${hanger}${jersey(kit, { number: kit.number })}</g>`;
    })
    .join("");

  save(
    "hero.svg",
    1440,
    714,
    `${shelves}<rect width="1440" height="714" fill="#000" opacity=".22"/>
     <rect y="152" width="1440" height="9" fill="#c9c9c9"/>${shirts}
     <defs><linearGradient id="fade" x1="0" y1="0" x2="0" y2="1"><stop offset=".45" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".78"/></linearGradient></defs>
     <rect width="1440" height="714" fill="url(#fade)"/>`,
  );
}

function ball(cx, cy, r) {
  const patch = (x, y, s, turn) => {
    const points = Array.from({ length: 5 }, (_, i) => {
      const a = turn + (i * Math.PI * 2) / 5;
      return `${(x + Math.cos(a) * s).toFixed(1)},${(y + Math.sin(a) * s).toFixed(1)}`;
    }).join(" ");
    return `<polygon points="${points}" fill="#161616"/>`;
  };
  const ring = Array.from({ length: 5 }, (_, i) => {
    const a = -Math.PI / 2 + (i * Math.PI * 2) / 5;
    const x = cx + Math.cos(a) * r * 0.74;
    const y = cy + Math.sin(a) * r * 0.74;
    return `<line x1="${cx + Math.cos(a) * r * 0.3}" y1="${cy + Math.sin(a) * r * 0.3}" x2="${x}" y2="${y}" stroke="#555" stroke-width="${r * 0.025}"/>${patch(x, y, r * 0.2, a)}`;
  }).join("");
  const id = ++uid;
  return `<defs><radialGradient id="b${id}" cx=".38" cy=".32" r=".75"><stop offset="0" stop-color="#fff"/><stop offset="1" stop-color="#a9b0b6"/></radialGradient><clipPath id="bc${id}"><circle cx="${cx}" cy="${cy}" r="${r}"/></clipPath></defs>
    <ellipse cx="${cx}" cy="${cy + r}" rx="${r * 1.05}" ry="${r * 0.14}" fill="#000" opacity=".3"/>
    <circle cx="${cx}" cy="${cy}" r="${r}" fill="url(#b${id})"/>
    <g clip-path="url(#bc${id})">${ring}${patch(cx, cy, r * 0.3, -Math.PI / 2)}</g>`;
}

// ---- Grass banner above the footer ----
{
  let blades = "";
  for (let i = 0; i < 2600; i++) {
    const x = random() * 1440;
    const y = 90 + Math.pow(random(), 0.8) * 390;
    const length = 6 + ((y - 90) / 390) * 30;
    const light = 28 + random() * 30;
    blades += `<path d="M${x.toFixed(0)} ${y.toFixed(0)}q${(random() * 8 - 4).toFixed(1)} ${(-length / 2).toFixed(1)} ${(random() * 12 - 6).toFixed(1)} ${(-length).toFixed(1)}" stroke="hsl(${(78 + random() * 22).toFixed(0)} 72% ${light.toFixed(0)}%)" stroke-width="2" fill="none"/>`;
  }
  save(
    "pitch.svg",
    1440,
    477,
    `<defs><linearGradient id="g" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#1f3d10"/><stop offset=".35" stop-color="#6ea81d"/><stop offset="1" stop-color="#8cc220"/></linearGradient></defs>
     <rect width="1440" height="477" fill="url(#g)"/>
     <path d="M0 330 L1440 250" stroke="#fff" stroke-width="12" opacity=".55"/>
     ${blades}${ball(1010, 290, 102)}`,
  );
}

console.log(`Artwork written to ${OUT.pathname}`);
