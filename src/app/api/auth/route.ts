import { db } from "@/db";
import { adultUsers } from "@/db/schema";
import { createSession, destroySession, getSessionAdult } from "@/lib/auth";
import { ensureSeed } from "@/lib/seed";
import { hashPassword, verifyPassword } from "@/lib/password";
import { str } from "@/lib/manage";
import { eq } from "drizzle-orm";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const url = new URL(request.url);
  const cookieOnly = url.searchParams.get("cookieOnly") === "1";
  const adult = await getSessionAdult({ cookieOnly });
  return Response.json({ adult }, { headers: { "Cache-Control": "no-store" } });
}

export async function POST(request: Request) {
  try {
    await ensureSeed();
    const body = (await request.json()) as Record<string, unknown>;
    const mode = str(body.mode, "login", 20);
    const email = str(body.email, "", 200).toLowerCase();
    const password = typeof body.password === "string" ? body.password : "";
    if (!email.includes("@") || password.length < 6) {
      return Response.json({ error: "Enter a valid email and a password of at least 6 characters." }, { status: 400 });
    }
    if (mode === "signup") {
      const name = str(body.name, "", 80) || email.split("@")[0] || "Parent";
      const [adult] = await db
        .insert(adultUsers)
        .values({ name, email, passwordHash: hashPassword(password) })
        .onConflictDoNothing({ target: adultUsers.email })
        .returning();
      if (!adult) return Response.json({ error: "An account with this email already exists." }, { status: 409 });
      const token = await createSession(adult.id);
      return Response.json({ ok: true, token, adult: { id: adult.id, name: adult.name, email: adult.email } });
    }
    const [adult] = await db.select().from(adultUsers).where(eq(adultUsers.email, email)).limit(1);
    if (!adult || !verifyPassword(password, adult.passwordHash)) {
      return Response.json({ error: "Email or password is incorrect." }, { status: 401 });
    }
    const token = await createSession(adult.id);
    return Response.json({ ok: true, token, adult: { id: adult.id, name: adult.name, email: adult.email } });
  } catch {
    return Response.json({ error: "Something went wrong. Please try again." }, { status: 500 });
  }
}

export async function DELETE() {
  await destroySession();
  return Response.json({ ok: true });
}
