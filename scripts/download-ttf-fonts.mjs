/**
 * Downloads TTF font files from Google Fonts for @react-pdf compatibility.
 * WOFF files lose space glyph metrics in @react-pdf's fontkit parser.
 *
 * Usage: node scripts/download-ttf-fonts.mjs
 */
import { writeFile, mkdir } from "fs/promises";
import { join, dirname } from "path";
import { fileURLToPath } from "url";

const __dirname = dirname(fileURLToPath(import.meta.url));
const FONTS_DIR = join(__dirname, "..", "public", "fonts");

const FONTS = [
  { family: "Plus Jakarta Sans", weights: [400, 700, 800], files: { 400: "PlusJakartaSans-Regular.ttf", 700: "PlusJakartaSans-Bold.ttf", 800: "PlusJakartaSans-ExtraBold.ttf" } },
  { family: "DM Sans", weights: [400, 700, 900], files: { 400: "DMSans-Regular.ttf", 700: "DMSans-Bold.ttf", 900: "DMSans-Black.ttf" } },
  { family: "Outfit", weights: [400, 700, 900], files: { 400: "Outfit-Regular.ttf", 700: "Outfit-Bold.ttf", 900: "Outfit-Black.ttf" } },
  { family: "Space Grotesk", weights: [400, 700], files: { 400: "SpaceGrotesk-Regular.ttf", 700: "SpaceGrotesk-Bold.ttf" } },
  { family: "Playfair Display", weights: [400, 700, 900], files: { 400: "PlayfairDisplay-Regular.ttf", 700: "PlayfairDisplay-Bold.ttf", 900: "PlayfairDisplay-Black.ttf" } },
  { family: "Lora", weights: [400, 700], files: { 400: "Lora-Regular.ttf", 700: "Lora-Bold.ttf" } },
  { family: "Montserrat", weights: [400, 700, 900], files: { 400: "Montserrat-Regular.ttf", 700: "Montserrat-Bold.ttf", 900: "Montserrat-Black.ttf" } },
  { family: "Poppins", weights: [400, 700, 900], files: { 400: "Poppins-Regular.ttf", 700: "Poppins-Bold.ttf", 900: "Poppins-Black.ttf" } },
  { family: "Roboto Slab", weights: [400, 700, 900], files: { 400: "RobotoSlab-Regular.ttf", 700: "RobotoSlab-Bold.ttf", 900: "RobotoSlab-Black.ttf" } },
  { family: "Arvo", weights: [400, 700], files: { 400: "Arvo-Regular.ttf", 700: "Arvo-Bold.ttf" } },
  { family: "Zilla Slab", weights: [400, 700], files: { 400: "ZillaSlab-Regular.ttf", 700: "ZillaSlab-Bold.ttf" } },
  { family: "Slabo 27px", weights: [400], files: { 400: "Slabo27px-Regular.ttf" } },
];

async function fetchTtfUrl(family, weight) {
  const url = `https://fonts.googleapis.com/css2?family=${encodeURIComponent(family)}:wght@${weight}&display=swap`;
  const res = await fetch(url, {
    headers: { "User-Agent": "Mozilla/4.0 (compatible; MSIE 6.0; Windows NT 5.1)" },
  });
  if (!res.ok) throw new Error(`Failed to fetch CSS for ${family}@${weight}: ${res.status}`);
  const css = await res.text();
  const match = css.match(/src:\s*url\(([^)]+)\)/);
  if (!match) throw new Error(`No font URL found for ${family}@${weight}`);
  return match[1];
}

async function downloadFont(url, destPath) {
  const res = await fetch(url);
  if (!res.ok) throw new Error(`Failed to download ${url}: ${res.status}`);
  const buf = Buffer.from(await res.arrayBuffer());
  await writeFile(destPath, buf);
}

async function main() {
  let total = 0;
  for (const font of FONTS) {
    console.log(`Fetching ${font.family}...`);
    for (const weight of font.weights) {
      const filename = font.files[weight];
      if (!filename) continue;
      try {
        const url = await fetchTtfUrl(font.family, weight);
        const dest = join(FONTS_DIR, filename);
        console.log(`  ${filename}`);
        await downloadFont(url, dest);
        total++;
      } catch (err) {
        console.error(`  ${filename}: ${err.message}`);
      }
    }
  }
  console.log(`\nDone. Downloaded ${total} font files.`);
}

main();
