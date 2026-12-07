"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import {
  AlertTriangle,
  Calendar,
  Camera,
  Check,
  CheckCircle2,
  Pencil,
  Save,
  Sparkles,
  Trash2,
  Upload,
  Wand2,
  X,
} from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import { Button } from "@/components/ui/Button";
import { EditorialPhoto } from "@/components/ui/EditorialPhoto";
import { AdminPageReveal, PercentageProgressBar } from "@/components/admin/AdminMotion";
import {
  attachLitterPhotoAction,
  createLitterAction,
  deleteLitterAction,
  deleteLitterPhotoAction,
  updateLitterAction,
} from "@/features/admin/actions";
import { uploadSignedCloudinaryImage } from "@/lib/cloudinary/client-upload";
import { APPLE_EASE } from "@/lib/motion";
import { cn, formatShortDate } from "@/lib/utils";

interface AdminLitterItem {
  id: string;
  slug: string;
  name: string;
  status: string;
  sireId: string | null;
  damId: string | null;
  sireName: string | null;
  damName: string | null;
  expectedWhelpDate: string | null;
  expectedGoHomeDate: string | null;
  expectedCoatTypes: string | null;
  expectedColors: string | null;
  waitlistOpen: boolean;
  isPublished: boolean;
  notes: string | null;
  puppyCount: number;
  primaryPhoto: {
    id: string;
    publicId: string;
    altText: string;
    focalX: number;
    focalY: number;
  } | null;
}

interface AiLitterDraft {
  isChihuahuaLitter: boolean;
  confidence: "high" | "medium" | "low";
  suggestedLitterName: string;
  suggestedStatus: "planned" | "expecting" | "born";
  expectedCoatTypes: string;
  expectedColors: string;
  notes: string;
  altText: string;
  photoQualityNote: string;
  breederChecklist: string[];
}

