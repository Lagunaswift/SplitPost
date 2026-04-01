/**
 * Generates the static default OG image: public/og/default.png (1200x630).
 *
 * Uses Satori + @resvg/resvg-js (same stack as carousel rendering).
 *
 * Run: node scripts/generate-og-image.mjs
 */

import satori from "satori";
import { Resvg } from "@resvg/resvg-js";
import { readFileSync, mkdirSync } from "fs";
import { writeFileSync } from "fs";
import { join, dirname } from "path";
import { fileURLToPath } from "url";

const __dirname = dirname(fileURLToPath(import.meta.url));
const ROOT = join(__dirname, "..");

// ── Brand tokens ──
const NAVY = "#1E2A3A";
const ROSE = "#C47A8A";
const SAGE = "#6B8F71";
const CREAM = "#FAF7F5";

// ── Load fonts ──
const dmSerifData = readFileSync(
  join(ROOT, "public/fonts/DMSerifDisplay-Regular.ttf")
);
const outfitData = readFileSync(
  join(ROOT, "public/fonts/Outfit-Regular.ttf")
);
const outfitLightData = readFileSync(
  join(ROOT, "public/fonts/Outfit-Light.ttf")
);
const jetbrainsData = readFileSync(
  join(ROOT, "public/fonts/JetBrainsMono-Regular.ttf")
);

const fonts = [
  { name: "DM Serif Display", data: dmSerifData, weight: 400, style: "normal" },
  { name: "Outfit", data: outfitData, weight: 400, style: "normal" },
  { name: "Outfit", data: outfitLightData, weight: 300, style: "normal" },
  { name: "JetBrains Mono", data: jetbrainsData, weight: 400, style: "normal" },
];

const markup = {
  type: "div",
  props: {
    style: {
      width: "100%",
      height: "100%",
      background: NAVY,
      display: "flex",
      flexDirection: "column",
      justifyContent: "space-between",
      padding: "60px 72px",
      position: "relative",
      overflow: "hidden",
    },
    children: [
      // Interference bars (top-right decorative)
      {
        type: "div",
        props: {
          style: {
            position: "absolute",
            top: "48px",
            right: "60px",
            display: "flex",
            flexDirection: "column",
            gap: "8px",
            opacity: 0.2,
          },
          children: [
            { type: "div", props: { style: { width: "80px", height: "6px", borderRadius: "3px", background: ROSE, opacity: 0.5 } } },
            { type: "div", props: { style: { width: "80px", height: "6px", borderRadius: "3px", background: ROSE, opacity: 1 } } },
            { type: "div", props: { style: { width: "80px", height: "6px", borderRadius: "3px", background: CREAM, opacity: 0.08 } } },
            { type: "div", props: { style: { width: "80px", height: "6px", borderRadius: "3px", background: SAGE, opacity: 1 } } },
            { type: "div", props: { style: { width: "80px", height: "6px", borderRadius: "3px", background: SAGE, opacity: 0.5 } } },
          ],
        },
      },
      // Top: URL label
      {
        type: "div",
        props: {
          style: { display: "flex", alignItems: "center", gap: "16px" },
          children: [
            {
              type: "div",
              props: {
                style: {
                  fontFamily: "JetBrains Mono",
                  fontSize: "13px",
                  color: SAGE,
                  letterSpacing: "2px",
                  textTransform: "uppercase",
                },
                children: "splitpost.io",
              },
            },
          ],
        },
      },
      // Centre: Title + tagline
      {
        type: "div",
        props: {
          style: {
            display: "flex",
            flexDirection: "column",
            gap: "20px",
            maxWidth: "900px",
          },
          children: [
            {
              type: "div",
              props: {
                style: {
                  fontFamily: "DM Serif Display",
                  fontSize: "56px",
                  color: CREAM,
                  lineHeight: 1.15,
                  letterSpacing: "-0.5px",
                },
                children: "Your words, not the AI's.",
              },
            },
            {
              type: "div",
              props: {
                style: {
                  fontFamily: "Outfit",
                  fontSize: "20px",
                  color: `${CREAM}88`,
                  fontWeight: 300,
                  lineHeight: 1.5,
                },
                children:
                  "Voice-enforced content repurposing. One post becomes platform-native content that actually sounds like you.",
              },
            },
          ],
        },
      },
      // Bottom: Branding bar
      {
        type: "div",
        props: {
          style: {
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
          },
          children: [
            {
              type: "div",
              props: {
                style: {
                  fontFamily: "DM Serif Display",
                  fontSize: "24px",
                  color: CREAM,
                },
                children: "SplitPost",
              },
            },
            {
              type: "div",
              props: {
                style: {
                  fontFamily: "Outfit",
                  fontSize: "15px",
                  color: ROSE,
                  fontWeight: 400,
                },
                children: "splitpost.io",
              },
            },
          ],
        },
      },
    ],
  },
};

async function main() {
  const svg = await satori(markup, {
    width: 1200,
    height: 630,
    fonts,
  });

  const resvg = new Resvg(svg, {
    fitTo: { mode: "width", value: 1200 },
  });
  const pngData = resvg.render();
  const pngBuffer = pngData.asPng();

  const outDir = join(ROOT, "public/og");
  mkdirSync(outDir, { recursive: true });
  writeFileSync(join(outDir, "default.png"), pngBuffer);

  console.log(`Generated public/og/default.png (${pngBuffer.byteLength} bytes)`);
}

main().catch((err) => {
  console.error("Failed to generate OG image:", err);
  process.exit(1);
});
