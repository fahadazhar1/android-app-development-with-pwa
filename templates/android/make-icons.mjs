// Regenerates Android launcher icons + splash from the MyApp mark (run: npm run icons)
import sharp from "sharp";
import path from "node:path";
import { fileURLToPath } from "node:url";
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const res = path.join(root, "android/app/src/main/res");
const SRC = path.join(root, "../public/brand/brand-mark.png"); // 1254px, transparent
const BG = { r: 10, g: 10, b: 11, alpha: 1 };
const mark = await sharp(SRC).trim({ threshold: 10 }).toBuffer(); // trims the transparent margin
const mk = async (size, ratio) => {
  const m = await sharp(mark).resize({ width: Math.round(size * ratio), height: Math.round(size * ratio), fit: "inside" }).toBuffer();
  return sharp({ create: { width: size, height: size, channels: 4, background: BG } }).composite([{ input: m, gravity: "center" }]).png().toBuffer();
};
const fg = async (size) => { // adaptive foreground: transparent, mark inside the 66% safe zone
  const m = await sharp(mark).resize({ width: Math.round(size * 0.5), height: Math.round(size * 0.5), fit: "inside" }).toBuffer();
  return sharp({ create: { width: size, height: size, channels: 4, background: { r: 0, g: 0, b: 0, alpha: 0 } } }).composite([{ input: m, gravity: "center" }]).png().toBuffer();
};
const dens = { mdpi: 48, hdpi: 72, xhdpi: 96, xxhdpi: 144, xxxhdpi: 192 };
for (const [d, px] of Object.entries(dens)) {
  const dir = path.join(res, `mipmap-${d}`);
  const sq = await mk(px, 0.62);
  await sharp(sq).toFile(path.join(dir, "ic_launcher.png"));
  const circle = Buffer.from(`<svg width="${px}" height="${px}"><circle cx="${px / 2}" cy="${px / 2}" r="${px / 2}"/></svg>`);
  await sharp(sq).composite([{ input: circle, blend: "dest-in" }]).png().toFile(path.join(dir, "ic_launcher_round.png"));
  await sharp(await fg(Math.round(px * 108 / 48))).toFile(path.join(dir, "ic_launcher_foreground.png"));
}
// splash (portrait + land + default): dark with centred mark
for (const dir of ["drawable", ...["mdpi","hdpi","xhdpi","xxhdpi","xxxhdpi"].flatMap(d => [`drawable-port-${d}`, `drawable-land-${d}`])]) {
  const land = dir.includes("land");
  const w = land ? 960 : 640, h = land ? 640 : 960;
  const m = await sharp(mark).resize({ width: 360, height: 360, fit: "inside" }).toBuffer();
  await sharp({ create: { width: w, height: h, channels: 4, background: BG } }).composite([{ input: m, gravity: "center" }]).png().toFile(path.join(res, dir, "splash.png"));
}
// Android 12+ splash icon: transparent, high-res, mark inside the centre circle (2/3 of the canvas)
{
  const S = 1152;
  const m = await sharp(mark).resize({ width: 560, height: 560, fit: "inside" }).toBuffer();
  await sharp({ create: { width: S, height: S, channels: 4, background: { r: 0, g: 0, b: 0, alpha: 0 } } }).composite([{ input: m, gravity: "center" }]).png().toFile(path.join(res, "drawable-nodpi/splash_icon.png"));
}
console.log("icons ok");
