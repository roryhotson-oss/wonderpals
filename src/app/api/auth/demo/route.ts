import { NextResponse } from "next/server";
import { createSession, getDemoAdult } from "@/lib/auth";

export const dynamic = "force-dynamic";

function sanitizeNext(next: unknown): string {
  if (typeof next !== "string") return "/play";
  return next.startsWith("/") && !next.startsWith("//") ? next : "/play";
}

/**
 * One-click demo (JSON POST): seeds the demo family, creates a real DB session,
 * sets the session cookie, and returns the token for cookie-blocked iframe fallback.
 */
export async function POST(request: Request) {
  try {
    const body = (await request.json().catch(() => ({}))) as Record<string, unknown>;
    const safeNext = sanitizeNext(body.next);
    const adult = await getDemoAdult();
    if (!adult) {
      return NextResponse.json({ error: "Demo account could not be prepared." }, { status: 500 });
    }
    const token = await createSession(adult.id);
    return NextResponse.json({ ok: true, next: safeNext, token, adult });
  } catch {
    return NextResponse.json({ error: "Demo sign-in failed. Please try again." }, { status: 500 });
  }
}

/**
 * Direct GET /api/auth/demo?next=/play: sets the session cookie and issues a
 * relative 303 redirect so it always stays on the visitor's real origin (never 0.0.0.0).
 */
export async function GET(request: Request) {
  const url = new URL(request.url);
  const safeNext = sanitizeNext(url.searchParams.get("next"));
  try {
    const adult = await getDemoAdult();
    if (!adult) throw new Error("Demo account missing");
    await createSession(adult.id);
    return new NextResponse(null, {
      status: 303,
      headers: {
        Location: safeNext,
        "Cache-Control": "no-store",
      },
    });
  } catch {
    return new NextResponse(null, {
      status: 303,
      headers: {
        Location: "/signin?demo=error",
        "Cache-Control": "no-store",
      },
    });
  }
}
