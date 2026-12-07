"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import {
  AlertTriangle,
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
import { AddClearanceInline } from "@/components/admin/AdminSectionForms";
import {
  attachParentPhotoAction,
  createParentAction,
  deleteHealthClearanceAction,
  deleteParentAction,
  deleteParentPhotoAction,
  updateParentAction,
} from "@/features/admin/actions";
import { uploadSignedCloudinaryImage } from "@/lib/cloudinary/client-upload";
import { APPLE_EASE } from "@/lib/motion";
import { cn, formatShortDate } from "@/lib/utils";

interface AdminParentItem {
  id: string;
  slug: string;
  name: string;
  registeredName: string | null;
  sex: "male" | "female";
  coatType: "smooth" | "long";
  coatColor: string;
  weightLbs: number | null;
  akcNumber: string | null;
  titles: string | null;
  bio: string | null;
  isPublished: boolean;
  primaryPhoto: {
    id: string;
    publicId: string;
    altText: string;
    focalX: number;
    focalY: number;
  } | null;
  clearances: {
    id: string;
    testType: string;
    registry: string;
    result: string;
    testedDate: string;
  }[];
}

interface AiParentDraft {
  isChihuahua: boolean;
  confidence: "high" | "medium" | "low";
  suggestedName: string;
  coatType: "smooth" | "long";
  coatColor: string;
  estimatedWeightLbs: number;
  bio: string;
  altText: string;
  photoQualityNote: string;
  breederChecklist: string[];
}

