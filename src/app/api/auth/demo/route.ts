import { NextResponse } from "next/server";
import { createSession, getDemoAdult } from "@/lib/auth";

export const dynamic = "force-dynamic";

function sanitizeNext(next: unknown): string {
  if (typeof next !== "string") return "/play";
  return next.startsWith("/") && !next.startsWith("//") ? next : "/play";
}

function appendToken(path: string, token: string): string {
  const sep = path.includes("?") ? "&" : "?";
  return `${path}${sep}s=${encodeURIComponent(token)}`;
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
 * Direct GET /api/auth/demo?next=/play: creates a real DB session, sets the cookie,
 * and redirects to the target with `?s=<token>` so both cookie-enabled and
 * cookie-blocked preview iframes stay authenticated across page and API calls.
 */
export async function GET(request: Request) {
  const url = new URL(request.url);
  const safeNext = sanitizeNext(url.searchParams.get("next"));
  try {
    const adult = await getDemoAdult();
    if (!adult) throw new Error("Demo account missing");
    const token = await createSession(adult.id);
    return new NextResponse(null, {
      status: 303,
      headers: {
        Location: appendToken(safeNext, token),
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
