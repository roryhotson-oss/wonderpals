import { redirect } from "next/navigation";
import { DashboardClient } from "@/components/DashboardClient";
import { getSessionAdult } from "@/lib/auth";
import { loadState } from "@/lib/state";

export const dynamic = "force-dynamic";

export default async function DashboardPage() {
  const adult = await getSessionAdult();
  if (!adult) redirect("/signin?next=/dashboard");
  const state = await loadState(adult);
  return <DashboardClient initial={state} />;
}
