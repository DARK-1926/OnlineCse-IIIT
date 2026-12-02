import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";

// Per-instance fixed-window rate limiter. On multi-instance / serverless deployments
// each instance keeps its own counters; use a shared store (e.g. Redis) for a global limit.
const RATE_LIMIT = 30;
const WINDOW_MS = 60 * 1000;
const MAX_TRACKED_CLIENTS = 5000;

const rateLimitMap = new Map<string, { count: number; resetTime: number }>();

function checkRateLimit(key: string): { allowed: boolean; remaining: number; resetSec: number } {
  const now = Date.now();

  if (rateLimitMap.size >= MAX_TRACKED_CLIENTS) {
    for (const [k, item] of rateLimitMap) {
      if (now > item.resetTime) rateLimitMap.delete(k);
    }
    // Hard cap so a flood of unique keys cannot grow memory without bound.
    if (rateLimitMap.size >= MAX_TRACKED_CLIENTS) rateLimitMap.clear();
  }

  const record = rateLimitMap.get(key);
  if (!record || now > record.resetTime) {
    rateLimitMap.set(key, { count: 1, resetTime: now + WINDOW_MS });
    return { allowed: true, remaining: RATE_LIMIT - 1, resetSec: WINDOW_MS / 1000 };
  }

  const resetSec = Math.max(1, Math.ceil((record.resetTime - now) / 1000));
  if (record.count >= RATE_LIMIT) {
    return { allowed: false, remaining: 0, resetSec };
  }

  record.count += 1;
  return { allowed: true, remaining: RATE_LIMIT - record.count, resetSec };
}

/**
 * The left-most X-Forwarded-For entry is supplied by the client and can be spoofed to
 * dodge rate limiting. Prefer X-Real-IP (set by the edge proxy), else the right-most
 * XFF entry, which is the one appended by the closest trusted proxy.
 */
function getClientIp(request: NextRequest): string {
  const realIp = request.headers.get("x-real-ip")?.trim();
  if (realIp) return realIp;
  const forwarded = request.headers.get("x-forwarded-for");
  if (forwarded) {
    const hops = forwarded.split(",").map((h) => h.trim()).filter(Boolean);
    if (hops.length) return hops[hops.length - 1];
  }
  return "unknown";
}

function jsonError(message: string, status: number, headers: Record<string, string> = {}) {
  return NextResponse.json({ error: message }, { status, headers });
}

export function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;

  if (pathname === "/api/health") {
    return NextResponse.next();
  }

  const { allowed, remaining, resetSec } = checkRateLimit(getClientIp(request));
  if (!allowed) {
    return jsonError("Rate limit exceeded. Too many requests. Please try again later.", 429, {
      "Retry-After": String(resetSec),
      "X-RateLimit-Limit": String(RATE_LIMIT),
      "X-RateLimit-Remaining": "0",
      "X-RateLimit-Reset": String(resetSec),
    });
  }

  // CSRF defence: state-changing requests must come from this site.
  if (request.method !== "GET" && request.method !== "HEAD") {
    const origin = request.headers.get("origin");
    const host = request.headers.get("host");
    if (origin && host) {
      let originHost: string;
      try {
        originHost = new URL(origin).host;
      } catch {
        return jsonError("Malformed origin header.", 400);
      }
      if (originHost !== host) {
        return jsonError("Cross-Origin request blocked.", 403);
      }
    }
  }

  const response = NextResponse.next();
  response.headers.set("X-RateLimit-Limit", String(RATE_LIMIT));
  response.headers.set("X-RateLimit-Remaining", String(remaining));
  return response;
}

export const config = {
  matcher: ["/api/:path*"],
};
