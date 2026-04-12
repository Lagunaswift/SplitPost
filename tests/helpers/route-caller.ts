/**
 * Thin wrapper for calling Next.js App Router route handlers in tests.
 * Constructs a NextRequest and returns the parsed response.
 */

import { NextRequest } from "next/server";

interface CallOptions {
  method?: string;
  headers?: Record<string, string>;
  body?: unknown;
  searchParams?: Record<string, string>;
}

export function createRequest(
  url: string = "http://localhost:3000/api/test",
  options: CallOptions = {},
): NextRequest {
  const { method = "GET", headers = {}, body, searchParams } = options;

  let fullUrl = url;
  if (searchParams) {
    const params = new URLSearchParams(searchParams);
    fullUrl += `?${params.toString()}`;
  }

  const init = {
    method,
    headers: {
      "Content-Type": "application/json",
      ...headers,
    },
    body: body !== undefined ? JSON.stringify(body) : undefined,
  };

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  return new NextRequest(fullUrl, init as any);
}

export async function callRoute(
  handler: (req: NextRequest) => Promise<Response>,
  options: CallOptions & { url?: string } = {},
): Promise<{ status: number; body: Record<string, unknown>; raw: Response }> {
  const req = createRequest(options.url, options);
  const res = await handler(req);
  const status = res.status;

  let body: Record<string, unknown> = {};
  try {
    body = await res.json();
  } catch {
    // Response may not be JSON
  }

  return { status, body, raw: res };
}
