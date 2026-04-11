// Safe serialization for JSON-LD embedded in <script type="application/ld+json">.
//
// Why this exists:
// - Raw JSON.stringify() embedded in a <script> tag can be escaped out of by
//   user-controlled content containing "</script>", closing the tag and
//   injecting arbitrary HTML.
// - JSON is not a strict subset of JavaScript: U+2028 and U+2029 are legal
//   inside JSON strings but are line terminators in JavaScript, historically
//   breaking script parsers (real JSONP bug, not theoretical).
//
// Use this helper for every <script type="application/ld+json"> block so new
// JSON-LD call sites (FAQ, Product, BreadcrumbList, ...) are safe by default.

export function escapeJsonLd(value: unknown): string {
  return JSON.stringify(value)
    .replace(/</g, "\\u003c")
    .replace(/>/g, "\\u003e")
    .replace(/&/g, "\\u0026")
    .replace(/\u2028/g, "\\u2028")
    .replace(/\u2029/g, "\\u2029");
}
