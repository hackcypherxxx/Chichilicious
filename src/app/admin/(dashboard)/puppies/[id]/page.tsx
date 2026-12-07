import { Suspense } from "react";
import { notFound } from "next/navigation";
import { requireAdminPageSession } from "@/lib/auth/session";
import { getAdminPuppyEditorData } from "@/features/admin/service";
import { PuppyEditorClient } from "@/components/admin/PuppyEditorClient";

export const dynamic = "force-dynamic";

export default async function EditPuppyPage({ params }: { params: Promise<{ id: string }> }) {
  await requireAdminPageSession();
  const { id } = await params;
  const data = await getAdminPuppyEditorData(id);
  if (!data || !data.puppy) notFound();

  return (
    <Suspense fallback={null}>
      <PuppyEditorClient
        initialPuppy={data.puppy}
        siblings={data.siblings}
        initialPlacement={data.placement}
        documents={data.documents}
        parents={data.parents.map((p) => ({ id: p.id, name: p.name, sex: p.sex }))}
        litters={data.litters.map((l) => ({ id: l.id, name: l.name }))}
        settings={data.settings}
      />
    </Suspense>
  );
}
