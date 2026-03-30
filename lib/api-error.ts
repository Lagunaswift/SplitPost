import { NextResponse } from "next/server";

interface ApiErrorOptions {
  error: string;
  code: string;
  status: number;
  detail?: string;
}

export function apiError({ error, code, status, detail }: ApiErrorOptions): NextResponse {
  const body: Record<string, string> = { error, code };
  if (detail) body.detail = detail;
  return NextResponse.json(body, { status });
}

export function apiSuccess(data: Record<string, unknown>, status = 200): NextResponse {
  return NextResponse.json(data, { status });
}
