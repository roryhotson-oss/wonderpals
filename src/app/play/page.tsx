import { redirect } from "next/navigation";
import { PlayClient } from "@/components/PlayClient";
import { getSessionAdult } from "@/lib/auth";
import { loadState } from "@/lib/state";

export const dynamic = "force-dynamic";

export default async function PlayPage({
  searchParams,
}: {
  searchParams: Promise<{ s?: string; demo?: string }>;
}) {
  const { s, demo } = await searchParams;
  const adult = await getSessionAdult({ tokenFallback: s });
  if (!adult) {
    if (demo === "1") redirect("/api/auth/demo?next=/play");
    redirect("/signin?next=/play");
  }
  const state = await loadState(adult);
  return <PlayClient initial={state} />;
}
