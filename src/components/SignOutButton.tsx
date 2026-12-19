"use client";

import { clearFallbackSession } from "@/components/SessionBridge";

export function SignOutButton() {
  return (
    <button
      type="button"
      className="btn btn-outline btn-sm"
      onClick={async () => {
        try {
          await fetch("/api/auth", { method: "DELETE", credentials: "include" });
        } finally {
          clearFallbackSession();
          window.location.assign("/");
        }
      }}
    >
      Sign out
    </button>
  );
}