export function AdminParentsStudio({ parents }: { parents: AdminParentItem[] }) {
  const router = useRouter();

  // New parent form state
  const [name, setName] = React.useState("");
  const [registeredName, setRegisteredName] = React.useState("");
  const [sex, setSex] = React.useState<"male" | "female">("female");
  const [coatType, setCoatType] = React.useState<"smooth" | "long">("smooth");
  const [coatColor, setCoatColor] = React.useState("");
  const [weightLbs, setWeightLbs] = React.useState("");
  const [akcNumber, setAkcNumber] = React.useState("");
  const [titles, setTitles] = React.useState("");
  const [bio, setBio] = React.useState("");
  const [altText, setAltText] = React.useState("");

  // Photo + AI analysis state
  const [selectedFile, setSelectedFile] = React.useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = React.useState<string | null>(null);
  const [isDragging, setIsDragging] = React.useState(false);
  const [analyzing, setAnalyzing] = React.useState(false);
  const [aiProgress, setAiProgress] = React.useState(0);
  const [aiDraft, setAiDraft] = React.useState<AiParentDraft | null>(null);
  const [aiMeta, setAiMeta] = React.useState<{ model: string; latencyMs: number } | null>(null);
  const [aiError, setAiError] = React.useState<string | null>(null);

  // Save/upload state
  const [saving, setSaving] = React.useState(false);
  const [saveProgress, setSaveProgress] = React.useState<{ percent: number; label: string } | null>(
    null
  );
  const [banner, setBanner] = React.useState<{ ok: boolean; text: string } | null>(null);

  // Per-card photo upload/delete state
  const [cardProgress, setCardProgress] = React.useState<
    Record<string, { percent: number; label: string } | null>
  >({});
  const [cardError, setCardError] = React.useState<Record<string, string | null>>({});
  const [cardNotice, setCardNotice] = React.useState<Record<string, string | null>>({});

  // Inline Edit & Delete state for existing parents
  const [editingParentId, setEditingParentId] = React.useState<string | null>(null);
  const [editDraft, setEditDraft] = React.useState<{
    name: string;
    registeredName: string;
    sex: "male" | "female";
    coatType: "smooth" | "long";
    coatColor: string;
    weightLbs: string;
    akcNumber: string;
    titles: string;
    bio: string;
    isPublished: boolean;
  } | null>(null);
  const [updatingId, setUpdatingId] = React.useState<string | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = React.useState<string | null>(null);
  const [deletingId, setDeletingId] = React.useState<string | null>(null);

  const startEditingParent = (p: AdminParentItem) => {
    setConfirmDeleteId(null);
    setCardError((prev) => ({ ...prev, [p.id]: null }));
    setCardNotice((prev) => ({ ...prev, [p.id]: null }));
    setEditingParentId(p.id);
    setEditDraft({
      name: p.name,
      registeredName: p.registeredName || "",
      sex: p.sex,
      coatType: p.coatType,
      coatColor: p.coatColor,
      weightLbs: p.weightLbs != null ? String(p.weightLbs) : "",
      akcNumber: p.akcNumber || "",
      titles: p.titles || "",
      bio: p.bio || "",
      isPublished: p.isPublished,
    });
  };

  const handleUpdateParent = async (e: React.FormEvent, parentId: string) => {
    e.preventDefault();
    if (!editDraft) return;
    setUpdatingId(parentId);
    setCardError((prev) => ({ ...prev, [parentId]: null }));
    try {
      const res = await updateParentAction({
        id: parentId,
        data: {
          name: editDraft.name.trim(),
          registeredName: editDraft.registeredName.trim() || null,
          sex: editDraft.sex,
          coatType: editDraft.coatType,
          coatColor: editDraft.coatColor.trim(),
          weightLbs: editDraft.weightLbs.trim() ? Number(editDraft.weightLbs) : null,
          akcNumber: editDraft.akcNumber.trim() || null,
          titles: editDraft.titles.trim() || null,
          bio: editDraft.bio.trim() || null,
          isActive: true,
          isPublished: editDraft.isPublished,
        },
      });
      if (!res.ok) {
        setCardError((prev) => ({ ...prev, [parentId]: res.error }));
        return;
      }
      setEditingParentId(null);
      setEditDraft(null);
      setCardNotice((prev) => ({ ...prev, [parentId]: "Parent profile updated and synced live." }));
      router.refresh();
    } finally {
      setUpdatingId(null);
    }
  };

  const handleDeleteParent = async (parentId: string) => {
    setDeletingId(parentId);
    setCardError((prev) => ({ ...prev, [parentId]: null }));
    try {
      const res = await deleteParentAction(parentId);
      if (!res.ok) {
        setCardError((prev) => ({ ...prev, [parentId]: res.error }));
        return;
      }
      setConfirmDeleteId(null);
      if (editingParentId === parentId) {
        setEditingParentId(null);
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
      setAiError("Drop or choose a parent photo first so Gemini AI can analyze it.");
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
      form.append("sex", sex);
      if (name.trim()) form.append("nameHint", name.trim());

      const res = await fetch("/api/admin/parents/ai-analyze", {
        method: "POST",
        body: form,
      });
      const json = (await res.json()) as {
        ok?: boolean;
        draft?: AiParentDraft;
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

      // Auto-fill form fields cleanly for immediate review/edit/approve
      if (!name.trim()) setName(json.draft.suggestedName);
      setCoatType(json.draft.coatType);
      setCoatColor(json.draft.coatColor);
      setWeightLbs(String(json.draft.estimatedWeightLbs));
      setBio(json.draft.bio);
      setAltText(json.draft.altText);
    } catch {
      setAiError("Network error contacting Gemini AI. Please try again.");
    } finally {
      window.clearInterval(progressTimer);
      setAnalyzing(false);
      window.setTimeout(() => setAiProgress(0), 500);
    }
  };

  const handleCreateParent = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    const effectiveName = name.trim() || aiDraft?.suggestedName || "";
    const effectiveColor = coatColor.trim() || aiDraft?.coatColor || "";

    if (!effectiveName || !effectiveColor) {
      setBanner({
        ok: false,
        text: "Please enter a Call Name and Coat Color (or analyze a photo with AI first).",
      });
      return;
    }

    setSaving(true);
    setBanner(null);
    setSaveProgress({ percent: 18, label: "Saving parent profile..." });

    try {
      const created = await createParentAction({
        name: effectiveName,
        registeredName: registeredName.trim() || null,
        sex,
        coatType,
        coatColor: effectiveColor,
        weightLbs: weightLbs.trim() ? Number(weightLbs) : null,
        akcNumber: akcNumber.trim() || null,
        titles: titles.trim() || null,
        bio: bio.trim() || null,
        isActive: true,
        isPublished: true,
      });

      if (!created.ok || !created.id) {
        setBanner({
          ok: false,
          text: created.ok ? "Failed to create parent profile." : created.error,
        });
        return;
      }

      let photoNotice: string | null = null;
      if (selectedFile) {
        const uploaded = await uploadSignedCloudinaryImage({
          scopeType: "parent",
          slug: created.slug || effectiveName.toLowerCase(),
          file: selectedFile,
          onProgress: (pct, label) => {
            setSaveProgress({ percent: Math.round(25 + pct * 0.65), label });
          },
        });

        if (uploaded.ok) {
          setSaveProgress({ percent: 94, label: "Linking portrait to parent profile..." });
          const defaultAlt = `${effectiveName} — ${coatType === "long" ? "Long Coat" : "Smooth Coat"} ${effectiveColor} American Chihuahua ${sex === "male" ? "sire" : "dam"}`;
          const attach = await attachParentPhotoAction({
            parentId: created.id,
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
            focalY: 0.4,
            folder: uploaded.data.folder,
            isRealInventoryPhoto: true,
          });
          if (!attach.ok) {
            photoNotice = attach.error;
          }
        } else {
          photoNotice = uploaded.error;
        }
      }

      setSaveProgress({ percent: 100, label: "Parent published!" });

      // Reset form cleanly
      setName("");
      setRegisteredName("");
      setCoatColor("");
      setWeightLbs("");
      setAkcNumber("");
      setTitles("");
      setBio("");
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
              text: `${effectiveName} was saved, but portrait upload reported: ${photoNotice}`,
            }
          : {
              ok: true,
              text: selectedFile
                ? `${effectiveName} and portrait photo published to Meet the Parents!`
                : `${effectiveName} published to Meet the Parents.`,
            }
      );
      router.refresh();
    } catch (err) {
      setBanner({
        ok: false,
        text: err instanceof Error ? err.message : "Unable to save parent right now.",
      });
    } finally {
      setSaving(false);
      window.setTimeout(() => setSaveProgress(null), 600);
    }
  };

  const handleCardPhotoUpload = async (parent: AdminParentItem, file: File) => {
    setCardError((prev) => ({ ...prev, [parent.id]: null }));
    setCardProgress((prev) => ({
      ...prev,
      [parent.id]: { percent: 12, label: "Preparing signed Cloudinary upload..." },
    }));

    try {
      const uploaded = await uploadSignedCloudinaryImage({
        scopeType: "parent",
        slug: parent.slug,
        file,
        onProgress: (percent, label) => {
          setCardProgress((prev) => ({ ...prev, [parent.id]: { percent, label } }));
        },
      });

      if (!uploaded.ok) {
        setCardError((prev) => ({ ...prev, [parent.id]: uploaded.error }));
        return;
      }

      setCardProgress((prev) => ({
        ...prev,
        [parent.id]: { percent: 94, label: "Attaching portrait..." },
      }));

      const autoAlt = `${parent.name} — ${parent.coatType === "long" ? "Long Coat" : "Smooth Coat"} ${parent.coatColor} American Chihuahua ${parent.sex === "male" ? "sire" : "dam"}`;
      const attach = await attachParentPhotoAction({
        parentId: parent.id,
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
        focalY: 0.4,
        folder: uploaded.data.folder,
        isRealInventoryPhoto: true,
      });

      if (!attach.ok) {
        setCardError((prev) => ({ ...prev, [parent.id]: attach.error }));
        return;
      }

      setCardProgress((prev) => ({
        ...prev,
        [parent.id]: { percent: 100, label: "Portrait updated!" },
      }));
      router.refresh();
    } finally {
      window.setTimeout(() => {
        setCardProgress((prev) => ({ ...prev, [parent.id]: null }));
      }, 650);
    }
  };

  const handleRemoveCardPhoto = async (parentId: string) => {
    setCardError((prev) => ({ ...prev, [parentId]: null }));
    await deleteParentPhotoAction(parentId);
    router.refresh();
  };

  return (
    <AdminPageReveal className="space-y-8">
      <div className="flex flex-col gap-3 border-b border-ink/14 pb-6 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="kicker text-burnt-orange-text">Foundation Studio · AI Assisted</p>
          <h1 className="mt-1.5 font-serif text-3xl font-normal text-ink sm:text-4xl">
            Parents &amp; <span className="italic font-light">Health Clearances</span>
          </h1>
          <p className="mt-1 text-sm text-ink/75">
            Drop a sire or dam portrait for instant Gemini AI auto-fill, upload verified Cloudinary
            portraits, and log health clearances.
          </p>
        </div>
        <span className="inline-flex w-fit items-center gap-1.5 rounded-full border border-ink/14 bg-cream-elevated px-3.5 py-1.5 text-xs font-medium text-ink">
          <Sparkles className="h-3.5 w-3.5 text-burnt-orange" aria-hidden="true" />
          {parents.length} {parents.length === 1 ? "Parent Profile" : "Parent Profiles"}
        </span>
      </div>

      {/* Create Parent Studio with Photo + Gemini Vision AI */}
      <section className="overflow-hidden rounded-[22px] border border-ink/14 bg-cream-elevated shadow-[0_20px_50px_-34px_rgba(17,17,17,0.22)]">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-ink/10 bg-white/70 px-6 py-4">
          <div className="flex items-center gap-2.5">
            <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-burnt-orange/12 text-burnt-orange">
              <Wand2 className="h-4 w-4" aria-hidden="true" />
            </span>
            <div>
              <h2 className="font-serif text-xl font-medium text-ink">
                Add Parent (Sire or Dam) with AI Quick-Fill
              </h2>
              <p className="text-xs text-ink/65">
                Upload a portrait → let Gemini AI draft coat, color, weight &amp; bio → edit or
                approve in one click.
              </p>
            </div>
          </div>
          {aiMeta ? (
            <span className="rounded-full border border-burnt-orange/25 bg-burnt-orange/8 px-3 py-1 text-[11px] font-medium text-burnt-orange-text tabular-ledger">
              {aiMeta.model} · {(aiMeta.latencyMs / 1000).toFixed(1)}s
            </span>
          ) : null}
        </div>

        <form onSubmit={handleCreateParent} className="grid gap-6 p-6 lg:grid-cols-12">
          {/* Left: Portrait Dropzone & AI Trigger */}
          <div className="space-y-4 lg:col-span-5">
            <div className="grid grid-cols-2 gap-2 rounded-xl border border-ink/12 bg-cream p-1">
              {(
                [
                  { val: "female", label: "Dam (Mother)" },
                  { val: "male", label: "Sire (Father)" },
                ] as const
              ).map((opt) => (
                <button
                  key={opt.val}
                  type="button"
                  onClick={() => setSex(opt.val)}
                  className={cn(
                    "min-h-9 rounded-lg text-xs font-medium transition-all",
                    sex === opt.val ? "bg-ink text-cream shadow-xs" : "text-ink/72 hover:text-ink"
                  )}
                >
                  {opt.label}
                </button>
              ))}
            </div>

            <label
              htmlFor="new-parent-photo"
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
                "relative flex min-h-[240px] cursor-pointer flex-col items-center justify-center overflow-hidden rounded-2xl border-2 border-dashed transition-all",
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
                    alt="Selected parent portrait preview"
                    className="h-64 w-full object-cover"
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
                    Drop a Sire or Dam portrait here
                  </p>
                  <p className="mt-1 text-xs text-ink/65">
                    JPG, PNG, WebP, or AVIF (max 10 MB · EXIF/GPS stripped)
                  </p>
                </div>
              )}
              <input
                id="new-parent-photo"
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
                  label="Gemini AI inspecting coat, color & structure..."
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
                <div className="flex items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1.5 font-semibold text-ink">
                    <CheckCircle2 className="h-4 w-4 text-burnt-orange" aria-hidden="true" />
                    AI Draft Filled ({aiDraft.confidence} confidence)
                  </span>
                </div>
                <p className="text-ink/72">{aiDraft.photoQualityNote}</p>
                {!aiDraft.isChihuahua ? (
                  <p className="font-medium text-danger">
                    Warning: AI could not confirm this photo is an American Chihuahua — please
                    verify before publishing.
                  </p>
                ) : null}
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

          {/* Right: Editable Parent Profile Fields */}
          <div className="flex flex-col justify-between space-y-4 lg:col-span-7">
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label htmlFor="p-name" className="block text-xs font-medium text-ink">
                  Call Name *
                </label>
                <input
                  id="p-name"
                  required
                  placeholder="e.g. Lady Margot"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="mt-1 min-h-11 w-full rounded-xl border border-ink/22 bg-white px-3.5 text-sm text-ink"
                />
              </div>
              <div>
                <label htmlFor="p-reg" className="block text-xs font-medium text-ink">
                  Registered Name (Optional)
                </label>
                <input
                  id="p-reg"
                  placeholder="e.g. Chichilicious Golden Margot"
                  value={registeredName}
                  onChange={(e) => setRegisteredName(e.target.value)}
                  className="mt-1 min-h-11 w-full rounded-xl border border-ink/22 bg-white px-3.5 text-sm text-ink"
                />
              </div>

              <div>
                <label htmlFor="p-coat" className="block text-xs font-medium text-ink">
                  Coat Type *
                </label>
                <select
                  id="p-coat"
                  value={coatType}
                  onChange={(e) => setCoatType(e.target.value as "smooth" | "long")}
                  className="mt-1 min-h-11 w-full rounded-xl border border-ink/22 bg-white px-3.5 text-sm text-ink"
                >
                  <option value="smooth">Smooth Coat</option>
                  <option value="long">Long Coat</option>
                </select>
              </div>
              <div>
                <label htmlFor="p-color" className="block text-xs font-medium text-ink">
                  Coat Color *
                </label>
                <input
                  id="p-color"
                  required
                  placeholder="e.g. Cream Sable"
                  value={coatColor}
                  onChange={(e) => setCoatColor(e.target.value)}
                  className="mt-1 min-h-11 w-full rounded-xl border border-ink/22 bg-white px-3.5 text-sm text-ink"
                />
              </div>

              <div>
                <label htmlFor="p-weight" className="block text-xs font-medium text-ink">
                  Adult Weight (lbs)
                </label>
                <input
                  id="p-weight"
                  type="number"
                  step="0.1"
                  placeholder="e.g. 4.8"
                  value={weightLbs}
                  onChange={(e) => setWeightLbs(e.target.value)}
                  className="mt-1 min-h-11 w-full rounded-xl border border-ink/22 bg-white px-3.5 text-sm text-ink"
                />
              </div>
              <div>
                <label htmlFor="p-akc" className="block text-xs font-medium text-ink">
                  AKC Registration # (Optional)
                </label>
                <input
                  id="p-akc"
                  placeholder="Optional"
                  value={akcNumber}
                  onChange={(e) => setAkcNumber(e.target.value)}
                  className="mt-1 min-h-11 w-full rounded-xl border border-ink/22 bg-white px-3.5 text-sm text-ink"
                />
              </div>

              <div className="sm:col-span-2">
                <label htmlFor="p-titles" className="block text-xs font-medium text-ink">
                  Titles / Distinctions (Optional)
                </label>
                <input
                  id="p-titles"
                  placeholder="Optional"
                  value={titles}
                  onChange={(e) => setTitles(e.target.value)}
                  className="mt-1 min-h-11 w-full rounded-xl border border-ink/22 bg-white px-3.5 text-sm text-ink"
                />
              </div>

              <div className="sm:col-span-2">
                <label htmlFor="p-bio" className="block text-xs font-medium text-ink">
                  Editorial Biography
                </label>
                <textarea
                  id="p-bio"
                  rows={3}
                  placeholder="Temperament, structure, and role in our home breeding program..."
                  value={bio}
                  onChange={(e) => setBio(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-ink/22 bg-white px-3.5 py-2.5 text-sm text-ink"
                />
              </div>

              <div className="sm:col-span-2">
                <label htmlFor="p-alt" className="block text-xs font-medium text-ink">
                  Portrait Alt Text (Auto-filled by AI or generated automatically)
                </label>
                <input
                  id="p-alt"
                  placeholder="Descriptive photo alt text for accessibility"
                  value={altText}
                  onChange={(e) => setAltText(e.target.value)}
                  className="mt-1 min-h-11 w-full rounded-xl border border-ink/22 bg-white px-3.5 text-sm text-ink"
                />
              </div>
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
                    ? "Approve & Publish Parent + Photo"
                    : "Publish Parent Profile"}
              </Button>
            </div>
          </div>
        </form>
      </section>

      {/* Existing Parents Roster with Portrait Upload / Replace / Remove */}
      <div className="space-y-5">
        {parents.map((p) => {
          const uploadState = cardProgress[p.id];
          const uploadErr = cardError[p.id];
          return (
            <div
              key={p.id}
              className="grid gap-6 rounded-[20px] border border-ink/14 bg-cream-elevated p-5 sm:p-6 lg:grid-cols-12"
            >
              {/* Parent Portrait + Quick Upload Controls */}
              <div className="space-y-3 lg:col-span-3">
                <div className="overflow-hidden rounded-xl border border-ink/12 bg-cream">
                  <EditorialPhoto
                    publicId={p.primaryPhoto?.publicId}
                    altText={p.primaryPhoto?.altText || `${p.name} — ${p.coatColor} Chihuahua`}
                    aspectRatio="4:5"
                    width={480}
                    focalX={p.primaryPhoto?.focalX ?? 0.5}
                    focalY={p.primaryPhoto?.focalY ?? 0.4}
                    placeholderLabel="No portrait uploaded"
                  />
                </div>
                <div className="flex items-center gap-2">
                  <label
                    htmlFor={`parent-photo-${p.id}`}
                    className="inline-flex min-h-9 flex-1 cursor-pointer items-center justify-center gap-1.5 rounded-lg border border-ink/20 bg-white px-3 text-xs font-medium text-ink transition-colors hover:border-burnt-orange hover:text-burnt-orange-text"
                  >
                    <Camera className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>{p.primaryPhoto ? "Replace Photo" : "Upload Photo"}</span>
                    <input
                      id={`parent-photo-${p.id}`}
                      type="file"
                      accept="image/jpeg,image/png,image/webp,image/avif"
                      className="sr-only"
                      onChange={(e) => {
                        const file = e.target.files?.[0];
                        e.currentTarget.value = "";
                        if (file) void handleCardPhotoUpload(p, file);
                      }}
                    />
                  </label>
                  {p.primaryPhoto ? (
                    <button
                      type="button"
                      onClick={() => void handleRemoveCardPhoto(p.id)}
                      aria-label={`Remove portrait for ${p.name}`}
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

              {/* Parent Info, Edit Drawer & Health Clearances */}
              <div className="flex flex-col justify-between lg:col-span-9">
                <div>
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div>
                      <h2 className="font-serif text-2xl font-medium text-ink">{p.name}</h2>
                      <p className="text-xs text-ink/72">
                        {p.sex === "male" ? "Sire" : "Dam"} ·{" "}
                        {p.coatType === "long" ? "Long Coat" : "Smooth Coat"} · {p.coatColor}
                        {p.weightLbs ? ` · ${p.weightLbs} lbs` : ""}
                        {p.akcNumber ? ` · AKC #${p.akcNumber}` : ""}
                      </p>
                      {p.registeredName ? (
                        <p className="mt-0.5 text-xs italic text-ink/60">{p.registeredName}</p>
                      ) : null}
                      {p.titles ? (
                        <p className="mt-1 inline-block rounded-full bg-cream px-2.5 py-0.5 text-[11px] font-medium text-burnt-orange-text">
                          {p.titles}
                        </p>
                      ) : null}
                    </div>
                    <div className="flex flex-wrap items-center gap-2">
                      <span
                        className={cn(
                          "rounded-full border px-3 py-1 text-xs font-medium",
                          p.isPublished
                            ? "border-ink/14 bg-cream text-ink"
                            : "border-ink/14 bg-white text-ink/60"
                        )}
                      >
                        {p.isPublished ? "Published" : "Draft"}
                      </span>
                      <button
                        type="button"
                        onClick={() =>
                          editingParentId === p.id
                            ? (setEditingParentId(null), setEditDraft(null))
                            : startEditingParent(p)
                        }
                        className="inline-flex min-h-9 items-center gap-1.5 rounded-lg border border-ink/18 bg-white px-3 text-xs font-medium text-ink transition-colors hover:border-burnt-orange hover:text-burnt-orange-text"
                      >
                        {editingParentId === p.id ? (
                          <>
                            <X className="h-3.5 w-3.5" aria-hidden="true" />
                            Close
                          </>
                        ) : (
                          <>
                            <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                            Edit
                          </>
                        )}
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteId((cur) => (cur === p.id ? null : p.id))}
                        className="inline-flex min-h-9 items-center gap-1.5 rounded-lg border border-danger/25 bg-white px-3 text-xs font-medium text-danger transition-colors hover:bg-danger/8"
                      >
                        <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                        Delete
                      </button>
                    </div>
                  </div>

                  {cardNotice[p.id] ? (
                    <p
                      role="status"
                      className="mt-3 rounded-xl border border-burnt-orange/25 bg-burnt-orange/8 px-3.5 py-2 text-xs font-medium text-ink"
                    >
                      {cardNotice[p.id]}
                    </p>
                  ) : null}

                  <AnimatePresence initial={false}>
                    {confirmDeleteId === p.id ? (
                      <motion.div
                        key={`confirm-del-${p.id}`}
                        initial={{ opacity: 0, y: -6 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: -6 }}
                        transition={{ duration: 0.2, ease: APPLE_EASE }}
                        className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-danger/30 bg-danger/8 px-4 py-3 text-xs"
                      >
                        <p className="font-medium text-danger">
                          Delete <strong>{p.name}</strong> permanently? Linked litters and puppies
                          will remain safe (parent link cleared).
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
                            disabled={deletingId === p.id}
                            onClick={() => void handleDeleteParent(p.id)}
                            className="bg-danger text-white hover:bg-danger/90"
                          >
                            {deletingId === p.id ? "Deleting..." : "Confirm Delete"}
                          </Button>
                        </div>
                      </motion.div>
                    ) : null}
                  </AnimatePresence>

                  <AnimatePresence initial={false}>
                    {editingParentId === p.id && editDraft ? (
                      <motion.form
                        key={`edit-parent-${p.id}`}
                        initial={{ opacity: 0, y: -8 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: -8 }}
                        transition={{ duration: 0.24, ease: APPLE_EASE }}
                        onSubmit={(e) => void handleUpdateParent(e, p.id)}
                        className="mt-4 space-y-4 rounded-2xl border border-burnt-orange/28 bg-white p-4 sm:p-5"
                      >
                        <div className="flex items-center justify-between">
                          <p className="text-xs font-semibold uppercase tracking-[0.14em] text-burnt-orange-text">
                            Edit Parent Profile
                          </p>
                          <label className="inline-flex cursor-pointer items-center gap-2 text-xs font-medium text-ink">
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

                        <div className="grid gap-3.5 sm:grid-cols-2">
                          <div>
                            <label
                              htmlFor={`edit-p-name-${p.id}`}
                              className="block text-xs font-medium text-ink"
                            >
                              Call Name *
                            </label>
                            <input
                              id={`edit-p-name-${p.id}`}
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
                              htmlFor={`edit-p-reg-${p.id}`}
                              className="block text-xs font-medium text-ink"
                            >
                              Registered Name
                            </label>
                            <input
                              id={`edit-p-reg-${p.id}`}
                              value={editDraft.registeredName}
                              onChange={(e) =>
                                setEditDraft((prev) =>
                                  prev ? { ...prev, registeredName: e.target.value } : prev
                                )
                              }
                              className="mt-1 min-h-10 w-full rounded-xl border border-ink/22 bg-cream/40 px-3 text-sm text-ink"
                            />
                          </div>
                          <div>
                            <label
                              htmlFor={`edit-p-sex-${p.id}`}
                              className="block text-xs font-medium text-ink"
                            >
                              Role *
                            </label>
                            <select
                              id={`edit-p-sex-${p.id}`}
                              value={editDraft.sex}
                              onChange={(e) =>
                                setEditDraft((prev) =>
                                  prev
                                    ? { ...prev, sex: e.target.value as "male" | "female" }
                                    : prev
                                )
                              }
                              className="mt-1 min-h-10 w-full rounded-xl border border-ink/22 bg-cream/40 px-3 text-sm text-ink"
                            >
                              <option value="female">Dam (Mother)</option>
                              <option value="male">Sire (Father)</option>
                            </select>
                          </div>
                          <div>
                            <label
                              htmlFor={`edit-p-coat-${p.id}`}
                              className="block text-xs font-medium text-ink"
                            >
                              Coat Type *
                            </label>
                            <select
                              id={`edit-p-coat-${p.id}`}
                              value={editDraft.coatType}
                              onChange={(e) =>
                                setEditDraft((prev) =>
                                  prev
                                    ? { ...prev, coatType: e.target.value as "smooth" | "long" }
                                    : prev
                                )
                              }
                              className="mt-1 min-h-10 w-full rounded-xl border border-ink/22 bg-cream/40 px-3 text-sm text-ink"
                            >
                              <option value="smooth">Smooth Coat</option>
                              <option value="long">Long Coat</option>
                            </select>
                          </div>
                          <div>
                            <label
                              htmlFor={`edit-p-color-${p.id}`}
                              className="block text-xs font-medium text-ink"
                            >
                              Coat Color *
                            </label>
                            <input
                              id={`edit-p-color-${p.id}`}
                              required
                              value={editDraft.coatColor}
                              onChange={(e) =>
                                setEditDraft((prev) =>
                                  prev ? { ...prev, coatColor: e.target.value } : prev
                                )
                              }
                              className="mt-1 min-h-10 w-full rounded-xl border border-ink/22 bg-cream/40 px-3 text-sm text-ink"
                            />
                          </div>
                          <div>
                            <label
                              htmlFor={`edit-p-weight-${p.id}`}
                              className="block text-xs font-medium text-ink"
                            >
                              Adult Weight (lbs)
                            </label>
                            <input
                              id={`edit-p-weight-${p.id}`}
                              type="number"
                              step="0.1"
                              value={editDraft.weightLbs}
                              onChange={(e) =>
                                setEditDraft((prev) =>
                                  prev ? { ...prev, weightLbs: e.target.value } : prev
                                )
                              }
                              className="mt-1 min-h-10 w-full rounded-xl border border-ink/22 bg-cream/40 px-3 text-sm text-ink"
                            />
                          </div>
                          <div>
                            <label
                              htmlFor={`edit-p-akc-${p.id}`}
                              className="block text-xs font-medium text-ink"
                            >
                              AKC Registration #
                            </label>
                            <input
                              id={`edit-p-akc-${p.id}`}
                              value={editDraft.akcNumber}
                              onChange={(e) =>
                                setEditDraft((prev) =>
                                  prev ? { ...prev, akcNumber: e.target.value } : prev
                                )
                              }
                              className="mt-1 min-h-10 w-full rounded-xl border border-ink/22 bg-cream/40 px-3 text-sm text-ink"
                            />
                          </div>
                          <div>
                            <label
                              htmlFor={`edit-p-titles-${p.id}`}
                              className="block text-xs font-medium text-ink"
                            >
                              Titles / Distinctions
                            </label>
                            <input
                              id={`edit-p-titles-${p.id}`}
                              value={editDraft.titles}
                              onChange={(e) =>
                                setEditDraft((prev) =>
                                  prev ? { ...prev, titles: e.target.value } : prev
                                )
                              }
                              className="mt-1 min-h-10 w-full rounded-xl border border-ink/22 bg-cream/40 px-3 text-sm text-ink"
                            />
                          </div>
                          <div className="sm:col-span-2">
                            <label
                              htmlFor={`edit-p-bio-${p.id}`}
                              className="block text-xs font-medium text-ink"
                            >
                              Editorial Biography
                            </label>
                            <textarea
                              id={`edit-p-bio-${p.id}`}
                              rows={3}
                              value={editDraft.bio}
                              onChange={(e) =>
                                setEditDraft((prev) =>
                                  prev ? { ...prev, bio: e.target.value } : prev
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
                              setEditingParentId(null);
                              setEditDraft(null);
                            }}
                          >
                            Cancel
                          </Button>
                          <Button type="submit" size="sm" disabled={updatingId === p.id}>
                            <Save className="h-3.5 w-3.5" aria-hidden="true" />
                            {updatingId === p.id ? "Saving..." : "Save Changes"}
                          </Button>
                        </div>
                      </motion.form>
                    ) : null}
                  </AnimatePresence>

                  {p.bio ? (
                    <p className="mt-3 text-sm leading-relaxed text-ink/80">{p.bio}</p>
                  ) : null}

                  {p.clearances.length > 0 ? (
                    <ul className="mt-4 divide-y divide-ink/12 rounded-xl border border-ink/10 bg-white/75 px-4 text-xs">
                      {p.clearances.map((c) => (
                        <li
                          key={c.id}
                          className="flex items-center justify-between gap-3 py-2.5 text-ink"
                        >
                          <span className="capitalize">
                            <strong>{c.testType.replace("_", " ")}</strong> ({c.registry}):{" "}
                            {c.result}
                          </span>
                          <span className="flex items-center gap-2 text-ink/72">
                            <span>{formatShortDate(c.testedDate)}</span>
                            <button
                              type="button"
                              aria-label={`Remove ${c.testType} clearance`}
                              onClick={async () => {
                                await deleteHealthClearanceAction(c.id);
                                router.refresh();
                              }}
                              className="inline-flex h-6 w-6 items-center justify-center rounded-md text-ink/45 transition-colors hover:bg-danger/10 hover:text-danger"
                            >
                              <X className="h-3 w-3" aria-hidden="true" />
                            </button>
                          </span>
                        </li>
                      ))}
                    </ul>
                  ) : (
                    <p className="mt-3 text-xs text-ink/65">No health clearances recorded yet.</p>
                  )}
                </div>

                <AddClearanceInline parentId={p.id} />
              </div>
            </div>
          );
        })}
      </div>
    </AdminPageReveal>
  );
}
