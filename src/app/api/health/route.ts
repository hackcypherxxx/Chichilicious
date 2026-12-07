import { NextResponse } from "next/server";

/**
 * Minimal opaque liveness endpoint — intentionally exposes no internal service names,
 * database connectivity state, runtime versions, or server timestamps.
 */
export async function GET() {
  return NextResponse.json(
    { status: "ok" },
    {
      headers: {
        "Cache-Control": "no-store, no-cache, must-revalidate",
        "X-Robots-Tag": "noindex, nofollow",
      },
    }
  );
}
