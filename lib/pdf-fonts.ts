import { Font } from "@react-pdf/renderer";
import { join } from "path";

interface FontFiles { regular: string; bold: string; black?: string }

const PDF_FONT_REGISTRY: Record<string, FontFiles> = {
  "Inter":               { regular: "Inter-Regular.ttf",              bold: "Inter-Bold.ttf",              black: "Inter-Black.ttf" },
  "Plus Jakarta Sans":   { regular: "PlusJakartaSans-Variable.ttf",  bold: "PlusJakartaSans-Variable.ttf", black: "PlusJakartaSans-Variable.ttf" },
  "DM Sans":             { regular: "DMSans-Variable.ttf",           bold: "DMSans-Variable.ttf",          black: "DMSans-Variable.ttf" },
  "Outfit":              { regular: "Outfit-Variable.ttf",           bold: "Outfit-Variable.ttf",           black: "Outfit-Variable.ttf" },
  "Space Grotesk":       { regular: "SpaceGrotesk-Variable.ttf",     bold: "SpaceGrotesk-Variable.ttf" },
  "Playfair Display":    { regular: "PlayfairDisplay-Variable.ttf",  bold: "PlayfairDisplay-Variable.ttf",  black: "PlayfairDisplay-Variable.ttf" },
  "Lora":                { regular: "Lora-Variable.ttf",             bold: "Lora-Variable.ttf" },
  "Montserrat":          { regular: "Montserrat-Variable.ttf",       bold: "Montserrat-Variable.ttf",       black: "Montserrat-Variable.ttf" },
  "Poppins":             { regular: "Poppins-Regular.ttf",           bold: "Poppins-Bold.ttf",              black: "Poppins-Black.ttf" },
  "Roboto Slab":         { regular: "RobotoSlab-Variable.ttf",       bold: "RobotoSlab-Variable.ttf",       black: "RobotoSlab-Variable.ttf" },
  "Arvo":                { regular: "Arvo-Regular.ttf",              bold: "Arvo-Bold.ttf" },
  "Zilla Slab":          { regular: "ZillaSlab-Regular.ttf",         bold: "ZillaSlab-Bold.ttf" },
  "Slabo 27px":          { regular: "Slabo27px-Regular.ttf",         bold: "Slabo27px-Regular.ttf" },
};

const registeredFonts = new Set<string>();
let hyphenationDisabled = false;

export function registerPdfFonts(headingFont: string, bodyFont: string): void {
  if (!hyphenationDisabled) {
    Font.registerHyphenationCallback((word) => [word]);
    hyphenationDisabled = true;
  }
  const fontsDir = join(process.cwd(), "public", "fonts");

  for (const fontName of [headingFont, bodyFont]) {
    if (registeredFonts.has(fontName)) continue;

    const files = PDF_FONT_REGISTRY[fontName] || PDF_FONT_REGISTRY["Inter"];
    const fonts: { src: string; fontWeight: number }[] = [
      { src: join(fontsDir, files.regular), fontWeight: 400 },
      { src: join(fontsDir, files.bold), fontWeight: 700 },
    ];
    if (files.black) {
      fonts.push({ src: join(fontsDir, files.black), fontWeight: 900 });
    }

    Font.register({ family: fontName, fonts });
    registeredFonts.add(fontName);
  }
}
