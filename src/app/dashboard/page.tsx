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
  const adult = await getSessionAdult({ tokenFallback: s });
  if (!adult) {
    if (demo === "1") redirect("/api/auth/demo?next=/dashboard");
    redirect("/signin?next=/dashboard");
  }
  const state = await loadState(adult);
  return (
    <>
      <DashboardClient initial={state} />
      <div className="mx-auto max-w-7xl px-4 pb-10 sm:px-6">
        <AiSettings
          initialProviders={providerStatuses()}
          savedProvider={adult.aiProvider ?? null}
          savedModel={adult.aiModel ?? null}
        />
      </div>
    </>
  );
}
