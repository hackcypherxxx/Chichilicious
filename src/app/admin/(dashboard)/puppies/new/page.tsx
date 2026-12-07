import { Suspense } from "react";
import { requireAdminPageSession } from "@/lib/auth/session";
import { getAdminParents, getAdminLitters } from "@/features/admin/service";
import { getSiteSettings } from "@/features/site/service";
import { PuppyEditorClient } from "@/components/admin/PuppyEditorClient";

export const dynamic = "force-dynamic";

export default async function NewPuppyPage() {
  await requireAdminPageSession();
  const [parents, litters, settings] = await Promise.all([
    getAdminParents(),
    getAdminLitters(),
    getSiteSettings(),
  ]);

  return (
    <Suspense fallback={null}>
      <PuppyEditorClient
        initialPuppy={null}
        parents={parents.map((p) => ({ id: p.id, name: p.name, sex: p.sex }))}
        litters={litters.map((l) => ({ id: l.id, name: l.name }))}
        settings={settings}
      />
    </Suspense>
  );
}
