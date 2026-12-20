import { redirect } from "next/navigation";
import { AiSettings } from "@/components/AiSettings";
import { DashboardClient } from "@/components/DashboardClient";
import { getSessionAdult } from "@/lib/auth";
import { providerStatuses } from "@/lib/ai-providers";
import { loadState } from "@/lib/state";

export const dynamic = "force-dynamic";

export default async function DashboardPage({
  searchParams,
}: {
  searchParams: Promise<{ s?: string; demo?: string }>;
}) {
  const { s, demo } = await searchParams;
  const adult = await getSessionAdult({ tokenFallback: s, allowDemoQuery: demo === "1" });
  if (!adult) redirect("/signin?next=/dashboard");
  const state = await loadState(adult);
  return <DashboardClient initial={state} />;
}
