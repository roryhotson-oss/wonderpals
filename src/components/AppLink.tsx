"use client";

import Link from "next/link";
import { useSyncExternalStore, type ComponentProps, type MouseEvent } from "react";
import {
  getFallbackToken,
  isCookieBlockedMode,
  subscribeSession,
  withFallbackParam,
} from "@/components/SessionBridge";

type AppLinkProps = Omit<ComponentProps<typeof Link>, "href"> & {
  href: string;
};

const EMPTY_SNAPSHOT = "";

function getTokenSnapshot(): string {
  if (typeof window === "undefined") return EMPTY_SNAPSHOT;
  return isCookieBlockedMode() ? getFallbackToken() ?? EMPTY_SNAPSHOT : EMPTY_SNAPSHOT;
}

/**
 * Protected-route link that disables Next.js background RSC prefetching (which
 * otherwise caches an unauthenticated redirect to /signin in cookie-blocked
 * iframes) and preserves `?s=<token>` seamlessly across navigations.
 */
export function AppLink({ href, onClick, prefetch = false, ...rest }: AppLinkProps) {
  const token = useSyncExternalStore(subscribeSession, getTokenSnapshot, () => EMPTY_SNAPSHOT);
  const resolvedHref = token ? withFallbackParam(href) : href;

  function handleClick(event: MouseEvent<HTMLAnchorElement>) {
    onClick?.(event);
    if (event.defaultPrevented) return;
    if (isCookieBlockedMode()) {
      const target = withFallbackParam(href);
      if (target !== href) {
        event.preventDefault();
        window.location.assign(target);
      }
    }
  }

  return <Link href={resolvedHref} prefetch={prefetch} onClick={handleClick} {...rest} />;
}
