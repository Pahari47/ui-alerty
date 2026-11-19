/**
 * One-off tracer for the Night Shift footer wordmark.
 *
 * Downloads Bowlby One (or Chango) into the OS temp dir, converts the six
 * glyphs to SVG path data, and writes src/features/marketing/night-shift/letter-paths.ts.
 * The font file is never written into this repo and the app never imports opentype.js.
 *
 * Usage (from alertify-frontend/):
 *   node scripts/trace-night-shift-letters.mjs
 *   node scripts/trace-night-shift-letters.mjs --font chango
 *   node scripts/trace-night-shift-letters.mjs --preview /tmp/night-shift-preview
 */

import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import opentype from "opentype.js";

const FONTS = {
  bowlby: {
    name: "Bowlby One",
    file: "BowlbyOne-Regular.ttf",
    url: "https://github.com/google/fonts/raw/main/ofl/bowlbyone/BowlbyOne-Regular.ttf",
  },
  chango: {
    name: "Chango",
    file: "Chango-Regular.ttf",
    url: "https://github.com/google/fonts/raw/main/ofl/chango/Chango-Regular.ttf",
  },
};

const CHARS = ["A", "L", "E", "R", "T", "Y"];
const VIEW_W = 1440;
const GROUND_Y = 400;
const SPAN = Math.round(VIEW_W * 0.85);
const MAX_HEIGHT = 272;
const GAP_RATIO = 0.16;
const DECIMALS = 1;

function arg(flag, fallback) {
  const index = process.argv.indexOf(flag);
  if (index === -1) return fallback;
  return process.argv[index + 1] ?? fallback;
}

function round(value) {
  const factor = 10 ** DECIMALS;
  return Math.round(value * factor) / factor;
}

async function fontFile(spec) {
  const dir = path.join(os.tmpdir(), "night-shift-fonts");
  fs.mkdirSync(dir, { recursive: true });
  const file = path.join(dir, spec.file);
  if (!fs.existsSync(file) || fs.statSync(file).size < 1000) {
    const response = await fetch(spec.url);
    if (!response.ok) {
      throw new Error(`Failed to download ${spec.name}: ${response.status}`);
    }
    fs.writeFileSync(file, Buffer.from(await response.arrayBuffer()));
  }
  return file;
}

function loadFont(file) {
  const buffer = fs.readFileSync(file);
  return opentype.parse(buffer.buffer.slice(buffer.byteOffset, buffer.byteOffset + buffer.byteLength));
}

function layout(font) {
  const glyphs = CHARS.map((char) => {
    const glyph = font.charToGlyph(char);
    if (!glyph || glyph.name === ".notdef") {
      throw new Error(`Missing glyph ${char}`);
    }
    return glyph;
  });
  const boxes = glyphs.map((glyph) => {
    const box = glyph.getBoundingBox();
    return {
      x1: box.x1,
      y1: box.y1,
      x2: box.x2,
      y2: box.y2,
      w: box.x2 - box.x1,
      h: box.y2 - box.y1,
    };
  });
  const maxH = Math.max(...boxes.map((box) => box.h));
  const sumW = boxes.reduce((sum, box) => sum + box.w, 0);
  const gapUnits = (sumW / CHARS.length) * GAP_RATIO;
  const totalUnits = sumW + gapUnits * (CHARS.length - 1);
  const scale = Math.min(SPAN / totalUnits, MAX_HEIGHT / maxH);
  const totalPx = totalUnits * scale;
  let cursor = round((VIEW_W - totalPx) / 2);

  const letters = CHARS.map((char, index) => {
    const box = boxes[index];
    const width = box.w * scale;
    const height = box.h * scale;
    const commands = [];
    for (const cmd of glyphs[index].path.commands) {
      const x = (value) => round((value - box.x1) * scale);
      const y = (value) => round((box.y1 - value) * scale);
      if (cmd.type === "M") commands.push(`M${x(cmd.x)} ${y(cmd.y)}`);
      else if (cmd.type === "L") commands.push(`L${x(cmd.x)} ${y(cmd.y)}`);
      else if (cmd.type === "Q") commands.push(`Q${x(cmd.x1)} ${y(cmd.y1)} ${x(cmd.x)} ${y(cmd.y)}`);
      else if (cmd.type === "C") {
        commands.push(`C${x(cmd.x1)} ${y(cmd.y1)} ${x(cmd.x2)} ${y(cmd.y2)} ${x(cmd.x)} ${y(cmd.y)}`);
      } else if (cmd.type === "Z") commands.push("Z");
    }
    const x = round(cursor);
    const letter = {
      char,
      x,
      width: round(width),
      height: round(height),
      top: round(GROUND_Y - height),
      center: round(cursor + width / 2),
      d: commands.join(""),
    };
    cursor += width + gapUnits * scale;
    return letter;
  });

  return letters;
}

