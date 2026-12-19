import { notFound, redirect } from "next/navigation";
import { ManageForm } from "@/components/ManageForm";
import { getSessionAdult } from "@/lib/auth";
import { isEntity } from "@/lib/manage";
import { loadState } from "@/lib/state";

export const dynamic = "force-dynamic";

export default async function NewItemPage({ params }: { params: Promise<{ entity: string }> }) {
  const { entity } = await params;
  if (!isEntity(entity)) notFound();
  const adult = await getSessionAdult();
  if (!adult) redirect(`/signin?next=/manage/${entity}/new`);
  const state = await loadState(adult);
  return <ManageForm entity={entity} characters={state.characters} />;
}
