import { randomBytes } from "node:crypto";
import { cookies, headers } from "next/headers";
import { db } from "@/db";
import { adultUsers, authSessions } from "@/db/schema";
import { and, eq, gt } from "drizzle-orm";
import { DEMO_EMAIL } from "@/lib/demo";
import { ensureSeed } from "@/lib/seed";

export const COOKIE_NAME = "wonderpals_session";
export const SESSION_HEADER = "x-wonderpals-session";
const SESSION_DAYS = 30;

export type SessionAdult = { id: string; name: string; email: string };

async function isHttpsRequest(): Promise<boolean> {
  const h = await headers();
  const forwarded = (h.get("x-forwarded-proto") ?? "").split(",")[0]?.trim().toLowerCase();
  if (forwarded === "https") return true;
  if (forwarded === "http") return false;
  const origin = h.get("origin") ?? h.get("referer") ?? "";
  return origin.startsWith("https://");
}

async function lookupToken(token: string | null | undefined): Promise<SessionAdult | null> {
  if (!token) return null;
  const [row] = await db
    .select({ id: adultUsers.id, name: adultUsers.name, email: adultUsers.email })
    .from(authSessions)
    .innerJoin(adultUsers, eq(authSessions.adultId, adultUsers.id))
    .where(and(eq(authSessions.token, token), gt(authSessions.expiresAt, new Date())))
    .limit(1);
  return row ?? null;
}

export async function getDemoAdult(): Promise<SessionAdult | null> {
  await ensureSeed();
  const [adult] = await db
    .select({ id: adultUsers.id, name: adultUsers.name, email: adultUsers.email })
    .from(adultUsers)
    .where(eq(adultUsers.email, DEMO_EMAIL))
    .limit(1);
  return adult ?? null;
}

export async function getSessionAdult(options?: {
  cookieOnly?: boolean;
  tokenFallback?: string | null;
  allowDemoQuery?: boolean;
}): Promise<SessionAdult | null> {
  await ensureSeed();
  const jar = await cookies();
  const cookieToken = jar.get(COOKIE_NAME)?.value;
  const fromCookie = await lookupToken(cookieToken);
  if (fromCookie) return fromCookie;

  if (!options?.cookieOnly) {
    const h = await headers();
    const headerToken = h.get(SESSION_HEADER);
    const fromHeader = await lookupToken(headerToken);
    if (fromHeader) return fromHeader;

    if (options?.tokenFallback) {
      const fromFallback = await lookupToken(options.tokenFallback);
      if (fromFallback) return fromFallback;
    }

    if (options?.allowDemoQuery) {
      return getDemoAdult();
    }
  }

  return null;
}

export async function createSession(adultId: string): Promise<string> {
  const token = randomBytes(32).toString("hex");
  const expiresAt = new Date(Date.now() + SESSION_DAYS * 24 * 60 * 60 * 1000);
  await db.insert(authSessions).values({ adultId, token, expiresAt });
  const jar = await cookies();
  const https = await isHttpsRequest();
  jar.set(COOKIE_NAME, token, {
    httpOnly: true,
    sameSite: https ? "none" : "lax",
    secure: https,
    ...(https ? { partitioned: true } : {}),
    path: "/",
    expires: expiresAt,
  });
  return token;
}

export async function destroySession(): Promise<void> {
  const jar = await cookies();
  const h = await headers();
  const cookieToken = jar.get(COOKIE_NAME)?.value;
  const headerToken = h.get(SESSION_HEADER);
  for (const token of [cookieToken, headerToken]) {
    if (token) {
      await db.delete(authSessions).where(eq(authSessions.token, token));
    }
  }
  const https = await isHttpsRequest();
  jar.set(COOKIE_NAME, "", {
    httpOnly: true,
    sameSite: https ? "none" : "lax",
    secure: https,
    ...(https ? { partitioned: true } : {}),
    path: "/",
    maxAge: 0,
  });
}