function emitModule(fontName, letters) {
  const body = letters
    .map((letter) => {
      return `  {
    char: "${letter.char}",
    x: ${letter.x},
    width: ${letter.width},
    height: ${letter.height},
    top: ${letter.top},
    center: ${letter.center},
    d: "${letter.d}",
  }`;
    })
    .join(",\n");

  return `/** Traced once from ${fontName}. Regenerate with scripts/trace-night-shift-letters.mjs. */
export const NIGHT_VIEW = { width: 1440, height: 520, groundY: 400 } as const;

export const NIGHT_LETTERS = [
${body},
] as const;

export type NightLetter = (typeof NIGHT_LETTERS)[number];
`;
}

function emitPreview(fontName, letters) {
  const glyphs = letters
    .map((letter) => {
      return `    <g transform="translate(${letter.x} ${GROUND_Y})">
      <path d="${letter.d}" fill="var(--bg)" />
      <path d="${letter.d}" fill="var(--brand)" fill-opacity="0.06" stroke="var(--brand)" stroke-width="4.5" stroke-linejoin="round" stroke-linecap="round" />
    </g>`;
    })
    .join("\n");
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1440 520" width="1440" height="520">
  <style>
    :root { --bg: #0F1411; --brand: #3F8F5B; }
  </style>
  <rect width="1440" height="520" fill="var(--bg)" />
  <path d="M0 400 H1440" fill="none" stroke="var(--brand)" stroke-width="3" />
${glyphs}
  <text x="24" y="36" fill="#9AA59D" font-family="sans-serif" font-size="20">${fontName}</text>
</svg>`;
}

const choice = (arg("--font", "bowlby") || "bowlby").toLowerCase();
const spec = FONTS[choice];
if (!spec) {
  throw new Error(`Unknown font "${choice}". Use bowlby or chango.`);
}

const file = await fontFile(spec);
const letters = layout(loadFont(file));
const here = path.dirname(new URL(import.meta.url).pathname);
const outFile = path.join(here, "../src/features/marketing/night-shift/letter-paths.ts");
fs.mkdirSync(path.dirname(outFile), { recursive: true });
fs.writeFileSync(outFile, emitModule(spec.name, letters));

const previewDir = arg("--preview", "");
if (previewDir) {
  fs.mkdirSync(previewDir, { recursive: true });
  fs.writeFileSync(path.join(previewDir, `${choice}.svg`), emitPreview(spec.name, letters));
}

const bytes = Buffer.byteLength(letters.map((letter) => letter.d).join(""));
console.log(
  `${spec.name}: span ${Math.round(letters[0].x)}–${Math.round(letters.at(-1).x + letters.at(-1).width)} ` +
    `tops ${letters.map((letter) => letter.top).join(",")} path-bytes ${bytes}`,
);
console.log(
  letters
    .map((letter) => `${letter.char} x=${letter.x} w=${letter.width} top=${letter.top} c=${letter.center}`)
    .join("\n"),
);
