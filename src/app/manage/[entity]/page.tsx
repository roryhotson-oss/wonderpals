import { notFound, redirect } from "next/navigation";
import { ManageList } from "@/components/ManageList";
import { getSessionAdult } from "@/lib/auth";
import type { Character, Kid, Puzzle } from "@/lib/constants";
import { isEntity } from "@/lib/manage";
import { loadState } from "@/lib/state";

export const dynamic = "force-dynamic";

export default async function ManagePage({
  params,
  searchParams,
}: {
  params: Promise<{ entity: string }>;
  searchParams: Promise<{ s?: string; demo?: string }>;
}) {
  const [{ entity }, { s, demo }] = await Promise.all([params, searchParams]);
  if (!isEntity(entity)) notFound();
  const adult = await getSessionAdult({ tokenFallback: s });
  if (!adult) {
    if (demo === "1") redirect(`/api/auth/demo?next=/manage/${entity}`);
    redirect(`/signin?next=/manage/${entity}`);
  }
  const state = await loadState(adult);
  const items: (Kid | Puzzle | Character)[] =
    entity === "kids" ? state.kids : entity === "puzzles" ? state.puzzles : state.characters;
  return <ManageList entity={entity} items={items} adultId={adult.id} />;
}
