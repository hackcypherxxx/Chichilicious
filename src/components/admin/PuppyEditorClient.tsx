"use client";

import * as React from "react";
import * as Tabs from "@radix-ui/react-tabs";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import {
  Save,
  Upload,
  Star,
  Trash2,
  Monitor,
  Smartphone,
  Plus,
  FileText,
  AlertTriangle,
} from "lucide-react";
import { Button } from "@/components/ui/Button";
import { StatusBadge, type PuppyStatus } from "@/components/ui/StatusBadge";
import { EditorialPhoto } from "@/components/ui/EditorialPhoto";
import {
  AiPuppyQuickPost,
  type AiPuppyDraftPayload,
  type AiAnalysisMeta,
} from "@/components/admin/AiPuppyQuickPost";
import { AdminPageReveal, PercentageProgressBar } from "@/components/admin/AdminMotion";
import { uploadSignedCloudinaryImage } from "@/lib/cloudinary/client-upload";
import type { PuppyAiDraftMetadata } from "@/lib/db/schema";
import {
  upsertPuppyAction,
  attachPuppyPhotoAction,
  setPrimaryPuppyPhotoAction,
  deletePuppyPhotoAction,
  addHealthRecordAction,
  savePlacementAction,
} from "@/features/admin/actions";
import type { PuppyDetailDTO } from "@/features/puppies/service";
import type { PublicSiteSettings } from "@/features/site/service";
import {
  computeAgeFromDob,
  computeDobFromWeeks,
  computeWeeksFromDob,
  formatCurrencyCents,
  formatDisplayDate,
} from "@/lib/utils";

interface SimpleParent {
  id: string;
  name: string;
  sex: "male" | "female";
}

interface SimpleLitter {
  id: string;
  name: string;
}

interface PlacementSummary {
  familyName: string;
  familyEmail: string;
  familyPhone: string | null;
  status: "active" | "completed" | "cancelled";
  depositCents: number | null;
  totalFeeCents: number | null;
  contractStatus: "pending" | "sent" | "signed";
  goHomeDate: string | null;
  deliveryMethod: "pickup" | "ground_transport" | "in_cabin_escort" | null;
  notes: string | null;
}

