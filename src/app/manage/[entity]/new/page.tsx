import { notFound, redirect } from "next/navigation";
import { ManageForm } from "@/components/ManageForm";
import { getSessionAdult } from "@/lib/auth";
import { isEntity } from "@/lib/manage";
import { loadState } from "@/lib/state";

export const dynamic = "force-dynamic";

export default async function NewItemPage({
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
    if (demo === "1") redirect(`/api/auth/demo?next=/manage/${entity}/new`);
    redirect(`/signin?next=/manage/${entity}/new`);
  }
  const state = await loadState(adult);
  return <ManageForm entity={entity} characters={state.characters} />;
}
