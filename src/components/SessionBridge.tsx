"use client";

import { useEffect } from "react";

const TOKEN_KEY = "wonderpals_fallback_token";
const BLOCKED_KEY = "wonderpals_cookie_blocked";
const WIN_NAME_PREFIX = "__WP_SESSION__:";
const SESSION_HEADER = "x-wonderpals-session";

let memToken: string | null = null;
let memBlocked = false;
const listeners = new Set<() => void>();

function notify() {
  for (const fn of listeners) fn();
}

export function subscribeSession(fn: () => void): () => void {
  listeners.add(fn);
  return () => {
    listeners.delete(fn);
  };
}

function readWindowName(): { token: string | null; blocked: boolean } {
  if (typeof window === "undefined") return { token: null, blocked: false };
  try {
    if (window.name && window.name.startsWith(WIN_NAME_PREFIX)) {
      const parsed = JSON.parse(window.name.slice(WIN_NAME_PREFIX.length)) as {
        token?: string;
        blocked?: boolean;
      };
      return {
        token: typeof parsed.token === "string" ? parsed.token : null,
        blocked: Boolean(parsed.blocked),
      };
    }
  } catch {
    // Ignore malformed window.name
  }
  return { token: null, blocked: false };
}

function writeWindowName(token: string | null, blocked: boolean): void {
  if (typeof window === "undefined") return;
  try {
    if (!token) {
      if (window.name.startsWith(WIN_NAME_PREFIX)) window.name = "";
      return;
    }
    window.name = `${WIN_NAME_PREFIX}${JSON.stringify({ token, blocked })}`;
  } catch {
    // Ignore window.name write issues
  }
}

export function getFallbackToken(): string | null {
  if (memToken) return memToken;
  if (typeof window === "undefined") return null;
  try {
    const s = window.sessionStorage.getItem(TOKEN_KEY);
    if (s) {
      memToken = s;
      return s;
    }
  } catch {
    // Ignore storage restriction errors
  }
  try {
    const l = window.localStorage.getItem(TOKEN_KEY);
    if (l) {
      memToken = l;
      return l;
    }
  } catch {
    // Ignore storage restriction errors
  }
  const fromName = readWindowName().token;
  if (fromName) {
    memToken = fromName;
    return fromName;
  }
  return null;
}

export function isCookieBlockedMode(): boolean {
  const token = getFallbackToken();
  if (!token) return false;
  if (memBlocked) return true;
  if (typeof window === "undefined") return false;
  try {
    if (new URLSearchParams(window.location.search).has("s")) {
      memBlocked = true;
      return true;
    }
  } catch {
    // Ignore
  }
  try {
    if (window.sessionStorage.getItem(BLOCKED_KEY) === "1") {
      memBlocked = true;
      return true;
    }
  } catch {
    // Ignore
  }
  try {
    if (window.localStorage.getItem(BLOCKED_KEY) === "1") {
      memBlocked = true;
      return true;
    }
  } catch {
    // Ignore
  }
  if (readWindowName().blocked) {
    memBlocked = true;
    return true;
  }
  return false;
}

export function storeFallbackSession(token: string, cookieBlocked: boolean): void {
  memToken = token;
  memBlocked = cookieBlocked;
  writeWindowName(token, cookieBlocked);
  if (typeof window !== "undefined") {
    try {
      window.sessionStorage.setItem(TOKEN_KEY, token);
      if (cookieBlocked) window.sessionStorage.setItem(BLOCKED_KEY, "1");
      else window.sessionStorage.removeItem(BLOCKED_KEY);
    } catch {
      // Ignore storage restriction errors
    }
    try {
      window.localStorage.setItem(TOKEN_KEY, token);
      if (cookieBlocked) window.localStorage.setItem(BLOCKED_KEY, "1");
      else window.localStorage.removeItem(BLOCKED_KEY);
    } catch {
      // Ignore storage restriction errors
    }
  }
  notify();
}