export function PuppyEditorClient({
  initialPuppy,
  siblings = [],
  initialPlacement = null,
  documents = [],
  parents,
  litters,
  settings,
}: {
  initialPuppy: PuppyDetailDTO | null;
  siblings?: { id: string; name: string; status: string }[];
  initialPlacement?: PlacementSummary | null;
  documents?: { id: string; title: string; category: string; isPublic: boolean }[];
  parents: SimpleParent[];
  litters: SimpleLitter[];
  settings: PublicSiteSettings;
}) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const isNew = !initialPuppy;

  // Tab 1 & 3 state
  const [name, setName] = React.useState(initialPuppy?.name || "");
  const [sex, setSex] = React.useState<"male" | "female">(initialPuppy?.sex || "female");
  const [ageWeeks, setAgeWeeks] = React.useState<number>(() =>
    initialPuppy?.dob ? computeWeeksFromDob(initialPuppy.dob) : 10
  );
  const [ageEditedManually, setAgeEditedManually] = React.useState(!isNew);
  const dob = React.useMemo(() => computeDobFromWeeks(ageWeeks), [ageWeeks]);
  const [coatType, setCoatType] = React.useState<"smooth" | "long">(
    initialPuppy?.coatType || "smooth"
  );
  const [coatColor, setCoatColor] = React.useState(initialPuppy?.coatColor || "");
  const [markings, setMarkings] = React.useState(initialPuppy?.markings || "");
  const [currentWeightOz, setCurrentWeightOz] = React.useState(
    initialPuppy?.currentWeightOz?.toString() || ""
  );
  const [minLbs, setMinLbs] = React.useState(
    initialPuppy?.expectedAdultWeightMinLbs?.toString() || ""
  );
  const [maxLbs, setMaxLbs] = React.useState(
    initialPuppy?.expectedAdultWeightMaxLbs?.toString() || ""
  );
  const [personalityNotes, setPersonalityNotes] = React.useState(
    initialPuppy?.personalityNotes || ""
  );
  const [status, setStatus] = React.useState<PuppyStatus>(initialPuppy?.status || "available");
  const [isPublished, setIsPublished] = React.useState(initialPuppy?.isPublished ?? true);
  const [feeEnabled, setFeeEnabled] = React.useState(initialPuppy?.feeEnabled ?? false);
  const [feeDollars, setFeeDollars] = React.useState(
    initialPuppy?.placementFeeCents ? (initialPuppy.placementFeeCents / 100).toString() : ""
  );
  const [depositDollars, setDepositDollars] = React.useState(
    initialPuppy?.depositCents ? (initialPuppy.depositCents / 100).toString() : ""
  );
  const [microchipNumber, setMicrochipNumber] = React.useState(initialPuppy?.microchipNumber || "");
  const [goHomeReadyDate, setGoHomeReadyDate] = React.useState(initialPuppy?.goHomeReadyDate || "");
  const [weightLog, setWeightLog] = React.useState(initialPuppy?.weightLog || []);
  const [newWeightDate, setNewWeightDate] = React.useState(new Date().toISOString().slice(0, 10));
  const [newWeightOz, setNewWeightOz] = React.useState("");

  // Tab 3: Parents & Litter
  const [litterId, setLitterId] = React.useState(initialPuppy?.litterId || "");
  const [sireId, setSireId] = React.useState(initialPuppy?.sire?.id || "");
  const [damId, setDamId] = React.useState(initialPuppy?.dam?.id || "");

  // Tab 2: Photo Upload
  const [photoAlt, setPhotoAlt] = React.useState("");
  const [photoCaption, setPhotoCaption] = React.useState("");
  const [focalX, setFocalX] = React.useState(0.5);
  const [focalY, setFocalY] = React.useState(0.4);
  const [realPhotoConfirmed, setRealPhotoConfirmed] = React.useState(true);
  const [uploadState, setUploadState] = React.useState<{ percent: number; label: string } | null>(
    null
  );
  const [photoError, setPhotoError] = React.useState<string | null>(null);

  // Tab 4: Health Record Form
  const [hrType, setHrType] = React.useState<
    "vaccination" | "deworming" | "vet_check" | "microchip" | "diagnostic" | "other"
  >("vaccination");
  const [hrTitle, setHrTitle] = React.useState("");
  const [hrDate, setHrDate] = React.useState(new Date().toISOString().slice(0, 10));
  const [hrVet, setHrVet] = React.useState("");

  // Tab 6: Placement Details
  const [plFamilyName, setPlFamilyName] = React.useState(initialPlacement?.familyName || "");
  const [plFamilyEmail, setPlFamilyEmail] = React.useState(initialPlacement?.familyEmail || "");
  const [plFamilyPhone, setPlFamilyPhone] = React.useState(initialPlacement?.familyPhone || "");
  const [plStatus, setPlStatus] = React.useState<"active" | "completed" | "cancelled">(
    initialPlacement?.status || "active"
  );
  const [plContract, setPlContract] = React.useState<"pending" | "sent" | "signed">(
    initialPlacement?.contractStatus || "pending"
  );
  const [plGoHome, setPlGoHome] = React.useState(initialPlacement?.goHomeDate || "");
  const [plDelivery, setPlDelivery] = React.useState<
    "pickup" | "ground_transport" | "in_cabin_escort"
  >(initialPlacement?.deliveryMethod || "pickup");
  const [plNotes, setPlNotes] = React.useState(initialPlacement?.notes || "");

  // Tab 7: Preview mode
  const [previewViewport, setPreviewViewport] = React.useState<"desktop" | "mobile">("desktop");

  // AI Quick-Post state
  const [aiDraftMetadata, setAiDraftMetadata] = React.useState<PuppyAiDraftMetadata | null>(null);
  const [pendingAiPhoto, setPendingAiPhoto] = React.useState<{
    file: File;
    altText: string;
    caption: string;
  } | null>(null);
  const [aiApproving, setAiApproving] = React.useState(false);
  const [approveProgress, setApproveProgress] = React.useState<{
    percent: number;
    label: string;
  } | null>(null);

  // Unsaved-changes guard
  const [isDirty, setIsDirty] = React.useState(false);
  const [saving, setSaving] = React.useState(false);
  const [banner, setBanner] = React.useState<{ ok: boolean; text: string } | null>(() =>
    searchParams.get("saved") === "1"
      ? { ok: true, text: "Puppy profile saved and public availability updated." }
      : null
  );

  React.useEffect(() => {
    if (!isDirty) return;
    const handler = (e: BeforeUnloadEvent) => {
      e.preventDefault();
      e.returnValue = "";
    };
    window.addEventListener("beforeunload", handler);
    return () => window.removeEventListener("beforeunload", handler);
  }, [isDirty]);

  const markDirty = () => {
    setIsDirty(true);
    setAiDraftMetadata((prev) => (prev ? { ...prev, editedAfterAi: true } : prev));
  };

  const uploadPhotoForPuppy = React.useCallback(
    async (params: {
      puppyId: string;
      puppySlug: string;
      file: File;
      altText: string;
      caption: string | null;
      focalXVal?: number;
      focalYVal?: number;
      isRealPhoto?: boolean;
      onProgress?: (percent: number, label: string) => void;
    }): Promise<{ ok: boolean; error?: string }> => {
      const uploaded = await uploadSignedCloudinaryImage({
        scopeType: "puppy",
        slug: params.puppySlug,
        file: params.file,
        onProgress: params.onProgress,
      });

      if (!uploaded.ok) {
        return { ok: false, error: uploaded.error };
      }

      params.onProgress?.(94, "Attaching verified portrait to puppy profile...");
      const attach = await attachPuppyPhotoAction({
        puppyId: params.puppyId,
        publicId: uploaded.data.publicId,
        version: uploaded.data.version,
        resourceType: "image",
        deliveryType: uploaded.data.deliveryType,
        width: uploaded.data.width,
        height: uploaded.data.height,
        format: uploaded.data.format,
        bytes: uploaded.data.bytes,
        altText: params.altText,
        caption: params.caption,
        focalX: params.focalXVal ?? 0.5,
        focalY: params.focalYVal ?? 0.4,
        folder: uploaded.data.folder,
        isRealInventoryPhoto: params.isRealPhoto ?? true,
      });
      if (attach.ok) params.onProgress?.(100, "Portrait attached!");
      return attach.ok ? { ok: true } : { ok: false, error: attach.error };
    },
    []
  );

  const handleApplyAiDraft = React.useCallback(
    (payload: {
      draft: AiPuppyDraftPayload;
      meta: AiAnalysisMeta;
      file: File;
      metadata: PuppyAiDraftMetadata;
    }) => {
      const { draft, file, metadata } = payload;
      if (isNew || !name.trim()) {
        setName(draft.suggestedName);
      }
      if (isNew && !ageEditedManually && draft.estimatedAgeWeeks > 0) {
        setAgeWeeks(draft.estimatedAgeWeeks);
      }
      setCoatType(draft.coatType);
      setCoatColor(draft.coatColor);
      setMarkings(draft.markings || "");
      setMinLbs(String(draft.estimatedAdultWeightMinLbs));
      setMaxLbs(String(draft.estimatedAdultWeightMaxLbs));
      setPersonalityNotes(draft.personalityNotes);
      setPhotoAlt(draft.altText);
      setPhotoCaption(draft.photoCaption);
      setAiDraftMetadata(metadata);
      setPendingAiPhoto({ file, altText: draft.altText, caption: draft.photoCaption });
      setIsDirty(true);
    },
    [isNew, name, ageEditedManually]
  );

  const handleSaveBasicAndLineage = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    setSaving(true);
    setBanner(null);

    const feeCents = feeEnabled && feeDollars.trim() ? Math.round(Number(feeDollars) * 100) : null;
    const depCents = depositDollars.trim() ? Math.round(Number(depositDollars) * 100) : null;

    const finalAiMeta = aiDraftMetadata
      ? { ...aiDraftMetadata, approvedAt: new Date().toISOString() }
      : undefined;

    try {
      const res = await upsertPuppyAction({
        id: initialPuppy?.id,
        data: {
          name,
          sex,
          dob,
          ageWeeks,
          coatType,
          coatColor,
          markings: markings || null,
          litterId: litterId || null,
          sireId: sireId || null,
          damId: damId || null,
          currentWeightOz: currentWeightOz ? Number(currentWeightOz) : null,
          expectedAdultWeightMinLbs: minLbs ? Number(minLbs) : null,
          expectedAdultWeightMaxLbs: maxLbs ? Number(maxLbs) : null,
          weightLog,
          personalityNotes: personalityNotes || null,
          status,
          isPublished,
          feeEnabled,
          placementFeeCents: feeCents,
          depositCents: depCents,
          microchipNumber: microchipNumber || null,
          goHomeReadyDate: goHomeReadyDate || null,
          ...(finalAiMeta ? { aiDraftMetadata: finalAiMeta } : {}),
        },
      });

      if (!res.ok) {
        setSaving(false);
        setBanner({ ok: false, text: res.error });
        return;
      }

      let photoWarning: string | null = null;
      if (pendingAiPhoto && res.id && res.slug) {
        const photoRes = await uploadPhotoForPuppy({
          puppyId: res.id,
          puppySlug: res.slug,
          file: pendingAiPhoto.file,
          altText: photoAlt.trim() || pendingAiPhoto.altText,
          caption: photoCaption.trim() || pendingAiPhoto.caption || null,
        });
        if (photoRes.ok) {
          setPendingAiPhoto(null);
        } else {
          photoWarning = photoRes.error || "Puppy saved, but photo upload could not complete.";
        }
      }

      setSaving(false);
      setIsDirty(false);
      setBanner(
        photoWarning
          ? { ok: false, text: `Profile saved, but photo upload failed: ${photoWarning}` }
          : { ok: true, text: "Puppy profile saved and public availability updated." }
      );
      if (isNew && res.id) {
        router.push(`/admin/puppies/${res.id}?saved=1`);
      } else {
        router.refresh();
      }
    } catch (err) {
      setSaving(false);
      setBanner({
        ok: false,
        text:
          err instanceof Error ? err.message : "Unable to save puppy right now. Please try again.",
      });
    }
  };

  const handleAiQuickApprove = async (payload: {
    draft: AiPuppyDraftPayload;
    meta: AiAnalysisMeta;
    file: File;
    metadata: PuppyAiDraftMetadata;
  }) => {
    setAiApproving(true);
    setApproveProgress({ percent: 18, label: "Saving approved puppy listing to Neon..." });
    setBanner(null);

    try {
      const feeCents =
        feeEnabled && feeDollars.trim() ? Math.round(Number(feeDollars) * 100) : null;
      const depCents = depositDollars.trim() ? Math.round(Number(depositDollars) * 100) : null;

      const effectiveName = name.trim() || payload.draft.suggestedName;
      const effectiveColor = coatColor.trim() || payload.draft.coatColor;
      const effectiveWeeks = ageEditedManually ? ageWeeks : payload.draft.estimatedAgeWeeks;
      const effectiveDob = computeDobFromWeeks(effectiveWeeks);

      const res = await upsertPuppyAction({
        id: initialPuppy?.id,
        data: {
          name: effectiveName,
          sex,
          dob: effectiveDob,
          ageWeeks: effectiveWeeks,
          coatType: payload.draft.coatType,
          coatColor: effectiveColor,
          markings: (markings.trim() || payload.draft.markings) ?? null,
          litterId: litterId || null,
          sireId: sireId || null,
          damId: damId || null,
          currentWeightOz: currentWeightOz ? Number(currentWeightOz) : null,
          expectedAdultWeightMinLbs: minLbs
            ? Number(minLbs)
            : payload.draft.estimatedAdultWeightMinLbs,
          expectedAdultWeightMaxLbs: maxLbs
            ? Number(maxLbs)
            : payload.draft.estimatedAdultWeightMaxLbs,
          weightLog,
          personalityNotes: personalityNotes.trim() || payload.draft.personalityNotes,
          status,
          isPublished,
          feeEnabled,
          placementFeeCents: feeCents,
          depositCents: depCents,
          microchipNumber: microchipNumber || null,
          goHomeReadyDate: goHomeReadyDate || null,
          aiDraftMetadata: {
            ...payload.metadata,
            approvedAt: new Date().toISOString(),
          },
        },
      });

      if (!res.ok || !res.id || !res.slug) {
        setBanner({ ok: false, text: res.ok ? "Failed to save puppy." : res.error });
        return;
      }

      const photoRes = await uploadPhotoForPuppy({
        puppyId: res.id,
        puppySlug: res.slug,
        file: payload.file,
        altText: photoAlt.trim() || payload.draft.altText,
        caption: photoCaption.trim() || payload.draft.photoCaption || null,
        onProgress: (pct, label) => {
          const scaled = Math.round(30 + pct * 0.7);
          setApproveProgress({ percent: scaled, label });
        },
      });

      setPendingAiPhoto(null);
      setIsDirty(false);

      if (!photoRes.ok) {
        setBanner({
          ok: false,
          text: `Puppy created, but primary photo upload reported: ${photoRes.error}`,
        });
      } else {
        setApproveProgress({ percent: 100, label: "Puppy listing published!" });
        setBanner({
          ok: true,
          text: "AI draft approved, primary photo uploaded, and puppy listing published!",
        });
      }

      if (isNew) {
        router.push(`/admin/puppies/${res.id}?saved=1`);
      } else {
        router.refresh();
      }
    } catch (err) {
      setBanner({
        ok: false,
        text:
          err instanceof Error
            ? err.message
            : "Unable to publish puppy right now. Please try again.",
      });
    } finally {
      setAiApproving(false);
      window.setTimeout(() => setApproveProgress(null), 600);
    }
  };

  const handleFilesUpload = async (files: File[]) => {
    if (!initialPuppy) {
      setPhotoError("Please save basic puppy details first before uploading photographs.");
      return;
    }
    if (files.length === 0) return;

    const autoAlt = `${name.trim() || initialPuppy.name} — ${coatType === "long" ? "Long Coat" : "Smooth Coat"} ${coatColor.trim() || initialPuppy.coatColor} American Chihuahua puppy portrait`;
    const baseAlt = photoAlt.trim().length >= 5 ? photoAlt.trim() : autoAlt;

    setPhotoError(null);
    const total = files.length;
    const errors: string[] = [];

    try {
      for (let i = 0; i < total; i++) {
        const file = files[i]!;
        const prefix = total > 1 ? `Photo ${i + 1} of ${total}: ` : "";
        setUploadState({
          percent: Math.round((i / total) * 100) + 5,
          label: `${prefix}Preparing signed Cloudinary upload...`,
        });

        const res = await uploadPhotoForPuppy({
          puppyId: initialPuppy.id,
          puppySlug: initialPuppy.slug,
          file,
          altText: total > 1 ? `${baseAlt} (${i + 1})` : baseAlt,
          caption: photoCaption.trim() || null,
          focalXVal: focalX,
          focalYVal: focalY,
          isRealPhoto: realPhotoConfirmed,
          onProgress: (percent, label) => {
            const overall = Math.min(100, Math.round(((i + percent / 100) / total) * 100));
            setUploadState({ percent: overall, label: `${prefix}${label}` });
          },
        });

        if (!res.ok) {
          errors.push(res.error || `Photo ${i + 1} failed.`);
        }
      }

      if (errors.length > 0) {
        setPhotoError(errors.join(" · "));
      } else {
        setPhotoAlt("");
        setPhotoCaption("");
      }
      router.refresh();
    } catch (err) {
      setPhotoError(err instanceof Error ? err.message : "Upload failed.");
    } finally {
      window.setTimeout(() => setUploadState(null), 500);
    }
  };

  const handleAddHealthRecord = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!initialPuppy) return;
    const res = await addHealthRecordAction({
      puppyId: initialPuppy.id,
      recordType: hrType,
      title: hrTitle,
      recordDate: hrDate,
      veterinarian: hrVet || null,
      isPublicSummary: true,
    });
    if (res.ok) {
      setHrTitle("");
      setHrVet("");
      setBanner({ ok: true, text: "Health record logged." });
      router.refresh();
    } else {
      setBanner({ ok: false, text: res.error });
    }
  };

  const handleSavePlacement = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!initialPuppy) return;
    const res = await savePlacementAction({
      puppyId: initialPuppy.id,
      familyName: plFamilyName,
      familyEmail: plFamilyEmail,
      familyPhone: plFamilyPhone || null,
      status: plStatus,
      contractStatus: plContract,
      goHomeDate: plGoHome || null,
      deliveryMethod: plDelivery,
      notes: plNotes || null,
    });
    if (res.ok) {
      setBanner({ ok: true, text: "Placement saved and puppy availability updated." });
      router.refresh();
    } else {
      setBanner({ ok: false, text: res.error });
    }
  };

  const sires = parents.filter((p) => p.sex === "male");
  const dams = parents.filter((p) => p.sex === "female");

  return (
    <AdminPageReveal className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <Link
            href="/admin/puppies"
            className="text-xs font-medium text-burnt-orange-text hover:underline"
          >
            &larr; All Puppies
          </Link>
          <div className="mt-1 flex flex-wrap items-center gap-3">
            <h1 className="font-serif text-3xl font-medium text-ink">
              {isNew ? "New Puppy Profile" : name || initialPuppy.name}
            </h1>
            <StatusBadge status={status} />
            {isDirty ? (
              <span className="inline-flex items-center gap-1 rounded-full bg-warning-surface px-2.5 py-0.5 text-xs font-medium text-warning">
                <AlertTriangle className="h-3.5 w-3.5" aria-hidden="true" />
                Unsaved changes
              </span>
            ) : null}
          </div>
        </div>

        <div className="flex items-center gap-3">
          {!isNew ? (
            <Button asChild variant="outline" size="sm">
              <Link href={`/puppies/${initialPuppy.slug}`} target="_blank">
                View Live Page
              </Link>
            </Button>
          ) : null}
          <Button onClick={() => handleSaveBasicAndLineage()} disabled={saving}>
            <Save className="h-4 w-4" aria-hidden="true" />
            {saving ? "Saving..." : "Save Profile"}
          </Button>
        </div>
      </div>

      {banner ? (
        <div
          role={banner.ok ? "status" : "alert"}
          className={
            banner.ok
              ? "rounded-lg border border-burnt-orange/40 bg-cream-elevated px-4 py-3 text-sm text-ink"
              : "rounded-lg border border-danger/30 bg-danger-surface px-4 py-3 text-sm text-danger"
          }
        >
          {banner.text}
        </div>
      ) : null}

      <AiPuppyQuickPost
        isNew={isNew}
        puppyId={initialPuppy?.id}
        sex={sex}
        ageWeeks={ageWeeks}
        currentWeightOz={currentWeightOz}
        onApplyDraft={handleApplyAiDraft}
        onQuickApprove={handleAiQuickApprove}
        approving={aiApproving}
        approveProgress={approveProgress}
      />

      <Tabs.Root defaultValue="basic" className="grid gap-8 lg:grid-cols-12 lg:items-start">
        <Tabs.List
          aria-label="Puppy editor sections"
          className="flex gap-1.5 overflow-x-auto rounded-[20px] border border-ink/10 bg-white p-2 shadow-[0_10px_28px_-22px_rgba(17,17,17,0.2)] lg:sticky lg:top-24 lg:col-span-3 lg:flex-col"
        >
          {[
            { value: "basic", label: "Basic Info" },
            { value: "photos", label: "Photographs" },
            { value: "lineage", label: "Parents & Litter" },
            { value: "health", label: "Health Records" },
            { value: "documents", label: "Documents" },
            { value: "placement", label: "Placement" },
            { value: "preview", label: "Public Preview" },
          ].map((tab) => (
            <Tabs.Trigger
              key={tab.value}
              value={tab.value}
              className="flex min-h-11 shrink-0 items-center justify-between gap-2 rounded-[4px] px-3.5 text-left text-sm font-medium text-ink/85 transition-colors hover:bg-cream data-[state=active]:bg-ink data-[state=active]:text-cream"
            >
              <span>{tab.label}</span>
            </Tabs.Trigger>
          ))}
        </Tabs.List>

        <div className="lg:col-span-9">
          {/* TAB 1: BASIC INFORMATION */}
          <Tabs.Content value="basic">
            <form
              onSubmit={handleSaveBasicAndLineage}
              className="space-y-6 rounded-xl border border-ink/14 bg-cream-elevated p-6 sm:p-8"
            >
              <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
                <div>
                  <label htmlFor="ed-name" className="block text-sm font-medium text-ink">
                    Puppy Name *
                  </label>
                  <input
                    id="ed-name"
                    required
                    value={name}
                    onChange={(e) => {
                      setName(e.target.value);
                      markDirty();
                    }}
                    className="mt-1.5 min-h-11 w-full rounded-lg border border-ink/28 bg-cream-elevated px-3.5 text-sm text-ink"
                  />
                </div>

                <div>
                  <label htmlFor="ed-sex" className="block text-sm font-medium text-ink">
                    Sex *
                  </label>
                  <select
                    id="ed-sex"
                    value={sex}
                    onChange={(e) => {
                      setSex(e.target.value as "male" | "female");
                      markDirty();
                    }}
                    className="mt-1.5 min-h-11 w-full rounded-lg border border-ink/28 bg-cream-elevated px-3.5 text-sm text-ink"
                  >
                    <option value="female">Female</option>
                    <option value="male">Male</option>
                  </select>
                </div>

                <div>
                  <label htmlFor="ed-age-weeks" className="block text-sm font-medium text-ink">
                    Age (Weeks Old) *
                  </label>
                  <div className="mt-1.5 flex items-center gap-2">
                    <input
                      id="ed-age-weeks"
                      type="number"
                      min={0}
                      max={260}
                      step={1}
                      required
                      value={ageWeeks}
                      onChange={(e) => {
                        const val = Math.max(
                          0,
                          Math.min(260, Math.round(Number(e.target.value) || 0))
                        );
                        setAgeWeeks(val);
                        setAgeEditedManually(true);
                        markDirty();
                      }}
                      className="min-h-11 w-full rounded-lg border border-ink/28 bg-cream-elevated px-3.5 text-sm text-ink tabular-ledger"
                    />
                    <span className="shrink-0 text-xs font-medium text-ink/70">wks</span>
                  </div>
                  <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
                    {[8, 10, 12, 14].map((preset) => (
                      <button
                        key={preset}
                        type="button"
                        onClick={() => {
                          setAgeWeeks(preset);
                          setAgeEditedManually(true);
                          markDirty();
                        }}
                        className={`rounded-full border px-2.5 py-0.5 text-[11px] font-medium transition-colors ${
                          ageWeeks === preset
                            ? "border-ink bg-ink text-cream"
                            : "border-ink/18 bg-white text-ink/75 hover:border-ink"
                        }`}
                      >
                        {preset}w
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <label htmlFor="ed-coat" className="block text-sm font-medium text-ink">
                    Coat Type *
                  </label>
                  <select
                    id="ed-coat"
                    value={coatType}
                    onChange={(e) => {
                      setCoatType(e.target.value as "smooth" | "long");
                      markDirty();
                    }}
                    className="mt-1.5 min-h-11 w-full rounded-lg border border-ink/28 bg-cream-elevated px-3.5 text-sm text-ink"
                  >
                    <option value="smooth">Smooth Coat</option>
                    <option value="long">Long Coat</option>
                  </select>
                </div>

                <div>
                  <label htmlFor="ed-color" className="block text-sm font-medium text-ink">
                    Coat Color *
                  </label>
                  <input
                    id="ed-color"
                    required
                    value={coatColor}
                    onChange={(e) => {
                      setCoatColor(e.target.value);
                      markDirty();
                    }}
                    placeholder="e.g. Warm Cream, Fawn, Chocolate Tan"
                    className="mt-1.5 min-h-11 w-full rounded-lg border border-ink/28 bg-cream-elevated px-3.5 text-sm text-ink"
                  />
                </div>

                <div>
                  <label htmlFor="ed-markings" className="block text-sm font-medium text-ink">
                    Markings
                  </label>
                  <input
                    id="ed-markings"
                    value={markings}
                    onChange={(e) => {
                      setMarkings(e.target.value);
                      markDirty();
                    }}
                    className="mt-1.5 min-h-11 w-full rounded-lg border border-ink/28 bg-cream-elevated px-3.5 text-sm text-ink"
                  />
                </div>

                <div>
                  <label htmlFor="ed-status" className="block text-sm font-medium text-ink">
                    Availability Status *
                  </label>
                  <select
                    id="ed-status"
                    value={status}
                    onChange={(e) => {
                      setStatus(e.target.value as PuppyStatus);
                      markDirty();
                    }}
                    className="mt-1.5 min-h-11 w-full rounded-lg border border-ink/28 bg-cream-elevated px-3.5 text-sm text-ink"
                  >
                    <option value="upcoming">Upcoming</option>
                    <option value="available">Available</option>
                    <option value="reserved">Reserved</option>
                    <option value="placed">Placed</option>
                    <option value="archived">Archived</option>
                  </select>
                </div>

                <div>
                  <label htmlFor="ed-gohome" className="block text-sm font-medium text-ink">
                    Go-Home Ready Date
                  </label>
                  <input
                    id="ed-gohome"
                    type="date"
                    value={goHomeReadyDate}
                    onChange={(e) => {
                      setGoHomeReadyDate(e.target.value);
                      markDirty();
                    }}
                    className="mt-1.5 min-h-11 w-full rounded-lg border border-ink/28 bg-cream-elevated px-3.5 text-sm text-ink"
                  />
                </div>

                <div>
                  <label htmlFor="ed-chip" className="block text-sm font-medium text-ink">
                    Microchip Number
                  </label>
                  <input
                    id="ed-chip"
                    value={microchipNumber}
                    onChange={(e) => {
                      setMicrochipNumber(e.target.value);
                      markDirty();
                    }}
                    className="mt-1.5 min-h-11 w-full rounded-lg border border-ink/28 bg-cream-elevated px-3.5 text-sm text-ink"
                  />
                </div>
              </div>

              {/* Weights */}
              <div className="grid gap-5 border-t border-ink/14 pt-6 sm:grid-cols-3">
                <div>
                  <label htmlFor="ed-wt-oz" className="block text-sm font-medium text-ink">
                    Current Weight (oz)
                  </label>
                  <input
                    id="ed-wt-oz"
                    type="number"
                    step="0.1"
                    value={currentWeightOz}
                    onChange={(e) => {
                      setCurrentWeightOz(e.target.value);
                      markDirty();
                    }}
                    className="mt-1.5 min-h-11 w-full rounded-lg border border-ink/28 bg-cream-elevated px-3.5 text-sm text-ink"
                  />
                </div>
                <div>
                  <label htmlFor="ed-wt-min" className="block text-sm font-medium text-ink">
                    Est. Adult Weight Min (lbs)
                  </label>
                  <input
                    id="ed-wt-min"
                    type="number"
                    step="0.1"
                    value={minLbs}
                    onChange={(e) => {
                      setMinLbs(e.target.value);
                      markDirty();
                    }}
                    className="mt-1.5 min-h-11 w-full rounded-lg border border-ink/28 bg-cream-elevated px-3.5 text-sm text-ink"
                  />
                </div>
                <div>
                  <label htmlFor="ed-wt-max" className="block text-sm font-medium text-ink">
                    Est. Adult Weight Max (lbs)
                  </label>
                  <input
                    id="ed-wt-max"
                    type="number"
                    step="0.1"
                    value={maxLbs}
                    onChange={(e) => {
                      setMaxLbs(e.target.value);
                      markDirty();
                    }}
                    className="mt-1.5 min-h-11 w-full rounded-lg border border-ink/28 bg-cream-elevated px-3.5 text-sm text-ink"
                  />
                </div>
              </div>

              {/* Weight log */}
              <div className="rounded-lg border border-ink/14 bg-cream p-4">
                <p className="text-sm font-medium text-ink">Growth Weight Log</p>
                <div className="mt-3 flex flex-wrap gap-2">
                  <input
                    type="date"
                    value={newWeightDate}
                    onChange={(e) => setNewWeightDate(e.target.value)}
                    className="min-h-10 rounded-lg border border-ink/28 bg-cream-elevated px-3 text-sm"
                  />
                  <input
                    type="number"
                    step="0.1"
                    placeholder="Weight (oz)"
                    value={newWeightOz}
                    onChange={(e) => setNewWeightOz(e.target.value)}
                    className="min-h-10 w-32 rounded-lg border border-ink/28 bg-cream-elevated px-3 text-sm"
                  />
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => {
                      if (!newWeightOz || Number(newWeightOz) <= 0) return;
                      setWeightLog((prev) => [
                        ...prev,
                        { date: newWeightDate, weightOz: Number(newWeightOz) },
                      ]);
                      setNewWeightOz("");
                      markDirty();
                    }}
                  >
                    <Plus className="h-4 w-4" />
                    Add Entry
                  </Button>
                </div>
                {weightLog.length > 0 ? (
                  <ul className="mt-3 space-y-1 text-xs text-ink/85">
                    {weightLog.map((w, i) => (
                      <li key={`${w.date}-${i}`} className="flex items-center justify-between py-1">
                        <span>
                          {w.date}: <strong>{w.weightOz} oz</strong>
                        </span>
                        <button
                          type="button"
                          onClick={() => {
                            setWeightLog((prev) => prev.filter((_, idx) => idx !== i));
                            markDirty();
                          }}
                          className="text-danger hover:underline"
                        >
                          Remove
                        </button>
                      </li>
                    ))}
                  </ul>
                ) : null}
              </div>

              {/* Personality */}
              <div>
                <label htmlFor="ed-notes" className="block text-sm font-medium text-ink">
                  Personality Notes (Avoid &ldquo;teacup&rdquo;, &ldquo;micro&rdquo;, or
                  &ldquo;pocket&rdquo;)
                </label>
                <textarea
                  id="ed-notes"
                  rows={4}
                  value={personalityNotes}
                  onChange={(e) => {
                    setPersonalityNotes(e.target.value);
                    markDirty();
                  }}
                  className="mt-1.5 w-full rounded-lg border border-ink/28 bg-cream-elevated px-3.5 py-2.5 text-sm text-ink"
                />
              </div>

              {/* Visibility & Fee */}
              <div className="grid gap-5 border-t border-ink/14 pt-6 sm:grid-cols-2">
                <div className="space-y-3 rounded-lg border border-ink/14 bg-cream p-4">
                  <label className="flex cursor-pointer items-center gap-3 text-sm font-medium text-ink">
                    <input
                      type="checkbox"
                      checked={isPublished}
                      onChange={(e) => {
                        setIsPublished(e.target.checked);
                        markDirty();
                      }}
                      className="h-4 w-4 accent-burnt-orange"
                    />
                    Published on Public Website
                  </label>
                  <label className="flex cursor-pointer items-center gap-3 text-sm font-medium text-ink">
                    <input
                      type="checkbox"
                      checked={feeEnabled}
                      onChange={(e) => {
                        setFeeEnabled(e.target.checked);
                        markDirty();
                      }}
                      className="h-4 w-4 accent-burnt-orange"
                    />
                    Display Placement Fee Publicly
                  </label>
                </div>

                <div className="grid gap-4 sm:grid-cols-2">
                  <div>
                    <label htmlFor="ed-fee" className="block text-sm font-medium text-ink">
                      Placement Fee ($)
                    </label>
                    <input
                      id="ed-fee"
                      type="number"
                      disabled={!feeEnabled}
                      value={feeDollars}
                      onChange={(e) => {
                        setFeeDollars(e.target.value);
                        markDirty();
                      }}
                      placeholder="e.g. 2800"
                      className="mt-1.5 min-h-11 w-full rounded-lg border border-ink/28 bg-cream-elevated px-3.5 text-sm text-ink disabled:bg-cream-subtle/40"
                    />
                  </div>
                  <div>
                    <label htmlFor="ed-deposit" className="block text-sm font-medium text-ink">
                      Deposit Amount ($)
                    </label>
                    <input
                      id="ed-deposit"
                      type="number"
                      value={depositDollars}
                      onChange={(e) => {
                        setDepositDollars(e.target.value);
                        markDirty();
                      }}
                      placeholder="e.g. 500"
                      className="mt-1.5 min-h-11 w-full rounded-lg border border-ink/28 bg-cream-elevated px-3.5 text-sm text-ink"
                    />
                  </div>
                </div>
              </div>
            </form>
          </Tabs.Content>

          {/* TAB 2: PHOTOGRAPHS */}
          <Tabs.Content value="photos">
            <div className="space-y-6 rounded-xl border border-ink/14 bg-cream-elevated p-6 sm:p-8">
              <div>
                <h2 className="font-serif text-2xl font-medium text-ink">
                  Puppy Photographs (Cloudinary Signed Upload)
                </h2>
                <p className="mt-1 text-sm text-ink/78">
                  EXIF/GPS location metadata is stripped automatically. Duplicate photos across
                  different puppy profiles are blocked.
                </p>
              </div>

              {isNew ? (
                <p className="rounded-lg border border-ink/14 bg-cream p-4 text-sm text-ink">
                  Save the puppy&apos;s Basic Information first to unlock signed photo uploads.
                </p>
              ) : (
                <>
                  <div className="grid gap-4 rounded-xl border border-ink/14 bg-cream p-5 sm:grid-cols-2">
                    <div>
                      <label htmlFor="ph-alt" className="block text-sm font-medium text-ink">
                        Descriptive Alt Text (Auto-generated if left blank)
                      </label>
                      <input
                        id="ph-alt"
                        value={photoAlt}
                        onChange={(e) => setPhotoAlt(e.target.value)}
                        placeholder="e.g. Cream long-coat Chihuahua puppy sitting on natural linen in daylight"
                        className="mt-1.5 min-h-11 w-full rounded-lg border border-ink/28 bg-cream-elevated px-3.5 text-sm"
                      />
                    </div>
                    <div>
                      <label htmlFor="ph-caption" className="block text-sm font-medium text-ink">
                        Optional Caption
                      </label>
                      <input
                        id="ph-caption"
                        value={photoCaption}
                        onChange={(e) => setPhotoCaption(e.target.value)}
                        placeholder="e.g. At 8 weeks old"
                        className="mt-1.5 min-h-11 w-full rounded-lg border border-ink/28 bg-cream-elevated px-3.5 text-sm"
                      />
                    </div>

                    <div>
                      <label htmlFor="ph-fx" className="block text-xs font-medium text-ink">
                        Focal Point X: {Math.round(focalX * 100)}%
                      </label>
                      <input
                        id="ph-fx"
                        type="range"
                        min="0"
                        max="1"
                        step="0.05"
                        value={focalX}
                        onChange={(e) => setFocalX(Number(e.target.value))}
                        className="mt-1 w-full accent-burnt-orange"
                      />
                    </div>
                    <div>
                      <label htmlFor="ph-fy" className="block text-xs font-medium text-ink">
                        Focal Point Y: {Math.round(focalY * 100)}%
                      </label>
                      <input
                        id="ph-fy"
                        type="range"
                        min="0"
                        max="1"
                        step="0.05"
                        value={focalY}
                        onChange={(e) => setFocalY(Number(e.target.value))}
                        className="mt-1 w-full accent-burnt-orange"
                      />
                    </div>

                    <div className="sm:col-span-2">
                      <label className="flex cursor-pointer items-center gap-2.5 text-sm text-ink">
                        <input
                          type="checkbox"
                          checked={realPhotoConfirmed}
                          onChange={(e) => setRealPhotoConfirmed(e.target.checked)}
                          className="h-4 w-4 accent-burnt-orange"
                        />
                        I confirm this is a real photograph of this individual puppy (not stock or
                        AI).
                      </label>
                    </div>

                    <div className="sm:col-span-2">
                      <label
                        htmlFor="ph-file"
                        className="flex cursor-pointer flex-col items-center justify-center rounded-lg border-2 border-dashed border-ink/28 bg-cream-elevated p-6 text-center hover:border-burnt-orange"
                      >
                        <Upload className="h-6 w-6 text-burnt-orange" aria-hidden="true" />
                        <span className="mt-2 text-sm font-medium text-ink">
                          Select one or multiple JPG, PNG, WebP, or AVIF photos (max 10MB each)
                        </span>
                        <input
                          id="ph-file"
                          type="file"
                          multiple
                          accept="image/jpeg,image/png,image/webp,image/avif"
                          className="sr-only"
                          onChange={(e) => {
                            const selected = Array.from(e.target.files ?? []);
                            e.currentTarget.value = "";
                            if (selected.length > 0) void handleFilesUpload(selected);
                          }}
                        />
                      </label>
                      {uploadState ? (
                        <div className="mt-3 rounded-xl border border-burnt-orange/30 bg-white p-3.5">
                          <PercentageProgressBar
                            percent={uploadState.percent}
                            label={uploadState.label}
                          />
                        </div>
                      ) : null}
                      {photoError ? (
                        <p role="alert" className="mt-2 text-sm text-danger">
                          {photoError}
                        </p>
                      ) : null}
                    </div>
                  </div>

                  <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                    {initialPuppy.photos.map((photo) => (
                      <div
                        key={photo.id}
                        className="overflow-hidden rounded-xl border border-ink/14 bg-cream"
                      >
                        <EditorialPhoto
                          publicId={photo.publicId}
                          altText={photo.altText}
                          aspectRatio="4:5"
                          width={480}
                          focalX={photo.focalX}
                          focalY={photo.focalY}
                        />
                        <div className="space-y-2 p-3 text-xs">
                          <p className="line-clamp-2 font-medium text-ink">{photo.altText}</p>
                          <div className="flex items-center justify-between gap-2 pt-1">
                            {photo.isPrimary ? (
                              <span className="inline-flex items-center gap-1 font-medium text-burnt-orange-text">
                                <Star className="h-3.5 w-3.5 fill-burnt-orange" /> Primary
                              </span>
                            ) : (
                              <button
                                type="button"
                                onClick={async () => {
                                  await setPrimaryPuppyPhotoAction({
                                    puppyId: initialPuppy.id,
                                    photoId: photo.id,
                                  });
                                  router.refresh();
                                }}
                                className="text-burnt-orange-text hover:underline"
                              >
                                Set Primary
                              </button>
                            )}
                            <button
                              type="button"
                              onClick={async () => {
                                await deletePuppyPhotoAction({
                                  puppyId: initialPuppy.id,
                                  photoId: photo.id,
                                });
                                router.refresh();
                              }}
                              className="inline-flex items-center gap-1 text-danger hover:underline"
                            >
                              <Trash2 className="h-3.5 w-3.5" /> Remove
                            </button>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </>
              )}
            </div>
          </Tabs.Content>

          {/* TAB 3: PARENTS & LITTER */}
          <Tabs.Content value="lineage">
            <div className="space-y-6 rounded-xl border border-ink/14 bg-cream-elevated p-6 sm:p-8">
              <h2 className="font-serif text-2xl font-medium text-ink">Parents &amp; Litter</h2>
              <div className="grid gap-5 sm:grid-cols-3">
                <div>
                  <label htmlFor="ed-litter" className="block text-sm font-medium text-ink">
                    Assigned Litter
                  </label>
                  <select
                    id="ed-litter"
                    value={litterId}
                    onChange={(e) => {
                      setLitterId(e.target.value);
                      markDirty();
                    }}
                    className="mt-1.5 min-h-11 w-full rounded-lg border border-ink/28 bg-cream-elevated px-3.5 text-sm"
                  >
                    <option value="">Unassigned</option>
                    {litters.map((l) => (
                      <option key={l.id} value={l.id}>
                        {l.name}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label htmlFor="ed-sire" className="block text-sm font-medium text-ink">
                    Sire (Male Parent)
                  </label>
                  <select
                    id="ed-sire"
                    value={sireId}
                    onChange={(e) => {
                      setSireId(e.target.value);
                      markDirty();
                    }}
                    className="mt-1.5 min-h-11 w-full rounded-lg border border-ink/28 bg-cream-elevated px-3.5 text-sm"
                  >
                    <option value="">Not assigned</option>
                    {sires.map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.name}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label htmlFor="ed-dam" className="block text-sm font-medium text-ink">
                    Dam (Female Parent)
                  </label>
                  <select
                    id="ed-dam"
                    value={damId}
                    onChange={(e) => {
                      setDamId(e.target.value);
                      markDirty();
                    }}
                    className="mt-1.5 min-h-11 w-full rounded-lg border border-ink/28 bg-cream-elevated px-3.5 text-sm"
                  >
                    <option value="">Not assigned</option>
                    {dams.map((d) => (
                      <option key={d.id} value={d.id}>
                        {d.name}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="border-t border-ink/14 pt-5">
                <h3 className="font-serif text-lg font-medium text-ink">Littermates / Siblings</h3>
                {siblings.length === 0 ? (
                  <p className="mt-2 text-sm text-ink/72">
                    No other puppies are currently assigned to this litter.
                  </p>
                ) : (
                  <ul className="mt-3 flex flex-wrap gap-2">
                    {siblings.map((s) => (
                      <li key={s.id}>
                        <Link
                          href={`/admin/puppies/${s.id}`}
                          className="inline-flex items-center gap-2 rounded-lg border border-ink/14 bg-cream px-3 py-1.5 text-sm font-medium text-ink hover:border-burnt-orange"
                        >
                          <span>{s.name}</span>
                          <span className="text-xs capitalize text-ink/72">({s.status})</span>
                        </Link>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            </div>
          </Tabs.Content>

          {/* TAB 4: HEALTH RECORDS */}
          <Tabs.Content value="health">
            <div className="space-y-6 rounded-xl border border-ink/14 bg-cream-elevated p-6 sm:p-8">
              <h2 className="font-serif text-2xl font-medium text-ink">
                Veterinary &amp; Health Records
              </h2>
              {isNew ? (
                <p className="text-sm text-ink/78">Save the puppy first to log health records.</p>
              ) : (
                <>
                  <form
                    onSubmit={handleAddHealthRecord}
                    className="grid gap-4 rounded-xl border border-ink/14 bg-cream p-4 sm:grid-cols-4"
                  >
                    <select
                      value={hrType}
                      onChange={(e) => setHrType(e.target.value as typeof hrType)}
                      className="min-h-11 rounded-lg border border-ink/28 bg-cream-elevated px-3 text-sm"
                    >
                      <option value="vaccination">Vaccination</option>
                      <option value="deworming">Deworming</option>
                      <option value="vet_check">Vet Check</option>
                      <option value="microchip">Microchip</option>
                      <option value="diagnostic">Diagnostic Test</option>
                      <option value="other">Other</option>
                    </select>
                    <input
                      required
                      placeholder="Title (e.g. 8-Week DHPP)"
                      value={hrTitle}
                      onChange={(e) => setHrTitle(e.target.value)}
                      className="min-h-11 rounded-lg border border-ink/28 bg-cream-elevated px-3 text-sm"
                    />
                    <input
                      type="date"
                      required
                      value={hrDate}
                      onChange={(e) => setHrDate(e.target.value)}
                      className="min-h-11 rounded-lg border border-ink/28 bg-cream-elevated px-3 text-sm"
                    />
                    <div className="flex gap-2">
                      <input
                        placeholder="Clinic / Vet"
                        value={hrVet}
                        onChange={(e) => setHrVet(e.target.value)}
                        className="min-h-11 w-full rounded-lg border border-ink/28 bg-cream-elevated px-3 text-sm"
                      />
                      <Button type="submit" size="sm">
                        Add
                      </Button>
                    </div>
                  </form>

                  <ul className="divide-y divide-ink/12 text-sm">
                    {initialPuppy.healthRecords.length === 0 ? (
                      <li className="py-4 text-ink/72">No health records logged yet.</li>
                    ) : (
                      initialPuppy.healthRecords.map((rec) => (
                        <li key={rec.id} className="flex items-center justify-between py-3">
                          <div>
                            <p className="font-medium text-ink">{rec.title}</p>
                            <p className="text-xs capitalize text-ink/72">
                              {rec.recordType.replace("_", " ")}
                              {rec.veterinarian ? ` · ${rec.veterinarian}` : ""}
                            </p>
                          </div>
                          <span className="text-xs text-ink/78">
                            {formatDisplayDate(rec.recordDate)}
                          </span>
                        </li>
                      ))
                    )}
                  </ul>
                </>
              )}
            </div>
          </Tabs.Content>

          {/* TAB 5: DOCUMENTS */}
          <Tabs.Content value="documents">
            <div className="space-y-4 rounded-xl border border-ink/14 bg-cream-elevated p-6 sm:p-8">
              <h2 className="font-serif text-2xl font-medium text-ink">
                Private &amp; Public Documents
              </h2>
              <p className="text-sm text-ink/78">
                Private documents (contracts, vet records, AKC registration papers) are stored with
                authenticated Cloudinary delivery and accessible only via short-lived signed URLs
                after server-side authorization.
              </p>
              {documents.length === 0 ? (
                <p className="rounded-lg border border-ink/14 bg-cream p-4 text-sm text-ink/72">
                  No documents attached to this puppy yet.
                </p>
              ) : (
                <ul className="divide-y divide-ink/12 text-sm">
                  {documents.map((doc) => (
                    <li key={doc.id} className="flex items-center justify-between py-3">
                      <div className="flex items-center gap-2.5">
                        <FileText className="h-4 w-4 text-burnt-orange" />
                        <div>
                          <p className="font-medium text-ink">{doc.title}</p>
                          <p className="text-xs capitalize text-ink/72">
                            {doc.category.replace("_", " ")} ·{" "}
                            {doc.isPublic ? "Publicly visible" : "Private (signed URL only)"}
                          </p>
                        </div>
                      </div>
                      <a
                        href={`/api/documents/${doc.id}/download`}
                        className="text-xs font-medium text-burnt-orange-text underline underline-offset-4"
                      >
                        Open Signed URL
                      </a>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </Tabs.Content>

          {/* TAB 6: PLACEMENT DETAILS */}
          <Tabs.Content value="placement">
            <form
              onSubmit={handleSavePlacement}
              className="space-y-5 rounded-xl border border-ink/14 bg-cream-elevated p-6 sm:p-8"
            >
              <div>
                <h2 className="font-serif text-2xl font-medium text-ink">Placement Details</h2>
                <p className="mt-1 text-sm text-ink/78">
                  Saving an active placement automatically sets the puppy to Reserved; saving a
                  completed placement sets the puppy to Placed inside a single transaction.
                </p>
              </div>
              {isNew ? (
                <p className="text-sm text-ink/78">Save the puppy first to assign a family.</p>
              ) : (
                <>
                  <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
                    <div>
                      <label htmlFor="pl-name" className="block text-sm font-medium text-ink">
                        Family Name *
                      </label>
                      <input
                        id="pl-name"
                        required
                        value={plFamilyName}
                        onChange={(e) => setPlFamilyName(e.target.value)}
                        className="mt-1.5 min-h-11 w-full rounded-lg border border-ink/28 bg-cream-elevated px-3.5 text-sm"
                      />
                    </div>
                    <div>
                      <label htmlFor="pl-email" className="block text-sm font-medium text-ink">
                        Family Email *
                      </label>
                      <input
                        id="pl-email"
                        type="email"
                        required
                        value={plFamilyEmail}
                        onChange={(e) => setPlFamilyEmail(e.target.value)}
                        className="mt-1.5 min-h-11 w-full rounded-lg border border-ink/28 bg-cream-elevated px-3.5 text-sm"
                      />
                    </div>
                    <div>
                      <label htmlFor="pl-phone" className="block text-sm font-medium text-ink">
                        Family Phone
                      </label>
                      <input
                        id="pl-phone"
                        value={plFamilyPhone}
                        onChange={(e) => setPlFamilyPhone(e.target.value)}
                        className="mt-1.5 min-h-11 w-full rounded-lg border border-ink/28 bg-cream-elevated px-3.5 text-sm"
                      />
                    </div>
                    <div>
                      <label htmlFor="pl-status" className="block text-sm font-medium text-ink">
                        Placement Status
                      </label>
                      <select
                        id="pl-status"
                        value={plStatus}
                        onChange={(e) => setPlStatus(e.target.value as typeof plStatus)}
                        className="mt-1.5 min-h-11 w-full rounded-lg border border-ink/28 bg-cream-elevated px-3.5 text-sm"
                      >
                        <option value="active">Active (Reserved)</option>
                        <option value="completed">Completed (Placed)</option>
                        <option value="cancelled">Cancelled (Return to Available)</option>
                      </select>
                    </div>
                    <div>
                      <label htmlFor="pl-contract" className="block text-sm font-medium text-ink">
                        Contract Status
                      </label>
                      <select
                        id="pl-contract"
                        value={plContract}
                        onChange={(e) => setPlContract(e.target.value as typeof plContract)}
                        className="mt-1.5 min-h-11 w-full rounded-lg border border-ink/28 bg-cream-elevated px-3.5 text-sm"
                      >
                        <option value="pending">Pending</option>
                        <option value="sent">Sent</option>
                        <option value="signed">Signed</option>
                      </select>
                    </div>
                    <div>
                      <label htmlFor="pl-delivery" className="block text-sm font-medium text-ink">
                        Delivery Method
                      </label>
                      <select
                        id="pl-delivery"
                        value={plDelivery}
                        onChange={(e) => setPlDelivery(e.target.value as typeof plDelivery)}
                        className="mt-1.5 min-h-11 w-full rounded-lg border border-ink/28 bg-cream-elevated px-3.5 text-sm"
                      >
                        <option value="pickup">In-Person Pickup</option>
                        <option value="in_cabin_escort">In-Cabin Flight Escort</option>
                        <option value="ground_transport">Private Ground Transport</option>
                      </select>
                    </div>
                    <div>
                      <label htmlFor="pl-gohome" className="block text-sm font-medium text-ink">
                        Go-Home Date
                      </label>
                      <input
                        id="pl-gohome"
                        type="date"
                        value={plGoHome}
                        onChange={(e) => setPlGoHome(e.target.value)}
                        className="mt-1.5 min-h-11 w-full rounded-lg border border-ink/28 bg-cream-elevated px-3.5 text-sm"
                      />
                    </div>
                  </div>
                  <div>
                    <label htmlFor="pl-notes" className="block text-sm font-medium text-ink">
                      Placement Notes
                    </label>
                    <textarea
                      id="pl-notes"
                      rows={3}
                      value={plNotes}
                      onChange={(e) => setPlNotes(e.target.value)}
                      className="mt-1.5 w-full rounded-lg border border-ink/28 bg-cream-elevated px-3.5 py-2 text-sm"
                    />
                  </div>
                  <Button type="submit">Save Placement</Button>
                </>
              )}
            </form>
          </Tabs.Content>

          {/* TAB 7: PUBLIC PROFILE PREVIEW (Desktop & Mobile Toggle) */}
          <Tabs.Content value="preview">
            <div className="space-y-4 rounded-xl border border-ink/14 bg-cream-elevated p-6">
              <div className="flex flex-wrap items-center justify-between gap-4 border-b border-ink/14 pb-4">
                <div>
                  <h2 className="font-serif text-xl font-medium text-ink">
                    Live Public Profile Preview
                  </h2>
                  <p className="text-xs text-ink/72">
                    Reflects your current edits exactly as visitors will see them.
                  </p>
                </div>
                <div className="inline-flex rounded-lg border border-ink/14 bg-cream p-1">
                  <button
                    type="button"
                    onClick={() => setPreviewViewport("desktop")}
                    className={`inline-flex min-h-9 items-center gap-1.5 rounded-md px-3 text-xs font-medium ${
                      previewViewport === "desktop" ? "bg-ink text-cream" : "text-ink"
                    }`}
                  >
                    <Monitor className="h-3.5 w-3.5" /> Desktop
                  </button>
                  <button
                    type="button"
                    onClick={() => setPreviewViewport("mobile")}
                    className={`inline-flex min-h-9 items-center gap-1.5 rounded-md px-3 text-xs font-medium ${
                      previewViewport === "mobile" ? "bg-ink text-cream" : "text-ink"
                    }`}
                  >
                    <Smartphone className="h-3.5 w-3.5" /> Mobile (390px)
                  </button>
                </div>
              </div>

              <div
                className={
                  previewViewport === "mobile"
                    ? "mx-auto w-[390px] max-w-full rounded-2xl border-4 border-ink/20 bg-cream p-5"
                    : "rounded-xl border border-ink/14 bg-cream p-6 sm:p-8"
                }
              >
                <div
                  className={
                    previewViewport === "mobile"
                      ? "space-y-6"
                      : "grid gap-8 lg:grid-cols-2 lg:items-start"
                  }
                >
                  <div className="overflow-hidden rounded-xl border border-ink/14 bg-cream-elevated">
                    <EditorialPhoto
                      publicId={initialPuppy?.primaryPhoto?.publicId}
                      altText={initialPuppy?.primaryPhoto?.altText || `${name || "Puppy"} preview`}
                      aspectRatio="4:5"
                      width={640}
                    />
                  </div>
                  <div className="space-y-5">
                    <StatusBadge status={status} />
                    <h3 className="font-serif text-3xl font-medium text-ink">
                      {name || "Unnamed Puppy"}
                    </h3>
                    {personalityNotes ? (
                      <p className="text-sm leading-relaxed text-ink/85">{personalityNotes}</p>
                    ) : null}
                    <dl className="grid grid-cols-2 gap-3 rounded-xl border border-ink/14 bg-cream-elevated p-4 text-sm">
                      <div>
                        <dt className="text-xs uppercase text-ink/72">Sex</dt>
                        <dd className="font-medium capitalize">{sex}</dd>
                      </div>
                      <div>
                        <dt className="text-xs uppercase text-ink/72">Age</dt>
                        <dd className="font-medium">{computeAgeFromDob(dob)}</dd>
                      </div>
                      <div>
                        <dt className="text-xs uppercase text-ink/72">Color</dt>
                        <dd className="font-medium">{coatColor || "—"}</dd>
                      </div>
                      <div>
                        <dt className="text-xs uppercase text-ink/72">Coat</dt>
                        <dd className="font-medium">
                          {coatType === "long" ? "Long Coat" : "Smooth Coat"}
                        </dd>
                      </div>
                      {feeEnabled && feeDollars ? (
                        <div className="col-span-2 border-t border-ink/14 pt-2">
                          <dt className="text-xs uppercase text-ink/72">Placement Fee</dt>
                          <dd className="font-medium">
                            {formatCurrencyCents(Math.round(Number(feeDollars) * 100))}
                          </dd>
                        </div>
                      ) : null}
                    </dl>
                    <div className="rounded-xl border border-ink/14 bg-cream-elevated p-4">
                      <span className="inline-flex min-h-11 w-full items-center justify-center rounded-lg bg-ink px-4 text-sm font-medium text-cream">
                        Inquire about {name || "this puppy"}
                      </span>
                      <p className="mt-2 text-xs text-ink/72">{settings.depositTermsSummary}</p>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </Tabs.Content>
        </div>
      </Tabs.Root>
    </AdminPageReveal>
  );
}
