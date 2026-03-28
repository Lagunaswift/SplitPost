export interface ApiError {
  error: string;
  code: string;
  detail?: string;
}

export function isApiError(data: unknown): data is ApiError {
  return (
    typeof data === "object" &&
    data !== null &&
    "error" in data &&
    "code" in data &&
    typeof (data as ApiError).error === "string" &&
    typeof (data as ApiError).code === "string"
  );
}

/**
 * Parse a fetch Response into either data or a typed ApiError.
 * Usage: const [data, err] = await parseApiResponse<GenerateResult>(res);
 */
export async function parseApiResponse<T>(
  res: Response
): Promise<[T, null] | [null, ApiError]> {
  const json = await res.json();
  if (!res.ok && isApiError(json)) {
    return [null, json];
  }
  if (!res.ok) {
    return [null, { error: json.error ?? "Something went wrong.", code: "UNKNOWN" }];
  }
  return [json as T, null];
}
