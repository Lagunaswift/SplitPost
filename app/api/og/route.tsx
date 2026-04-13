/**
 * Dynamic OG image generation for blog posts.
 *
 * Usage: /api/og?title=Your+Post+Title&readingTime=8+min+read
 *
 * Falls back to default styling if params are missing.
 * Uses next/og which bundles Satori internally.
 */

import { ImageResponse } from "next/og";
import { NextRequest } from "next/server";

export const runtime = "edge";

// ── Brand tokens ──
const NAVY = "#1E2A3A";
const ROSE = "#C47A8A";
const SAGE = "#6B8F71";
const CREAM = "#FAF7F5";

// ── Load fonts at the edge ──
// Cache font fetches across invocations
const dmSerifPromise = fetch(
  new URL("../../../public/fonts/DMSerifDisplay-Regular.ttf", import.meta.url)
).then((res) => res.arrayBuffer()).catch(() => null);

const outfitPromise = fetch(
  new URL("../../../public/fonts/Outfit-Regular.ttf", import.meta.url)
).then((res) => res.arrayBuffer()).catch(() => null);

const outfitLightPromise = fetch(
  new URL("../../../public/fonts/Outfit-Light.ttf", import.meta.url)
).then((res) => res.arrayBuffer()).catch(() => null);

const jetbrainsPromise = fetch(
  new URL("../../../public/fonts/JetBrainsMono-Regular.ttf", import.meta.url)
).then((res) => res.arrayBuffer()).catch(() => null);

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const title = searchParams.get("title") || "SplitPost";
  const readingTime = searchParams.get("readingTime") || "";

  // Load fonts — fall back to system fonts if files are missing
  const [dmSerifData, outfitData, outfitLightData, jetbrainsData] =
    await Promise.all([
      dmSerifPromise,
      outfitPromise,
      outfitLightPromise,
      jetbrainsPromise,
    ]);

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const fonts: any[] = [];
  if (dmSerifData) fonts.push({ name: "DM Serif Display", data: dmSerifData, weight: 400 as const, style: "normal" as const });
  if (outfitData) fonts.push({ name: "Outfit", data: outfitData, weight: 400 as const, style: "normal" as const });
  if (outfitLightData) fonts.push({ name: "Outfit", data: outfitLightData, weight: 300 as const, style: "normal" as const });
  if (jetbrainsData) fonts.push({ name: "JetBrains Mono", data: jetbrainsData, weight: 400 as const, style: "normal" as const });

  // Clamp title length for layout
  const displayTitle = title.length > 80 ? title.slice(0, 77) + "..." : title;

  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          background: NAVY,
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          padding: "60px 72px",
          position: "relative",
          overflow: "hidden",
        }}
      >
        {/* ── Interference bars (top-right decorative) ── */}
        <div
          style={{
            position: "absolute",
            top: "48px",
            right: "60px",
            display: "flex",
            flexDirection: "column",
            gap: "8px",
            opacity: 0.2,
          }}
        >
          <div style={{ width: "80px", height: "6px", borderRadius: "3px", background: ROSE, opacity: 0.5 }} />
          <div style={{ width: "80px", height: "6px", borderRadius: "3px", background: ROSE, opacity: 1 }} />
          <div style={{ width: "80px", height: "6px", borderRadius: "3px", background: CREAM, opacity: 0.08 }} />
          <div style={{ width: "80px", height: "6px", borderRadius: "3px", background: SAGE, opacity: 1 }} />
          <div style={{ width: "80px", height: "6px", borderRadius: "3px", background: SAGE, opacity: 0.5 }} />
        </div>

        {/* ── Top: Blog label ── */}
        <div style={{ display: "flex", alignItems: "center", gap: "16px" }}>
          <div
            style={{
              fontFamily: "JetBrains Mono, monospace",
              fontSize: "13px",
              color: SAGE,
              letterSpacing: "2px",
              // eslint-disable-next-line @typescript-eslint/no-explicit-any
              textTransform: "uppercase" as any,
            }}
          >
            splitpost.io/blog
          </div>
        </div>

        {/* ── Centre: Blog post title ── */}
        <div
          style={{
            display: "flex",
            flexDirection: "column",
            gap: "20px",
            maxWidth: "900px",
          }}
        >
          <div
            style={{
              fontFamily: "DM Serif Display, serif",
              fontSize: displayTitle.length > 50 ? "44px" : "52px",
              color: CREAM,
              lineHeight: 1.15,
              letterSpacing: "-0.5px",
            }}
          >
            {displayTitle}
          </div>
          {readingTime && (
            <div
              style={{
                fontFamily: "Outfit, sans-serif",
                fontSize: "16px",
                color: `${CREAM}88`,
                fontWeight: 300,
              }}
            >
              {readingTime}
            </div>
          )}
        </div>

        {/* ── Bottom: Branding bar ── */}
        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
          }}
        >
          <div
            style={{
              fontFamily: "DM Serif Display, serif",
              fontSize: "24px",
              color: CREAM,
            }}
          >
            SplitPost
          </div>
          <div
            style={{
              fontFamily: "Outfit, sans-serif",
              fontSize: "15px",
              color: ROSE,
              fontWeight: 400,
            }}
          >
            Your words, not the AI&apos;s.
          </div>
        </div>
      </div>
    ),
    {
      width: 1200,
      height: 630,
      fonts,
    }
  );
}
