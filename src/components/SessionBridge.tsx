"use client";

import { useEffect } from "react";

const TOKEN_KEY = "wonderpals_fallback_token";
const BLOCKED_KEY = "wonderpals_cookie_blocked";
const SESSION_HEADER = "x-wonderpals-session";

export function getFallbackToken(): string | null {
  try {
    return window.sessionStorage.getItem(TOKEN_KEY);
  } catch {
    return null;
  }
}

export function isCookieBlockedMode(): boolean {
  try {
    return window.sessionStorage.getItem(BLOCKED_KEY) === "1" && Boolean(window.sessionStorage.getItem(TOKEN_KEY));
  } catch {
    return false;
  }
}

export function storeFallbackSession(token: string, cookieBlocked: boolean): void {
  try {
    window.sessionStorage.setItem(TOKEN_KEY, token);
    if (cookieBlocked) {
      window.sessionStorage.setItem(BLOCKED_KEY, "1");
    } else {
      window.sessionStorage.removeItem(BLOCKED_KEY);
    }
  } catch {
    // Ignore storage restriction errors
  }
}

export function clearFallbackSession(): void {
  try {
    window.sessionStorage.removeItem(TOKEN_KEY);
    window.sessionStorage.removeItem(BLOCKED_KEY);
  } catch {
    // Ignore storage restriction errors
  }
}

export function withFallbackParam(href: string): string {
  if (!isCookieBlockedMode()) return href;
  const token = getFallbackToken();
  if (!token) return href;
  if (!href.startsWith("/") || href.startsWith("//")) return href;
  const url = new URL(href, window.location.origin);
  if (!url.searchParams.has("s")) {
    url.searchParams.set("s", token);
  }
  return `${url.pathname}${url.search}${url.hash}`;
}

export async function completeClientAuth(target: string, token?: string): Promise<void> {
  const safeTarget = target.startsWith("/") && !target.startsWith("//") ? target : "/play";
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

const PROTECTED_PREFIXES = ["/play", "/dashboard", "/manage"];

export function SessionBridge() {
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const urlToken = params.get("s");
    if (urlToken) {
      storeFallbackSession(urlToken, true);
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

    function onClick(event: MouseEvent) {
      if (!isCookieBlockedMode()) return;
      const token = getFallbackToken();
      if (!token) return;
      const target = event.target as HTMLElement | null;
      const anchor = target?.closest("a[href]") as HTMLAnchorElement | null;
      if (!anchor || anchor.target === "_blank") return;
      const href = anchor.getAttribute("href");
      if (!href || !href.startsWith("/") || href.startsWith("//")) return;
      if (!PROTECTED_PREFIXES.some((prefix) => href === prefix || href.startsWith(`${prefix}/`) || href.startsWith(`${prefix}?`))) {
        return;
      }
      const nextUrl = new URL(href, window.location.origin);
      if (nextUrl.searchParams.get("s") === token) return;
      nextUrl.searchParams.set("s", token);
      event.preventDefault();
      window.location.assign(`${nextUrl.pathname}${nextUrl.search}${nextUrl.hash}`);
    }

    document.addEventListener("click", onClick, true);
    return () => {
      document.removeEventListener("click", onClick, true);
    };
  }, []);

  return null;
}
