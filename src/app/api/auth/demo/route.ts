import { NextResponse } from "next/server";
import { db } from "@/db";
import { adultUsers } from "@/db/schema";
import { createSession } from "@/lib/auth";
import { DEMO_EMAIL } from "@/lib/demo";
import { ensureSeed } from "@/lib/seed";
import { eq } from "drizzle-orm";

export const dynamic = "force-dynamic";

/**
 * One-click demo: seeds the demo family (idempotent), signs the
 * visitor in as the demo parent, then sends them to the kid zone.
 */
export async function GET(request: Request) {
  const url = new URL(request.url);
  const next = url.searchParams.get("next") || "/play";
  const safeNext = next.startsWith("/") && !next.startsWith("//") ? next : "/play";
  try {
    await ensureSeed();
    const [adult] = await db
      .select()
      .from(adultUsers)
      .where(eq(adultUsers.email, DEMO_EMAIL))
      .limit(1);
    if (!adult) throw new Error("Demo account missing");
    await createSession(adult.id);
    return NextResponse.redirect(new URL(safeNext, url.origin));
  } catch {
    return NextResponse.redirect(new URL("/signin?demo=error", url.origin));
  }
}
