export function logError(
  route: string,
  code: string,
  error: unknown,
  context?: Record<string, string | number | undefined>
) {
  console.error(JSON.stringify({
    level: "error",
    route,
    code,
    message: error instanceof Error ? error.message : "unknown",
    stack: error instanceof Error ? error.stack?.split("\n").slice(0, 3).join(" | ") : undefined,
    ...context,
    timestamp: new Date().toISOString(),
  }));
}
