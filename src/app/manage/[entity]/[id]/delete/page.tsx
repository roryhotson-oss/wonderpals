import { notFound, redirect } from "next/navigation";
import { DeleteConfirm } from "@/components/DeleteConfirm";
import { getSessionAdult } from "@/lib/auth";
import type { Character, Kid, Puzzle } from "@/lib/constants";
import { isEntity } from "@/lib/manage";
import { loadState } from "@/lib/state";

export const dynamic = "force-dynamic";

export default async function DeleteItemPage({
  params,
  searchParams,
}: {
  params: Promise<{ entity: string; id: string }>;
  searchParams: Promise<{ s?: string; demo?: string }>;
}) {
  const [{ entity, id }, { s, demo }] = await Promise.all([params, searchParams]);
  if (!isEntity(entity)) notFound();
  const adult = await getSessionAdult({ tokenFallback: s });
  if (!adult) {
    if (demo === "1") redirect(`/api/auth/demo?next=/manage/${entity}/${id}/delete`);
    redirect(`/signin?next=/manage/${entity}/${id}/delete`);
  }
  const state = await loadState(adult);
  const items: (Kid | Puzzle | Character)[] =
    entity === "kids" ? state.kids : entity === "puzzles" ? state.puzzles : state.characters;
  const item = items.find((entry) => entry.id === id && entry.adultId === adult.id);
  if (!item) notFound();
  const name = "name" in item ? item.name : "title" in item ? item.title : "this item";
  const warning =
    entity === "kids"
      ? "This also removes the child's stored chat messages and puzzle progress."
      : entity === "puzzles"
        ? "Stored attempts at this puzzle will also be removed."
        : "Profiles using this character will fall back to a default pal.";
  return <DeleteConfirm entity={entity} id={id} name={name} warning={warning} />;
}