export function AdminLittersStudio({
  litters,
  sires,
  dams,
}: {
  litters: AdminLitterItem[];
  sires: { id: string; name: string }[];
  dams: { id: string; name: string }[];
}) {
  const router = useRouter();

  // New litter form fields
  const [name, setName] = React.useState("");
  const [sireId, setSireId] = React.useState("");
  const [damId, setDamId] = React.useState("");
  const [status, setStatus] = React.useState<"planned" | "expecting" | "born">("planned");
  const [expectedWhelpDate, setExpectedWhelpDate] = React.useState("");
  const [expectedGoHomeDate, setExpectedGoHomeDate] = React.useState("");
  const [expectedCoatTypes, setExpectedCoatTypes] = React.useState("");
  const [expectedColors, setExpectedColors] = React.useState("");
  const [notes, setNotes] = React.useState("");
  const [altText, setAltText] = React.useState("");
  const [waitlistOpen, setWaitlistOpen] = React.useState(true);

  // Photo + AI analysis state
  const [selectedFile, setSelectedFile] = React.useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = React.useState<string | null>(null);
  const [isDragging, setIsDragging] = React.useState(false);
  const [analyzing, setAnalyzing] = React.useState(false);
  const [aiProgress, setAiProgress] = React.useState(0);
  const [aiDraft, setAiDraft] = React.useState<AiLitterDraft | null>(null);
  const [aiMeta, setAiMeta] = React.useState<{ model: string; latencyMs: number } | null>(null);
  const [aiError, setAiError] = React.useState<string | null>(null);

  // Save/upload state
  const [saving, setSaving] = React.useState(false);
  const [saveProgress, setSaveProgress] = React.useState<{ percent: number; label: string } | null>(
    null
  );
  const [banner, setBanner] = React.useState<{ ok: boolean; text: string } | null>(null);

  // Per-card photo upload state
  const [cardProgress, setCardProgress] = React.useState<
    Record<string, { percent: number; label: string } | null>
  >({});
  const [cardError, setCardError] = React.useState<Record<string, string | null>>({});
  const [cardNotice, setCardNotice] = React.useState<Record<string, string | null>>({});

  // Inline Edit & Delete state for existing litters
  const [editingLitterId, setEditingLitterId] = React.useState<string | null>(null);
  const [editDraft, setEditDraft] = React.useState<{
    name: string;
    sireId: string;
    damId: string;
    status: "planned" | "expecting" | "born" | "placed" | "archived";
    expectedWhelpDate: string;
    expectedGoHomeDate: string;
    expectedCoatTypes: string;
    expectedColors: string;
    notes: string;
    waitlistOpen: boolean;
    isPublished: boolean;
  } | null>(null);
  const [updatingId, setUpdatingId] = React.useState<string | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = React.useState<string | null>(null);
  const [deletingId, setDeletingId] = React.useState<string | null>(null);

  const startEditingLitter = (l: AdminLitterItem) => {
    setConfirmDeleteId(null);
    setCardError((prev) => ({ ...prev, [l.id]: null }));
    setCardNotice((prev) => ({ ...prev, [l.id]: null }));
    setEditingLitterId(l.id);
    const validStatus =
      l.status === "planned" ||
      l.status === "expecting" ||
      l.status === "born" ||
      l.status === "placed" ||
      l.status === "archived"
        ? l.status
        : "planned";
    setEditDraft({
      name: l.name,
      sireId: l.sireId || "",
      damId: l.damId || "",
      status: validStatus,
      expectedWhelpDate: l.expectedWhelpDate || "",
      expectedGoHomeDate: l.expectedGoHomeDate || "",
      expectedCoatTypes: l.expectedCoatTypes || "",
      expectedColors: l.expectedColors || "",
      notes: l.notes || "",
      waitlistOpen: l.waitlistOpen,
      isPublished: l.isPublished,
    });
  };

  const handleUpdateLitter = async (e: React.FormEvent, litterId: string) => {
    e.preventDefault();
    if (!editDraft) return;
    setUpdatingId(litterId);
    setCardError((prev) => ({ ...prev, [litterId]: null }));
    try {
      const res = await updateLitterAction({
        id: litterId,
        data: {
          name: editDraft.name.trim(),
          sireId: editDraft.sireId || null,
          damId: editDraft.damId || null,
          status: editDraft.status,
          expectedWhelpDate: editDraft.expectedWhelpDate || null,
          expectedGoHomeDate: editDraft.expectedGoHomeDate || null,
          expectedCoatTypes: editDraft.expectedCoatTypes.trim() || null,
          expectedColors: editDraft.expectedColors.trim() || null,
          waitlistOpen: editDraft.waitlistOpen,
          notes: editDraft.notes.trim() || null,
          isPublished: editDraft.isPublished,
        },
      });
      if (!res.ok) {
        setCardError((prev) => ({ ...prev, [litterId]: res.error }));
        return;
      }
      setEditingLitterId(null);
      setEditDraft(null);
      setCardNotice((prev) => ({
        ...prev,
        [litterId]: "Upcoming litter updated and synced live.",
      }));
      router.refresh();
    } finally {
      setUpdatingId(null);
    }
  };

  const handleDeleteLitter = async (litterId: string) => {
    setDeletingId(litterId);
    setCardError((prev) => ({ ...prev, [litterId]: null }));
    try {
      const res = await deleteLitterAction(litterId);
      if (!res.ok) {
        setCardError((prev) => ({ ...prev, [litterId]: res.error }));
        return;
      }
      setConfirmDeleteId(null);
      if (editingLitterId === litterId) {
        setEditingLitterId(null);
        setEditDraft(null);
      }
      router.refresh();
    } finally {
      setDeletingId(null);
    }
  };

  React.useEffect(() => {
    return () => {
      if (previewUrl) URL.revokeObjectURL(previewUrl);
    };
  }, [previewUrl]);

  const handlePickFile = (file: File) => {
    if (previewUrl) URL.revokeObjectURL(previewUrl);
    setSelectedFile(file);
    setPreviewUrl(URL.createObjectURL(file));
    setAiDraft(null);
    setAiMeta(null);
    setAiError(null);
  };

  const handleAnalyzeWithAi = async () => {
    if (!selectedFile) {
      setAiError("Drop or select a small puppy or litter photo first so Gemini AI can analyze it.");
      return;
    }

    setAnalyzing(true);
    setAiError(null);
    setAiProgress(18);

    const progressTimer = window.setInterval(() => {
      setAiProgress((prev) =>
        prev < 84 ? prev + Math.max(2, Math.round((88 - prev) * 0.2)) : prev
      );
    }, 260);

    try {
      const form = new FormData();
      form.append("file", selectedFile);
      form.append("status", status);
      const sireName = sires.find((s) => s.id === sireId)?.name;
      const damName = dams.find((d) => d.id === damId)?.name;
      if (sireName) form.append("sireName", sireName);
      if (damName) form.append("damName", damName);

      const res = await fetch("/api/admin/litters/ai-analyze", {
        method: "POST",
        body: form,
      });
      const json = (await res.json()) as {
        ok?: boolean;
        draft?: AiLitterDraft;
        meta?: { model: string; latencyMs: number };
        error?: string;
      };

      if (!res.ok || !json.ok || !json.draft) {
        setAiError(json.error || "Unable to analyze this photograph.");
        return;
      }

      setAiProgress(100);
      setAiDraft(json.draft);
      setAiMeta(json.meta ?? null);

      if (!name.trim()) setName(json.draft.suggestedLitterName);
      setStatus(json.draft.suggestedStatus);
      setExpectedCoatTypes(json.draft.expectedCoatTypes);
      setExpectedColors(json.draft.expectedColors);
      setNotes(json.draft.notes);
      setAltText(json.draft.altText);
    } catch {
      setAiError("Network error contacting Gemini AI. Please try again.");
    } finally {
      window.clearInterval(progressTimer);
      setAnalyzing(false);
      window.setTimeout(() => setAiProgress(0), 500);
    }
  };

  const handleCreateLitter = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    const effectiveName = name.trim() || aiDraft?.suggestedLitterName || "";
    if (!effectiveName) {
      setBanner({
        ok: false,
        text: "Please enter a Litter Name (or analyze a photo with AI first).",
      });
      return;
    }

    setSaving(true);
    setBanner(null);
    setSaveProgress({ percent: 18, label: "Publishing upcoming litter..." });

    try {
      const created = await createLitterAction({
        name: effectiveName,
        sireId: sireId || null,
        damId: damId || null,
        status,
        expectedWhelpDate: expectedWhelpDate || null,
        expectedGoHomeDate: expectedGoHomeDate || null,
        expectedCoatTypes: expectedCoatTypes.trim() || null,
        expectedColors: expectedColors.trim() || null,
        waitlistOpen,
        notes: notes.trim() || null,
        isPublished: true,
      });

      if (!created.ok || !created.id) {
        setBanner({
          ok: false,
          text: created.ok ? "Failed to create litter." : created.error,
        });
        return;
      }

      let photoNotice: string | null = null;
      if (selectedFile) {
        const uploaded = await uploadSignedCloudinaryImage({
          scopeType: "litter",
          slug: created.slug || effectiveName.toLowerCase(),
          file: selectedFile,
          onProgress: (pct, label) => {
            setSaveProgress({ percent: Math.round(25 + pct * 0.65), label });
          },
        });

        if (uploaded.ok) {
          setSaveProgress({ percent: 94, label: "Attaching litter portrait..." });
          const defaultAlt = `${effectiveName} — ${expectedColors.trim() || "American Chihuahua"} upcoming litter puppy portrait`;
          const attach = await attachLitterPhotoAction({
            litterId: created.id,
            publicId: uploaded.data.publicId,
            version: uploaded.data.version,
            resourceType: "image",
            deliveryType: uploaded.data.deliveryType,
            width: uploaded.data.width,
            height: uploaded.data.height,
            format: uploaded.data.format,
            bytes: uploaded.data.bytes,
            altText: altText.trim().length >= 5 ? altText.trim() : defaultAlt,
            focalX: 0.5,
            focalY: 0.45,
            folder: uploaded.data.folder,
            isRealInventoryPhoto: true,
          });
          if (!attach.ok) photoNotice = attach.error;
        } else {
          photoNotice = uploaded.error;
        }
      }

      setSaveProgress({ percent: 100, label: "Upcoming litter published!" });

      setName("");
      setSireId("");
      setDamId("");
      setExpectedWhelpDate("");
      setExpectedGoHomeDate("");
      setExpectedCoatTypes("");
      setExpectedColors("");
      setNotes("");
      setAltText("");
      if (previewUrl) URL.revokeObjectURL(previewUrl);
      setPreviewUrl(null);
      setSelectedFile(null);
      setAiDraft(null);
      setAiMeta(null);

      setBanner(
        photoNotice
          ? {
              ok: false,
              text: `${effectiveName} was published, but photo upload reported: ${photoNotice}`,
            }
          : {
              ok: true,
              text: selectedFile
                ? `${effectiveName} and puppy photo published to Upcoming Litters!`
                : `${effectiveName} published to Upcoming Litters.`,
            }
      );
      router.refresh();
    } catch (err) {
      setBanner({
        ok: false,
        text: err instanceof Error ? err.message : "Unable to save litter right now.",
      });
    } finally {
      setSaving(false);
      window.setTimeout(() => setSaveProgress(null), 600);
    }
  };

  const handleCardPhotoUpload = async (litter: AdminLitterItem, file: File) => {
    setCardError((prev) => ({ ...prev, [litter.id]: null }));
    setCardProgress((prev) => ({
      ...prev,
      [litter.id]: { percent: 12, label: "Preparing signed Cloudinary upload..." },
    }));

    try {
      const uploaded = await uploadSignedCloudinaryImage({
        scopeType: "litter",
        slug: litter.slug,
        file,
        onProgress: (percent, label) => {
          setCardProgress((prev) => ({ ...prev, [litter.id]: { percent, label } }));
        },
      });

      if (!uploaded.ok) {
        setCardError((prev) => ({ ...prev, [litter.id]: uploaded.error }));
        return;
      }

      setCardProgress((prev) => ({
        ...prev,
        [litter.id]: { percent: 94, label: "Attaching litter photo..." },
      }));

      const autoAlt = `${litter.name} — ${litter.expectedColors || "American Chihuahua"} upcoming litter portrait`;
      const attach = await attachLitterPhotoAction({
        litterId: litter.id,
        publicId: uploaded.data.publicId,
        version: uploaded.data.version,
        resourceType: "image",
        deliveryType: uploaded.data.deliveryType,
        width: uploaded.data.width,
        height: uploaded.data.height,
        format: uploaded.data.format,
        bytes: uploaded.data.bytes,
        altText: autoAlt,
        focalX: 0.5,
        focalY: 0.45,
        folder: uploaded.data.folder,
        isRealInventoryPhoto: true,
      });

      if (!attach.ok) {
        setCardError((prev) => ({ ...prev, [litter.id]: attach.error }));
        return;
      }

      setCardProgress((prev) => ({
        ...prev,
        [litter.id]: { percent: 100, label: "Litter photo updated!" },
      }));
      router.refresh();
    } finally {
      window.setTimeout(() => {
        setCardProgress((prev) => ({ ...prev, [litter.id]: null }));
      }, 650);
    }
  };

  const handleRemoveCardPhoto = async (litterId: string) => {
    setCardError((prev) => ({ ...prev, [litterId]: null }));
    await deleteLitterPhotoAction(litterId);
    router.refresh();
  };

  return (
    <AdminPageReveal className="space-y-8">
      <div className="flex flex-col gap-3 border-b border-ink/14 pb-6 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="kicker text-burnt-orange-text">Nursery Calendar · AI Assisted</p>
          <h1 className="mt-1.5 font-serif text-3xl font-normal text-ink sm:text-4xl">
            Upcoming <span className="italic font-light">Litters</span>
          </h1>
          <p className="mt-1 text-sm text-ink/75">
            Drop a small puppy or pairing photo for instant Gemini AI auto-fill, manage expected
            arrival &amp; go-home dates, and showcase litters on your public Upcoming Litters page.
          </p>
        </div>
        <span className="inline-flex w-fit items-center gap-1.5 rounded-full border border-ink/14 bg-cream-elevated px-3.5 py-1.5 text-xs font-medium text-ink">
          <Calendar className="h-3.5 w-3.5 text-burnt-orange" aria-hidden="true" />
          {litters.length} {litters.length === 1 ? "Litter" : "Litters"}
        </span>
      </div>

      {/* Create Upcoming Litter with Photo + AI Quick-Fill */}
      <section className="overflow-hidden rounded-[22px] border border-ink/14 bg-cream-elevated shadow-[0_20px_50px_-34px_rgba(17,17,17,0.22)]">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-ink/10 bg-white/70 px-6 py-4">
          <div className="flex items-center gap-2.5">
            <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-burnt-orange/12 text-burnt-orange">
              <Wand2 className="h-4 w-4" aria-hidden="true" />
            </span>
            <div>
              <h2 className="font-serif text-xl font-medium text-ink">
                Post Upcoming Litter with Small Puppy Photo &amp; AI
              </h2>
              <p className="text-xs text-ink/65">
                Upload a small puppy or litter photo → Gemini AI fills coats, colors &amp; nursery
                notes → edit or publish in one click.
              </p>
            </div>
          </div>
          {aiMeta ? (
            <span className="rounded-full border border-burnt-orange/25 bg-burnt-orange/8 px-3 py-1 text-[11px] font-medium text-burnt-orange-text tabular-ledger">
              {aiMeta.model} · {(aiMeta.latencyMs / 1000).toFixed(1)}s
            </span>
          ) : null}
        </div>

        <form onSubmit={handleCreateLitter} className="grid gap-6 p-6 lg:grid-cols-12">
          {/* Left: Photo Dropzone & AI Trigger */}
          <div className="space-y-4 lg:col-span-5">
            <div className="grid grid-cols-3 gap-1.5 rounded-xl border border-ink/12 bg-cream p-1">
              {(
                [
                  { val: "planned", label: "Planned" },
                  { val: "expecting", label: "Expecting" },
                  { val: "born", label: "Born" },
                ] as const
              ).map((opt) => (
                <button
                  key={opt.val}
                  type="button"
                  onClick={() => setStatus(opt.val)}
                  className={cn(
                    "min-h-9 rounded-lg text-xs font-medium transition-all",
                    status === opt.val
                      ? "bg-ink text-cream shadow-xs"
                      : "text-ink/72 hover:text-ink"
                  )}
                >
                  {opt.label}
                </button>
              ))}
            </div>

            <label
              htmlFor="new-litter-photo"
              onDragOver={(e) => {
                e.preventDefault();
                setIsDragging(true);
              }}
              onDragLeave={() => setIsDragging(false)}
              onDrop={(e) => {
                e.preventDefault();
                setIsDragging(false);
                const file = e.dataTransfer.files?.[0];
                if (file) handlePickFile(file);
              }}
              className={cn(
                "relative flex min-h-[235px] cursor-pointer flex-col items-center justify-center overflow-hidden rounded-2xl border-2 border-dashed transition-all",
                isDragging
                  ? "border-burnt-orange bg-burnt-orange/8"
                  : "border-ink/22 bg-cream/70 hover:border-burnt-orange/70"
              )}
            >
              {previewUrl ? (
                <>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={previewUrl}
                    alt="Selected upcoming litter preview"
                    className="h-60 w-full object-cover"
                  />
                  <span className="glass-ink absolute right-3 bottom-3 inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-[11px] font-medium text-cream">
                    <Camera className="h-3 w-3" aria-hidden="true" />
                    Change Photo
                  </span>
                </>
              ) : (
                <div className="px-6 py-8 text-center">
                  <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-burnt-orange/12 text-burnt-orange">
                    <Upload className="h-5 w-5" aria-hidden="true" />
                  </div>
                  <p className="mt-3 text-sm font-medium text-ink">
                    Drop a small puppy or litter photo here
                  </p>
                  <p className="mt-1 text-xs text-ink/65">
                    JPG, PNG, WebP, or AVIF (max 10 MB · EXIF/GPS stripped)
                  </p>
                </div>
              )}
              <input
                id="new-litter-photo"
                type="file"
                accept="image/jpeg,image/png,image/webp,image/avif"
                className="sr-only"
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  e.currentTarget.value = "";
                  if (file) handlePickFile(file);
                }}
              />
            </label>

            <div className="flex flex-wrap gap-2">
              <Button
                type="button"
                variant="outline"
                disabled={!selectedFile || analyzing}
                onClick={handleAnalyzeWithAi}
                className="flex-1"
              >
                <Sparkles className="h-4 w-4 text-burnt-orange" aria-hidden="true" />
                {analyzing ? "Analyzing with AI..." : "Analyze & Auto-Fill with AI"}
              </Button>
              {selectedFile ? (
                <Button
                  type="button"
                  variant="ghost"
                  onClick={() => {
                    if (previewUrl) URL.revokeObjectURL(previewUrl);
                    setPreviewUrl(null);
                    setSelectedFile(null);
                    setAiDraft(null);
                    setAiError(null);
                  }}
                >
                  Clear
                </Button>
              ) : null}
            </div>

            {analyzing || aiProgress > 0 ? (
              <div className="rounded-xl border border-burnt-orange/25 bg-white p-3.5">
                <PercentageProgressBar
                  percent={aiProgress}
                  label="Gemini AI inspecting coat, colors & litter details..."
                />
              </div>
            ) : null}

            {aiError ? (
              <p
                role="alert"
                className="flex items-start gap-2 rounded-xl border border-danger/30 bg-danger/8 p-3 text-xs text-danger"
              >
                <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                <span>{aiError}</span>
              </p>
            ) : null}

            {aiDraft ? (
              <div className="space-y-2 rounded-xl border border-burnt-orange/25 bg-white p-4 text-xs">
                <span className="inline-flex items-center gap-1.5 font-semibold text-ink">
                  <CheckCircle2 className="h-4 w-4 text-burnt-orange" aria-hidden="true" />
                  AI Draft Filled ({aiDraft.confidence} confidence)
                </span>
                <p className="text-ink/72">{aiDraft.photoQualityNote}</p>
                <ul className="space-y-1 border-t border-ink/10 pt-2 text-ink/72">
                  {aiDraft.breederChecklist.map((item) => (
                    <li key={item} className="flex items-start gap-1.5">
                      <Check className="mt-0.5 h-3 w-3 shrink-0 text-burnt-orange" />
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </div>
            ) : null}
          </div>

          {/* Right: Litter Details Form */}
          <div className="flex flex-col justify-between space-y-4 lg:col-span-7">
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="sm:col-span-2">
                <label htmlFor="lit-name" className="block text-xs font-medium text-ink">
                  Litter Title *
                </label>
                <input
                  id="lit-name"
                  required
                  placeholder="e.g. Winter Chocolate & Cream Nursery"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="mt-1 min-h-11 w-full rounded-xl border border-ink/22 bg-white px-3.5 text-sm text-ink"
                />
              </div>

              <div>
                <label htmlFor="lit-sire" className="block text-xs font-medium text-ink">
                  Sire (Father)
                </label>
                <select
                  id="lit-sire"
                  value={sireId}
                  onChange={(e) => setSireId(e.target.value)}
                  className="mt-1 min-h-11 w-full rounded-xl border border-ink/22 bg-white px-3.5 text-sm text-ink"
                >
                  <option value="">Sire TBD (Optional)</option>
                  {sires.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.name}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label htmlFor="lit-dam" className="block text-xs font-medium text-ink">
                  Dam (Mother)
                </label>
                <select
                  id="lit-dam"
                  value={damId}
                  onChange={(e) => setDamId(e.target.value)}
                  className="mt-1 min-h-11 w-full rounded-xl border border-ink/22 bg-white px-3.5 text-sm text-ink"
                >
                  <option value="">Dam TBD (Optional)</option>
                  {dams.map((d) => (
                    <option key={d.id} value={d.id}>
                      {d.name}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label htmlFor="lit-whelp" className="block text-xs font-medium text-ink">
                  Expected Arrival Window
                </label>
                <input
                  id="lit-whelp"
                  type="date"
                  value={expectedWhelpDate}
                  onChange={(e) => setExpectedWhelpDate(e.target.value)}
                  className="mt-1 min-h-11 w-full rounded-xl border border-ink/22 bg-white px-3.5 text-sm text-ink"
                />
              </div>
              <div>
                <label htmlFor="lit-gohome" className="block text-xs font-medium text-ink">
                  Estimated Go-Home Date
                </label>
                <input
                  id="lit-gohome"
                  type="date"
                  value={expectedGoHomeDate}
                  onChange={(e) => setExpectedGoHomeDate(e.target.value)}
                  className="mt-1 min-h-11 w-full rounded-xl border border-ink/22 bg-white px-3.5 text-sm text-ink"
                />
              </div>

              <div>
                <label htmlFor="lit-coats" className="block text-xs font-medium text-ink">
                  Expected Coat Types
                </label>
                <input
                  id="lit-coats"
                  placeholder="e.g. Smooth & Long Coat"
                  value={expectedCoatTypes}
                  onChange={(e) => setExpectedCoatTypes(e.target.value)}
                  className="mt-1 min-h-11 w-full rounded-xl border border-ink/22 bg-white px-3.5 text-sm text-ink"
                />
              </div>
              <div>
                <label htmlFor="lit-colors" className="block text-xs font-medium text-ink">
                  Expected Colors
                </label>
                <input
                  id="lit-colors"
                  placeholder="e.g. Chocolate & White, Cream, Fawn"
                  value={expectedColors}
                  onChange={(e) => setExpectedColors(e.target.value)}
                  className="mt-1 min-h-11 w-full rounded-xl border border-ink/22 bg-white px-3.5 text-sm text-ink"
                />
              </div>

              <div className="sm:col-span-2">
                <label htmlFor="lit-notes" className="block text-xs font-medium text-ink">
                  Nursery Notes &amp; Pairing Description
                </label>
                <textarea
                  id="lit-notes"
                  rows={3}
                  placeholder="Share expected temperament, coat variety, and waitlist update timing..."
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-ink/22 bg-white px-3.5 py-2.5 text-sm text-ink"
                />
              </div>

              <div className="sm:col-span-2">
                <label htmlFor="lit-alt" className="block text-xs font-medium text-ink">
                  Photo Alt Text (Auto-filled by AI or generated automatically)
                </label>
                <input
                  id="lit-alt"
                  placeholder="Descriptive photo alt text for accessibility"
                  value={altText}
                  onChange={(e) => setAltText(e.target.value)}
                  className="mt-1 min-h-11 w-full rounded-xl border border-ink/22 bg-white px-3.5 text-sm text-ink"
                />
              </div>

              <label className="flex cursor-pointer items-center gap-2.5 text-xs font-medium text-ink sm:col-span-2">
                <input
                  type="checkbox"
                  checked={waitlistOpen}
                  onChange={(e) => setWaitlistOpen(e.target.checked)}
                  className="h-4 w-4 accent-burnt-orange"
                />
                Accepting priority waitlist applications for this litter
              </label>
            </div>

            {saveProgress ? (
              <div className="rounded-xl border border-burnt-orange/25 bg-white p-3.5">
                <PercentageProgressBar percent={saveProgress.percent} label={saveProgress.label} />
              </div>
            ) : null}

            {banner ? (
              <p
                role="status"
                className={cn(
                  "rounded-xl border px-4 py-3 text-sm font-medium",
                  banner.ok
                    ? "border-burnt-orange/30 bg-burnt-orange/10 text-ink"
                    : "border-danger/30 bg-danger/8 text-danger"
                )}
              >
                {banner.text}
              </p>
            ) : null}

            <div className="flex flex-wrap items-center justify-end gap-3 border-t border-ink/10 pt-4">
              <Button type="submit" size="lg" disabled={saving}>
                {saving
                  ? "Publishing..."
                  : selectedFile
                    ? "Approve & Publish Litter + Photo"
                    : "Publish Upcoming Litter"}
              </Button>
            </div>
          </div>
        </form>
      </section>

      {/* Existing Litters Roster with Photo Upload / Replace / Remove */}
      <div className="grid gap-5 lg:grid-cols-2">
        {litters.map((l) => {
          const uploadState = cardProgress[l.id];
          const uploadErr = cardError[l.id];
          return (
            <div
              key={l.id}
              className="grid gap-5 rounded-[20px] border border-ink/14 bg-cream-elevated p-5 sm:grid-cols-12"
            >
              <div className="space-y-2.5 sm:col-span-5">
                <div className="overflow-hidden rounded-xl border border-ink/12 bg-cream">
                  <EditorialPhoto
                    publicId={l.primaryPhoto?.publicId}
                    altText={l.primaryPhoto?.altText || `${l.name} Chihuahua litter preview`}
                    aspectRatio="4:3"
                    width={480}
                    focalX={l.primaryPhoto?.focalX ?? 0.5}
                    focalY={l.primaryPhoto?.focalY ?? 0.45}
                    placeholderLabel="No litter photo yet"
                  />
                </div>
                <div className="flex items-center gap-2">
                  <label
                    htmlFor={`litter-photo-${l.id}`}
                    className="inline-flex min-h-9 flex-1 cursor-pointer items-center justify-center gap-1.5 rounded-lg border border-ink/20 bg-white px-2.5 text-xs font-medium text-ink transition-colors hover:border-burnt-orange hover:text-burnt-orange-text"
                  >
                    <Camera className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>{l.primaryPhoto ? "Replace" : "Upload Photo"}</span>
                    <input
                      id={`litter-photo-${l.id}`}
                      type="file"
                      accept="image/jpeg,image/png,image/webp,image/avif"
                      className="sr-only"
                      onChange={(e) => {
                        const file = e.target.files?.[0];
                        e.currentTarget.value = "";
                        if (file) void handleCardPhotoUpload(l, file);
                      }}
                    />
                  </label>
                  {l.primaryPhoto ? (
                    <button
                      type="button"
                      onClick={() => void handleRemoveCardPhoto(l.id)}
                      aria-label={`Remove photo for ${l.name}`}
                      className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-ink/18 bg-white text-danger transition-colors hover:bg-danger/8"
                    >
                      <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                    </button>
                  ) : null}
                </div>
                {uploadState ? (
                  <PercentageProgressBar percent={uploadState.percent} label={uploadState.label} />
                ) : null}
                {uploadErr ? (
                  <p role="alert" className="text-xs text-danger">
                    {uploadErr}
                  </p>
                ) : null}
              </div>

              <div className="flex flex-col justify-between sm:col-span-7">
                <div>
                  <div className="flex items-start justify-between gap-2">
                    <h2 className="font-serif text-xl font-medium text-ink">{l.name}</h2>
                    <span className="shrink-0 rounded-full border border-ink/14 bg-cream px-2.5 py-0.5 text-[11px] font-medium capitalize text-ink">
                      {l.status}
                    </span>
                  </div>
                  <p className="mt-1 text-xs font-medium text-ink/75">
                    {l.sireName || "Sire TBD"} &times; {l.damName || "Dam TBD"}
                  </p>

                  {l.notes ? (
                    <p className="mt-2.5 line-clamp-3 text-xs leading-relaxed text-ink/78">
                      {l.notes}
                    </p>
                  ) : null}

                  <dl className="mt-3 grid grid-cols-2 gap-x-3 gap-y-2 border-t border-ink/10 pt-3 text-[11px]">
                    <div>
                      <dt className="text-ink/55">Expected Arrival</dt>
                      <dd className="font-medium text-ink">
                        {formatShortDate(l.expectedWhelpDate)}
                      </dd>
                    </div>
                    <div>
                      <dt className="text-ink/55">Est. Go-Home</dt>
                      <dd className="font-medium text-ink">
                        {formatShortDate(l.expectedGoHomeDate)}
                      </dd>
                    </div>
                    {l.expectedCoatTypes ? (
                      <div>
                        <dt className="text-ink/55">Coats</dt>
                        <dd className="font-medium text-ink">{l.expectedCoatTypes}</dd>
                      </div>
                    ) : null}
                    {l.expectedColors ? (
                      <div>
                        <dt className="text-ink/55">Colors</dt>
                        <dd className="font-medium text-ink">{l.expectedColors}</dd>
                      </div>
                    ) : null}
                  </dl>
                </div>

                <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-ink/10 pt-3 text-[11px] text-ink/68">
                  <div className="flex flex-wrap items-center gap-3">
                    <span>Puppies linked: {l.puppyCount}</span>
                    <span className={l.waitlistOpen ? "font-medium text-burnt-orange-text" : ""}>
                      {l.waitlistOpen ? "Waitlist Open" : "Waitlist Closed"}
                    </span>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() =>
                        editingLitterId === l.id
                          ? (setEditingLitterId(null), setEditDraft(null))
                          : startEditingLitter(l)
                      }
                      className="inline-flex min-h-8 items-center gap-1 rounded-lg border border-ink/18 bg-white px-2.5 text-xs font-medium text-ink transition-colors hover:border-burnt-orange hover:text-burnt-orange-text"
                    >
                      {editingLitterId === l.id ? (
                        <>
                          <X className="h-3 w-3" aria-hidden="true" />
                          Close
                        </>
                      ) : (
                        <>
                          <Pencil className="h-3 w-3" aria-hidden="true" />
                          Edit
                        </>
                      )}
                    </button>
                    <button
                      type="button"
                      onClick={() => setConfirmDeleteId((cur) => (cur === l.id ? null : l.id))}
                      className="inline-flex min-h-8 items-center gap-1 rounded-lg border border-danger/25 bg-white px-2.5 text-xs font-medium text-danger transition-colors hover:bg-danger/8"
                    >
                      <Trash2 className="h-3 w-3" aria-hidden="true" />
                      Delete
                    </button>
                  </div>
                </div>

                {cardNotice[l.id] ? (
                  <p
                    role="status"
                    className="mt-3 rounded-xl border border-burnt-orange/25 bg-burnt-orange/8 px-3 py-2 text-xs font-medium text-ink"
                  >
                    {cardNotice[l.id]}
                  </p>
                ) : null}

                <AnimatePresence initial={false}>
                  {confirmDeleteId === l.id ? (
                    <motion.div
                      key={`confirm-del-lit-${l.id}`}
                      initial={{ opacity: 0, y: -6 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -6 }}
                      transition={{ duration: 0.2, ease: APPLE_EASE }}
                      className="mt-3 flex flex-wrap items-center justify-between gap-2.5 rounded-xl border border-danger/30 bg-danger/8 px-3.5 py-2.5 text-xs"
                    >
                      <p className="font-medium text-danger">
                        Delete <strong>{l.name}</strong> permanently?
                      </p>
                      <div className="flex items-center gap-2">
                        <Button
                          type="button"
                          size="sm"
                          variant="ghost"
                          onClick={() => setConfirmDeleteId(null)}
                        >
                          Cancel
                        </Button>
                        <Button
                          type="button"
                          size="sm"
                          disabled={deletingId === l.id}
                          onClick={() => void handleDeleteLitter(l.id)}
                          className="bg-danger text-white hover:bg-danger/90"
                        >
                          {deletingId === l.id ? "Deleting..." : "Confirm Delete"}
                        </Button>
                      </div>
                    </motion.div>
                  ) : null}
                </AnimatePresence>
              </div>

              <AnimatePresence initial={false}>
                {editingLitterId === l.id && editDraft ? (
                  <motion.form
                    key={`edit-litter-${l.id}`}
                    initial={{ opacity: 0, y: -8 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -8 }}
                    transition={{ duration: 0.24, ease: APPLE_EASE }}
                    onSubmit={(e) => void handleUpdateLitter(e, l.id)}
                    className="space-y-4 rounded-2xl border border-burnt-orange/28 bg-white p-4 sm:col-span-12 sm:p-5"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <p className="text-xs font-semibold uppercase tracking-[0.14em] text-burnt-orange-text">
                        Edit Upcoming Litter
                      </p>
                      <div className="flex flex-wrap items-center gap-4 text-xs font-medium text-ink">
                        <label className="inline-flex cursor-pointer items-center gap-2">
                          <input
                            type="checkbox"
                            checked={editDraft.waitlistOpen}
                            onChange={(e) =>
                              setEditDraft((prev) =>
                                prev ? { ...prev, waitlistOpen: e.target.checked } : prev
                              )
                            }
                            className="h-4 w-4 accent-burnt-orange"
                          />
                          Waitlist open
                        </label>
                        <label className="inline-flex cursor-pointer items-center gap-2">
                          <input
                            type="checkbox"
                            checked={editDraft.isPublished}
                            onChange={(e) =>
                              setEditDraft((prev) =>
                                prev ? { ...prev, isPublished: e.target.checked } : prev
                              )
                            }
                            className="h-4 w-4 accent-burnt-orange"
                          />
                          Published on site
                        </label>
                      </div>
                    </div>

                    <div className="grid gap-3.5 sm:grid-cols-2">
                      <div className="sm:col-span-2">
                        <label
                          htmlFor={`edit-l-name-${l.id}`}
                          className="block text-xs font-medium text-ink"
                        >
                          Litter Title *
                        </label>
                        <input
                          id={`edit-l-name-${l.id}`}
                          required
                          value={editDraft.name}
                          onChange={(e) =>
                            setEditDraft((prev) =>
                              prev ? { ...prev, name: e.target.value } : prev
                            )
                          }
                          className="mt-1 min-h-10 w-full rounded-xl border border-ink/22 bg-cream/40 px-3 text-sm text-ink"
                        />
                      </div>

                      <div>
                        <label
                          htmlFor={`edit-l-status-${l.id}`}
                          className="block text-xs font-medium text-ink"
                        >
                          Status
                        </label>
                        <select
                          id={`edit-l-status-${l.id}`}
                          value={editDraft.status}
                          onChange={(e) =>
                            setEditDraft((prev) =>
                              prev
                                ? {
                                    ...prev,
                                    status: e.target.value as
                                      "planned" | "expecting" | "born" | "placed" | "archived",
                                  }
                                : prev
                            )
                          }
                          className="mt-1 min-h-10 w-full rounded-xl border border-ink/22 bg-cream/40 px-3 text-sm text-ink"
                        >
                          <option value="planned">Planned</option>
                          <option value="expecting">Expecting</option>
                          <option value="born">Born</option>
                          <option value="placed">Placed</option>
                          <option value="archived">Archived</option>
                        </select>
                      </div>

                      <div>
                        <label
                          htmlFor={`edit-l-sire-${l.id}`}
                          className="block text-xs font-medium text-ink"
                        >
                          Sire (Father)
                        </label>
                        <select
                          id={`edit-l-sire-${l.id}`}
                          value={editDraft.sireId}
                          onChange={(e) =>
                            setEditDraft((prev) =>
                              prev ? { ...prev, sireId: e.target.value } : prev
                            )
                          }
                          className="mt-1 min-h-10 w-full rounded-xl border border-ink/22 bg-cream/40 px-3 text-sm text-ink"
                        >
                          <option value="">Sire TBD (Optional)</option>
                          {sires.map((s) => (
                            <option key={s.id} value={s.id}>
                              {s.name}
                            </option>
                          ))}
                        </select>
                      </div>

                      <div>
                        <label
                          htmlFor={`edit-l-dam-${l.id}`}
                          className="block text-xs font-medium text-ink"
                        >
                          Dam (Mother)
                        </label>
                        <select
                          id={`edit-l-dam-${l.id}`}
                          value={editDraft.damId}
                          onChange={(e) =>
                            setEditDraft((prev) =>
                              prev ? { ...prev, damId: e.target.value } : prev
                            )
                          }
                          className="mt-1 min-h-10 w-full rounded-xl border border-ink/22 bg-cream/40 px-3 text-sm text-ink"
                        >
                          <option value="">Dam TBD (Optional)</option>
                          {dams.map((d) => (
                            <option key={d.id} value={d.id}>
                              {d.name}
                            </option>
                          ))}
                        </select>
                      </div>

                      <div>
                        <label
                          htmlFor={`edit-l-whelp-${l.id}`}
                          className="block text-xs font-medium text-ink"
                        >
                          Expected Arrival Window
                        </label>
                        <input
                          id={`edit-l-whelp-${l.id}`}
                          type="date"
                          value={editDraft.expectedWhelpDate}
                          onChange={(e) =>
                            setEditDraft((prev) =>
                              prev ? { ...prev, expectedWhelpDate: e.target.value } : prev
                            )
                          }
                          className="mt-1 min-h-10 w-full rounded-xl border border-ink/22 bg-cream/40 px-3 text-sm text-ink"
                        />
                      </div>

                      <div>
                        <label
                          htmlFor={`edit-l-gohome-${l.id}`}
                          className="block text-xs font-medium text-ink"
                        >
                          Estimated Go-Home Date
                        </label>
                        <input
                          id={`edit-l-gohome-${l.id}`}
                          type="date"
                          value={editDraft.expectedGoHomeDate}
                          onChange={(e) =>
                            setEditDraft((prev) =>
                              prev ? { ...prev, expectedGoHomeDate: e.target.value } : prev
                            )
                          }
                          className="mt-1 min-h-10 w-full rounded-xl border border-ink/22 bg-cream/40 px-3 text-sm text-ink"
                        />
                      </div>

                      <div>
                        <label
                          htmlFor={`edit-l-coats-${l.id}`}
                          className="block text-xs font-medium text-ink"
                        >
                          Expected Coat Types
                        </label>
                        <input
                          id={`edit-l-coats-${l.id}`}
                          value={editDraft.expectedCoatTypes}
                          onChange={(e) =>
                            setEditDraft((prev) =>
                              prev ? { ...prev, expectedCoatTypes: e.target.value } : prev
                            )
                          }
                          className="mt-1 min-h-10 w-full rounded-xl border border-ink/22 bg-cream/40 px-3 text-sm text-ink"
                        />
                      </div>

                      <div>
                        <label
                          htmlFor={`edit-l-colors-${l.id}`}
                          className="block text-xs font-medium text-ink"
                        >
                          Expected Colors
                        </label>
                        <input
                          id={`edit-l-colors-${l.id}`}
                          value={editDraft.expectedColors}
                          onChange={(e) =>
                            setEditDraft((prev) =>
                              prev ? { ...prev, expectedColors: e.target.value } : prev
                            )
                          }
                          className="mt-1 min-h-10 w-full rounded-xl border border-ink/22 bg-cream/40 px-3 text-sm text-ink"
                        />
                      </div>

                      <div className="sm:col-span-2">
                        <label
                          htmlFor={`edit-l-notes-${l.id}`}
                          className="block text-xs font-medium text-ink"
                        >
                          Nursery Notes &amp; Pairing Description
                        </label>
                        <textarea
                          id={`edit-l-notes-${l.id}`}
                          rows={3}
                          value={editDraft.notes}
                          onChange={(e) =>
                            setEditDraft((prev) =>
                              prev ? { ...prev, notes: e.target.value } : prev
                            )
                          }
                          className="mt-1 w-full rounded-xl border border-ink/22 bg-cream/40 px-3 py-2 text-sm text-ink"
                        />
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center justify-end gap-2 border-t border-ink/10 pt-3">
                      <Button
                        type="button"
                        size="sm"
                        variant="ghost"
                        onClick={() => {
                          setEditingLitterId(null);
                          setEditDraft(null);
                        }}
                      >
                        Cancel
                      </Button>
                      <Button type="submit" size="sm" disabled={updatingId === l.id}>
                        <Save className="h-3.5 w-3.5" aria-hidden="true" />
                        {updatingId === l.id ? "Saving..." : "Save Changes"}
                      </Button>
                    </div>
                  </motion.form>
                ) : null}
              </AnimatePresence>
            </div>
          );
        })}
      </div>
    </AdminPageReveal>
  );
}
