import { notFound, redirect } from "next/navigation";
import { ManageForm } from "@/components/ManageForm";
import { getSessionAdult } from "@/lib/auth";
import type { Character, Kid, Puzzle } from "@/lib/constants";
import { isEntity } from "@/lib/manage";
import { loadState } from "@/lib/state";

export const dynamic = "force-dynamic";

export default async function EditItemPage({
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
    if (demo === "1") redirect(`/api/auth/demo?next=/manage/${entity}/${id}/edit`);
    redirect(`/signin?next=/manage/${entity}/${id}/edit`);
  }
  const state = await loadState(adult);
  const items: (Kid | Puzzle | Character)[] =
    entity === "kids" ? state.kids : entity === "puzzles" ? state.puzzles : state.characters;
  const item = items.find((entry) => entry.id === id && entry.adultId === adult.id);
  if (!item) notFound();
  return <ManageForm entity={entity} item={item} characters={state.characters} />;
}
