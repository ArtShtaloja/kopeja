/**
 * Generates the home-screen icons from the logo (cow head on deep green): run `npx tsx scripts/make-icons.ts`
 * inside /server. Output goes to client/public/icons.
 */
import fs from 'node:fs/promises';
import path from 'node:path';
import sharp from 'sharp';

const OUT = path.resolve(import.meta.dirname, '../../client/public/icons');

/** The cow-head paths (24x24, stroke style) shared with the in-app logo. */
const COW = `
  <path d="M8 4.5c-1.2-.9-3-1-4.2-.2M16 4.5c1.2-.9 3-1 4.2-.2"/>
  <path d="M6.6 8.2 3 7l.9 3.6 2.7.4M17.4 8.2 21 7l-.9 3.6-2.7.4"/>
  <path d="M7.8 6.6C9.6 5.6 14.4 5.6 16.2 6.6L17.6 12c.1 1.8-.5 3.4-1.6 4.4V19a1.5 1.5 0 0 1-1.5 1.5h-5A1.5 1.5 0 0 1 8 19v-2.6C6.9 15.4 6.3 13.8 6.4 12z"/>
  <path d="M9.5 11v.01M14.5 11v.01M10.5 17v.01M13.5 17v.01"/>`;

/** `scale` = share of the canvas the cow takes; maskable icons need extra padding (safe zone). */
const svg = (size: number, scale: number, rounded: boolean) => {
  const icon = size * scale;
  const offset = (size - icon) / 2;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 ${size} ${size}">
    <rect width="${size}" height="${size}" rx="${rounded ? size * 0.22 : 0}" fill="#1f4d36"/>
    <g transform="translate(${offset} ${offset}) scale(${icon / 24})" fill="none" stroke="#f6f0e3" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round">${COW}</g>
  </svg>`;
};

async function png(file: string, size: number, scale: number, rounded: boolean) {
  await sharp(Buffer.from(svg(size, scale, rounded))).png().toFile(path.join(OUT, file));
}

await fs.mkdir(OUT, { recursive: true });
await png('icon-192.png', 192, 0.66, true);
await png('icon-512.png', 512, 0.66, true);
await png('maskable-512.png', 512, 0.5, false); // full-bleed square, cow inside the safe zone
await png('apple-touch-icon.png', 180, 0.66, false); // iOS applies its own rounding
console.log('Icons written to', OUT);
