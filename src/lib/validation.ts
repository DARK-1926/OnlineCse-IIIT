import { NextResponse } from "next/server";

export const EMAIL_REGEX = /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/;
export const PHONE_REGEX = /^[+0-9\s-]{7,20}$/;

const MAX_BODY_BYTES = 16 * 1024;

/** Strips markup and quote characters, trims, and caps length. Non-strings become "". */
export function sanitizeInput(value: unknown): string {
  if (typeof value !== "string") return "";
  return value
    .replace(/<[^>]*>/g, "")
    .replace(/[<>'"`\\]/g, "")
    .trim()
    .slice(0, 200);
}

/**
 * Reads a JSON object body with a hard size cap. The Content-Length header alone
 * is not trusted because chunked requests can omit it.
 */
export async function readJsonBody(
  request: Request,
): Promise<{ body: Record<string, unknown> } | { error: NextResponse }> {
  const declared = Number(request.headers.get("content-length") ?? 0);
  if (declared > MAX_BODY_BYTES) {
    return { error: NextResponse.json({ error: "Payload too large." }, { status: 413 }) };
  }

  const text = await request.text();
  if (text.length > MAX_BODY_BYTES) {
    return { error: NextResponse.json({ error: "Payload too large." }, { status: 413 }) };
  }

  try {
    const parsed: unknown = JSON.parse(text);
    if (parsed && typeof parsed === "object" && !Array.isArray(parsed)) {
      return { body: parsed as Record<string, unknown> };
    }
  } catch {
    // fall through
  }
  return { error: NextResponse.json({ error: "Invalid JSON format." }, { status: 400 }) };
}
