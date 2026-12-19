import { redirect } from "next/navigation";
import { PlayClient } from "@/components/PlayClient";
import { getSessionAdult } from "@/lib/auth";
import { loadState } from "@/lib/state";

export const dynamic = "force-dynamic";

export default async function PlayPage() {
  const adult = await getSessionAdult();
  if (!adult) redirect("/signin?next=/play");
  const state = await loadState(adult);
  return <PlayClient initial={state} />;
}
