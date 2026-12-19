import { notFound, redirect } from "next/navigation";
import { ManageList } from "@/components/ManageList";
import { getSessionAdult } from "@/lib/auth";
import type { Character, Kid, Puzzle } from "@/lib/constants";
import { isEntity } from "@/lib/manage";
import { loadState } from "@/lib/state";

export const dynamic = "force-dynamic";

export default async function ManagePage({ params }: { params: Promise<{ entity: string }> }) {
  const { entity } = await params;
  if (!isEntity(entity)) notFound();
  const adult = await getSessionAdult();
  if (!adult) redirect(`/signin?next=/manage/${entity}`);
  const state = await loadState(adult);
  const items: (Kid | Puzzle | Character)[] =
    entity === "kids" ? state.kids : entity === "puzzles" ? state.puzzles : state.characters;
  return <ManageList entity={entity} items={items} adultId={adult.id} />;
}
