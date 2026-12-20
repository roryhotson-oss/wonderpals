"use client";

import { AppLink } from "@/components/AppLink";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { ENTITY_LABELS } from "@/lib/manage";
import type { EntityKind } from "@/lib/constants";
import { isCookieBlockedMode, withFallbackParam } from "@/components/SessionBridge";

export function DeleteConfirm({ entity, id, name, warning }: { entity: EntityKind; id: string; name: string; warning: string }) {
  const router = useRouter();
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const label = ENTITY_LABELS[entity];

  async function remove() {
    setLoading(true);
    setError("");
    try {
      const response = await fetch(`/api/manage/${entity}/${id}`, { method: "DELETE" });
      const data = (await response.json()) as { error?: string };
      if (!response.ok) throw new Error(data.error ?? "Could not delete");
      const target = withFallbackParam(`/manage/${entity}`);
      if (isCookieBlockedMode()) {
        window.location.assign(target);
      } else {
        router.push(target);
        router.refresh();
      }
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Could not delete");
      setLoading(false);
    }
  }

  return (
    <main className="mx-auto max-w-xl px-4 py-14 sm:px-6">
      <div className="glass-card p-8 text-center">
        <span className="grid mx-auto h-16 w-16 place-items-center rounded-full bg-red-100 text-3xl">🗑️</span>
        <h1 className="font-display mt-5 text-3xl">Delete {label.singular.toLowerCase()}?</h1>
        <p className="mt-3 muted">You are about to permanently remove <strong className="text-slate-800">{name}</strong>.</p>
        <p className="mt-3 rounded-xl bg-amber-50 px-4 py-3 text-sm font-bold text-amber-800">⚠️ {warning}</p>
        {error && <p className="mt-4 rounded-xl bg-red-50 px-4 py-3 text-sm font-bold text-red-600">{error}</p>}
        <div className="mt-7 flex flex-wrap justify-center gap-3">
          <button className="btn btn-danger" onClick={remove} disabled={loading}>{loading ? "Deleting…" : "Yes, delete it"}</button>
          <AppLink href={`/manage/${entity}`} className="btn btn-outline">Keep it</AppLink>
        </div>
      </div>
    </main>
  );
}