export function clearFallbackSession(): void {
  memToken = null;
  memBlocked = false;
  writeWindowName(null, false);
  if (typeof window !== "undefined") {
    try {
      window.sessionStorage.removeItem(TOKEN_KEY);
      window.sessionStorage.removeItem(BLOCKED_KEY);
    } catch {
      // Ignore
    }
    try {
      window.localStorage.removeItem(TOKEN_KEY);
      window.localStorage.removeItem(BLOCKED_KEY);
    } catch {
      // Ignore
    }
  }
  notify();
}

export function withFallbackParam(href: string): string {
  if (typeof window === "undefined") return href;
  const token = getFallbackToken();
  if (!token) return href;
  if (!isCookieBlockedMode()) return href;
  if (!href.startsWith("/") || href.startsWith("//")) return href;
  const url = new URL(href, window.location.origin);
  if (!url.searchParams.has("s")) {
    url.searchParams.set("s", token);
  }
  return `${url.pathname}${url.search}${url.hash}`;
}

export function patchClientSession(): void {
  if (typeof window === "undefined") return;

  try {
    const params = new URLSearchParams(window.location.search);
    const urlToken = params.get("s");
    if (urlToken && urlToken !== memToken) {
      storeFallbackSession(urlToken, true);
    }
  } catch {
    // Ignore
  }

  const w = window as typeof window & { __wonderFetchPatched?: boolean };
  if (!w.__wonderFetchPatched) {
    const originalFetch = window.fetch.bind(window);
    window.fetch = (input: RequestInfo | URL, init?: RequestInit) => {
      const urlStr =
        typeof input === "string"
          ? input
          : input instanceof URL
            ? input.toString()
            : input.url;
      const isLocalApi =
        urlStr.startsWith("/api/") ||
        urlStr.startsWith(`${window.location.origin}/api/`);
      const isProbe = urlStr.includes("cookieOnly=1");
      if (isLocalApi && !isProbe) {
        const token = getFallbackToken();
        if (token) {
          const headers = new Headers(
            init?.headers ?? (input instanceof Request ? input.headers : undefined),
          );
          if (!headers.has(SESSION_HEADER)) {
            headers.set(SESSION_HEADER, token);
          }
          return originalFetch(input, { ...init, credentials: "include", headers });
        }
        return originalFetch(input, { ...init, credentials: "include" });
      }
      return originalFetch(input, init);
    };
    w.__wonderFetchPatched = true;
  }
}

// Run immediately at client module evaluation so even early child effects see patched fetch & URL token.
if (typeof window !== "undefined") {
  patchClientSession();
}

export async function completeClientAuth(target: string, token?: string): Promise<void> {
  const safeTarget = target.startsWith("/") && !target.startsWith("//") ? target : "/play";
  if (token) {
    // Persist immediately before navigating or probing.
    storeFallbackSession(token, true);
  }
  try {
    const probe = await window.fetch("/api/auth?cookieOnly=1", {
      credentials: "include",
      cache: "no-store",
    });
    const probeData = (await probe.json().catch(() => ({}))) as { adult?: { id: string } | null };
    if (probeData.adult) {
      if (token) storeFallbackSession(token, false);
      window.location.assign(safeTarget);
      return;
    }
  } catch {
    // Fall through to token fallback
  }

  if (token) {
    storeFallbackSession(token, true);
    const url = new URL(safeTarget, window.location.origin);
    url.searchParams.set("s", token);
    window.location.assign(`${url.pathname}${url.search}${url.hash}`);
    return;
  }

  const url = new URL(safeTarget, window.location.origin);
  url.searchParams.set("demo", "1");
  window.location.assign(`${url.pathname}${url.search}${url.hash}`);
}

export function SessionBridge() {
  patchClientSession();

  useEffect(() => {
    patchClientSession();
  }, []);

  return null;
}
