import { notFound, redirect } from "next/navigation";
import { ManageForm } from "@/components/ManageForm";
import { getSessionAdult } from "@/lib/auth";
import type { Character, Kid, Puzzle } from "@/lib/constants";
import { isEntity } from "@/lib/manage";
import { loadState } from "@/lib/state";

export const dynamic = "force-dynamic";

export default async function EditItemPage({ params }: { params: Promise<{ entity: string; id: string }> }) {
  const { entity, id } = await params;
  if (!isEntity(entity)) notFound();
  const adult = await getSessionAdult();
  if (!adult) redirect(`/signin?next=/manage/${entity}/${id}/edit`);
  const state = await loadState(adult);
  const items: (Kid | Puzzle | Character)[] =
    entity === "kids" ? state.kids : entity === "puzzles" ? state.puzzles : state.characters;
  const item = items.find((entry) => entry.id === id && entry.adultId === adult.id);
  if (!item) notFound();
  return <ManageForm entity={entity} item={item} characters={state.characters} />;
}
