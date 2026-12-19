import { randomBytes } from "node:crypto";
import { cookies } from "next/headers";
import { db } from "@/db";
import { adultUsers, authSessions } from "@/db/schema";
import { and, eq, gt } from "drizzle-orm";
import { ensureSeed } from "@/lib/seed";

const COOKIE_NAME = "wonderpals_session";
const SESSION_DAYS = 30;

export type SessionAdult = { id: string; name: string; email: string };

export async function getSessionAdult(): Promise<SessionAdult | null> {
  await ensureSeed();
  const jar = await cookies();
  const token = jar.get(COOKIE_NAME)?.value;
  if (!token) return null;
  const [row] = await db
    .select({ id: adultUsers.id, name: adultUsers.name, email: adultUsers.email })
    .from(authSessions)
    .innerJoin(adultUsers, eq(authSessions.adultId, adultUsers.id))
    .where(and(eq(authSessions.token, token), gt(authSessions.expiresAt, new Date())))
    .limit(1);
  return row ?? null;
}

export async function createSession(adultId: string): Promise<void> {
  const token = randomBytes(32).toString("hex");
  const expiresAt = new Date(Date.now() + SESSION_DAYS * 24 * 60 * 60 * 1000);
  await db.insert(authSessions).values({ adultId, token, expiresAt });
  const jar = await cookies();
  jar.set(COOKIE_NAME, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    expires: expiresAt,
  });
}

export async function destroySession(): Promise<void> {
  const jar = await cookies();
  const token = jar.get(COOKIE_NAME)?.value;
  if (token) {
    await db.delete(authSessions).where(eq(authSessions.token, token));
  }
  jar.delete(COOKIE_NAME);
}
