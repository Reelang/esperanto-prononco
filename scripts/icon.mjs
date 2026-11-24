#!/usr/bin/env node
// the app icon: the green star (esperanto's symbol) w/ two sound arcs coming off it.
// ink outlines on whitw like the rest of the app
//   node scripts/icon.mjs  -> assets/icon.png, icon-foreground.png, splash.png
import { createRequire } from "node:module";
import path from "node:path";
import { fileURLToPath } from "node:url";
import sharp from "sharp";
const here = path.dirname(fileURLToPath(import.meta.url));
const { fill: GREEN, line: INK, ground: GROUND } = createRequire(import.meta.url)("../src/theme.json");

/** the mark in a `size` square, shrunk around its centre by `scale` (android crops the foreground) */
const mark = (size, scale) => {
  const R = size * 0.245 * scale, cx = size / 2 - R * 0.42, cy = size / 2 + R * 0.05, stroke = size * 0.034 * scale;
  const star = Array.from({ length: 10 }, (_, i) => {
    const a = -Math.PI / 2 + (i * Math.PI) / 5, r = i % 2 ? R * 0.42 : R;
    return `${cx + r * Math.cos(a)},${cy + r * Math.sin(a)}`;
  }).join(" ");
  const arc = (r) => {
    const a = (31 * Math.PI) / 180, x = cx + r * Math.cos(a), dy = r * Math.sin(a);
    return `<path d="M ${x} ${cy - dy} A ${r} ${r} 0 0 1 ${x} ${cy + dy}" fill="none" stroke="${INK}" stroke-width="${stroke * 1.3}"/>`;
  };
  return `<polygon points="${star}" fill="${GREEN}" stroke="${INK}" stroke-width="${stroke}" stroke-linejoin="miter"/>${arc(R * 1.4)}${arc(R * 1.8)}`;
};
const svg = (size, bg, scale) => Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}">${bg ? `<rect width="100%" height="100%" fill="${bg}"/>` : ""}${mark(size, scale)}</svg>`);
const out = (n) => path.resolve(here, "../assets", n);
await sharp(svg(1024, GROUND, 1)).flatten({ background: GROUND }).png().toFile(out("icon.png"));
await sharp(svg(1024, null, 0.62)).png().toFile(out("icon-foreground.png"));
await sharp(svg(1024, null, 0.5)).png().toFile(out("splash.png"));
console.log("icons written");
