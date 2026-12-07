"use client";

import * as React from "react";
import { motion } from "motion/react";
import {
  Sparkles,
  Upload,
  CheckCircle2,
  AlertTriangle,
  PencilLine,
  Wand2,
  RefreshCw,
  Clock,
  ExternalLink,
} from "lucide-react";
import { Button } from "@/components/ui/Button";
import { PercentageProgressBar } from "@/components/admin/AdminMotion";
import { SkeletonBox } from "@/components/admin/AdminSkeletons";
import { APPLE_EASE } from "@/lib/motion";
import type { PuppyAiDraftMetadata } from "@/lib/db/schema";

export interface AiPuppyDraftPayload {
  isChihuahuaPuppy: boolean;
  confidence: "high" | "medium" | "low";
  suggestedName: string;
  coatType: "smooth" | "long";
  coatColor: string;
  markings: string | null;
  estimatedAgeWeeks: number;
  estimatedAdultWeightMinLbs: number;
  estimatedAdultWeightMaxLbs: number;
  personalityNotes: string;
  altText: string;
  photoCaption: string;
  photoQualityNote: string;
  breederChecklist: string[];
}

export interface AiAnalysisMeta {
  model: string;
  latencyMs: number;
  usedFallback: boolean;
  generatedAt: string;
}

interface AiStatusResponse {
  configured: boolean;
  primaryModel: string;
  fallbackModels: string[];
}

/**
 * Downscales large phone/DSLR photos to <=800px JPEG solely for fast Gemini Vision
 * analysis (~40–90 KB instead of 5 MB), while preserving the original full-res File for Cloudinary.
 */
async function compressForVisionUpload(file: File): Promise<File> {
  if (file.size <= 180 * 1024 || typeof window === "undefined") {
    return file;
  }
  return new Promise((resolve) => {
    const img = new window.Image();
    const objUrl = URL.createObjectURL(file);
    img.onload = () => {
      try {
        const maxSide = 800;
        const scale = Math.min(1, maxSide / Math.max(img.width, img.height));
        const w = Math.max(1, Math.round(img.width * scale));
        const h = Math.max(1, Math.round(img.height * scale));
        const canvas = document.createElement("canvas");
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext("2d");
        if (!ctx) {
          URL.revokeObjectURL(objUrl);
          resolve(file);
          return;
        }
        ctx.drawImage(img, 0, 0, w, h);
        canvas.toBlob(
          (blob) => {
            URL.revokeObjectURL(objUrl);
            if (!blob || blob.size >= file.size) {
              resolve(file);
              return;
            }
            resolve(new File([blob], "vision-preview.jpg", { type: "image/jpeg" }));
          },
          "image/jpeg",
          0.82
        );
      } catch {
        URL.revokeObjectURL(objUrl);
        resolve(file);
      }
    };
    img.onerror = () => {
      URL.revokeObjectURL(objUrl);
      resolve(file);
    };
    img.src = objUrl;
  });
}

function getAnalysisStageText(pct: number): { label: string; sublabel: string } {
  if (pct < 28) {
    return {
      label: "Preparing puppy portrait",
      sublabel: "Optimizing preview size for fast vision analysis...",
    };
  }
  if (pct < 65) {
    return {
      label: "Analyzing Chihuahua traits with Gemini",
      sublabel: "Inspecting coat length, AKC color, markings, and lighting...",
    };
  }
  if (pct < 95) {
    return {
      label: "Drafting editorial copy & guardrails",
      sublabel: "Verifying breed standards and generating WCAG alt text...",
    };
  }
  return {
    label: "Listing draft ready",
    sublabel: "Autofilling puppy details below...",
  };
}

export function AiPuppyQuickPost({
  isNew,
  puppyId,
  sex,
  ageWeeks,
  currentWeightOz,
  onApplyDraft,
  onQuickApprove,
  approving = false,
  approveProgress = null,
}: {
  isNew: boolean;
  puppyId?: string;
  sex: "male" | "female";
  ageWeeks: number;
  currentWeightOz: string;
  onApplyDraft: (payload: {
    draft: AiPuppyDraftPayload;
    meta: AiAnalysisMeta;
    file: File;
    metadata: PuppyAiDraftMetadata;
  }) => void;
  onQuickApprove: (payload: {
    draft: AiPuppyDraftPayload;
    meta: AiAnalysisMeta;
    file: File;
    metadata: PuppyAiDraftMetadata;
  }) => Promise<void>;
  approving?: boolean;
  approveProgress?: { percent: number; label: string } | null;
}) {
  const [status, setStatus] = React.useState<AiStatusResponse | null>(null);
  const [expanded, setExpanded] = React.useState(isNew);
  const [selectedFile, setSelectedFile] = React.useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = React.useState<string | null>(null);
  const [dragging, setDragging] = React.useState(false);
  const [analyzing, setAnalyzing] = React.useState(false);
  const [analysisPct, setAnalysisPct] = React.useState(0);
  const [error, setError] = React.useState<string | null>(null);
  const [result, setResult] = React.useState<{
    draft: AiPuppyDraftPayload;
    meta: AiAnalysisMeta;
  } | null>(null);
  const [appliedToForm, setAppliedToForm] = React.useState(false);

  const fileInputRef = React.useRef<HTMLInputElement | null>(null);

  React.useEffect(() => {
    let active = true;
    fetch("/api/admin/puppies/ai-analyze")
      .then((res) => (res.ok ? res.json() : null))
      .then((data: AiStatusResponse | null) => {
        if (active && data) setStatus(data);
      })
      .catch(() => {
        // Ignore silent status check failure
      });
    return () => {
      active = false;
    };
  }, []);

  React.useEffect(() => {
    return () => {
      if (previewUrl) URL.revokeObjectURL(previewUrl);
    };
  }, [previewUrl]);

  const runAnalysis = React.useCallback(
    async (file: File) => {
      setAnalyzing(true);
      setAnalysisPct(12);
      setError(null);
      setAppliedToForm(false);

      const timer = window.setInterval(() => {
        setAnalysisPct((prev) => {
          if (prev >= 92) return 92;
          const step = prev < 45 ? 7 : prev < 75 ? 4 : 2;
          return Math.min(92, prev + step);
        });
      }, 420);

      try {
        const visionFile = await compressForVisionUpload(file);
        setAnalysisPct((prev) => Math.max(prev, 28));

        const form = new FormData();
        form.append("file", visionFile);
        form.append("sex", sex);
        if (ageWeeks > 0) form.append("ageWeeks", String(ageWeeks));
        if (currentWeightOz) form.append("currentWeightOz", currentWeightOz);
        if (puppyId) form.append("puppyId", puppyId);

        const res = await fetch("/api/admin/puppies/ai-analyze", {
          method: "POST",
          body: form,
        });

        const data = (await res.json()) as {
          ok?: boolean;
          error?: string;
          draft?: AiPuppyDraftPayload;
          meta?: AiAnalysisMeta;
        };

        if (!res.ok || !data.ok || !data.draft || !data.meta) {
          setError(data.error || "Gemini AI could not analyze this photo. Try again.");
          return;
        }

        setAnalysisPct(100);
        const analysisResult = { draft: data.draft, meta: data.meta };
        setResult(analysisResult);

        onApplyDraft({
          draft: data.draft,
          meta: data.meta,
          file,
          metadata: {
            model: data.meta.model,
            generatedAt: data.meta.generatedAt,
            confidence: data.draft.confidence,
            editedAfterAi: false,
            photoQualityNote: data.draft.photoQualityNote,
          },
        });
        setAppliedToForm(true);
      } catch (err) {
        setError(err instanceof Error ? err.message : "Network error contacting Gemini Vision.");
      } finally {
        window.clearInterval(timer);
        setAnalyzing(false);
      }
    },
    [sex, ageWeeks, currentWeightOz, puppyId, onApplyDraft]
  );

  const handleFileChosen = (file: File | null | undefined) => {
    if (!file) return;
    if (previewUrl) URL.revokeObjectURL(previewUrl);
    const nextUrl = URL.createObjectURL(file);
    setSelectedFile(file);
    setPreviewUrl(nextUrl);
    setResult(null);
    setError(null);
    if (status?.configured !== false) {
      void runAnalysis(file);
    }
  };

  const stageInfo = getAnalysisStageText(analysisPct);

  return (
    <section
      aria-label="Gemini AI Quick-Post Assistant"
      className="overflow-hidden rounded-[22px] border border-ink/12 bg-white shadow-[0_14px_36px_-26px_rgba(17,17,17,0.22)]"
    >
      {/* Header Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-ink/10 bg-cream-elevated/75 px-5 py-4 sm:px-6">
        <div className="flex items-center gap-3">
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-ink text-cream">
            <Sparkles className="h-4 w-4 text-burnt-orange" aria-hidden="true" />
          </span>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="font-sans text-base font-bold tracking-tight text-ink">
                AI Quick-Post from Puppy Photo
              </h2>
              {status ? (
                status.configured ? (
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-success-surface px-2.5 py-0.5 text-[11px] font-semibold text-success">
                    <span className="h-1.5 w-1.5 rounded-full bg-success" aria-hidden="true" />
                    Gemini Ready &middot; {status.primaryModel}
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-warning-surface px-2.5 py-0.5 text-[11px] font-semibold text-warning">
                    Add GEMINI_API_KEY to .env
                  </span>
                )
              ) : null}
            </div>
            <p className="text-xs text-ink/70">
              Drop one Chihuahua photo to autofill coat, color, markings, age in weeks, editorial
              bio, and WCAG alt text — then edit or approve in one click.
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={() => setExpanded((v) => !v)}
          className="text-xs font-semibold text-burnt-orange-text hover:underline"
        >
          {expanded ? "Collapse" : "Open AI Assistant"}
        </button>
      </div>

      {expanded ? (
        <div className="p-5 sm:p-6">
          {/* Missing Key Guidance Banner */}
          {status && !status.configured ? (
            <div className="mb-5 flex flex-col gap-3 rounded-xl border border-warning/30 bg-warning-surface/75 p-4 text-xs text-ink sm:flex-row sm:items-center sm:justify-between">
              <div className="space-y-1">
                <p className="font-semibold text-warning">
                  Waiting for your free Google Gemini API key
                </p>
                <p className="text-ink/80">
                  Paste your free key into{" "}
                  <code className="font-mono font-semibold">GEMINI_API_KEY</code> in{" "}
                  <code className="font-mono">.env</code> and restart{" "}
                  <code className="font-mono">npm run dev</code>. Model configured:{" "}
                  <code className="font-mono">{status.primaryModel}</code>.
                </p>
              </div>
              <a
                href="https://aistudio.google.com/apikey"
                target="_blank"
                rel="noreferrer"
                className="inline-flex shrink-0 items-center gap-1.5 rounded-full border border-ink/20 bg-white px-3.5 py-2 text-xs font-semibold text-ink transition-colors hover:border-ink"
              >
                Get Free Key
                <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
              </a>
            </div>
          ) : null}

          <div className="grid gap-6 lg:grid-cols-12">
            {/* Left: Photo Dropzone & Instant Preview */}
            <div className="lg:col-span-5">
              <div
                onDragOver={(e) => {
                  e.preventDefault();
                  setDragging(true);
                }}
                onDragLeave={() => setDragging(false)}
                onDrop={(e) => {
                  e.preventDefault();
                  setDragging(false);
                  const file = e.dataTransfer.files?.[0];
                  handleFileChosen(file);
                }}
                className={`relative flex min-h-[220px] flex-col items-center justify-center rounded-2xl border-2 border-dashed p-5 text-center transition-colors ${
                  dragging
                    ? "border-burnt-orange bg-burnt-orange/6"
                    : "border-ink/18 bg-cream/60 hover:border-ink/38"
                }`}
              >
                {previewUrl ? (
                  <div className="w-full space-y-3">
                    <div className="relative mx-auto aspect-[4/3] w-full max-w-[260px] overflow-hidden rounded-xl border border-ink/12 bg-cream-subtle">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={previewUrl}
                        alt="Uploaded Chihuahua preview for Gemini AI analysis"
                        className="h-full w-full object-cover"
                      />
                      {analyzing ? (
                        <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 bg-ink/72 px-4 text-cream backdrop-blur-xs">
                          <span className="font-sans text-2xl font-bold text-burnt-orange tabular-ledger">
                            {analysisPct}%
                          </span>
                          <span className="text-[11px] font-medium text-cream/90">
                            {stageInfo.label}
                          </span>
                        </div>
                      ) : null}
                    </div>

                    <div className="flex flex-wrap items-center justify-center gap-2">
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        disabled={analyzing || approving}
                        onClick={() => fileInputRef.current?.click()}
                      >
                        Change Photo
                      </Button>
                      {selectedFile ? (
                        <Button
                          type="button"
                          variant="subtle"
                          size="sm"
                          disabled={analyzing || approving || status?.configured === false}
                          onClick={() => void runAnalysis(selectedFile)}
                        >
                          <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
                          Re-analyze
                        </Button>
                      ) : null}
                    </div>
                  </div>
                ) : (
                  <div className="space-y-3">
                    <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-full border border-ink/10 bg-white text-ink shadow-xs">
                      <Upload className="h-5 w-5 text-burnt-orange-text" aria-hidden="true" />
                    </span>
                    <div>
                      <p className="text-sm font-semibold text-ink">
                        Drop a Chihuahua puppy photo here
                      </p>
                      <p className="mt-1 text-xs text-ink/68">
                        JPEG, PNG, or WebP up to 10 MB &middot; Auto-attaches as primary photo
                      </p>
                    </div>
                    <Button
                      type="button"
                      variant="ink"
                      size="sm"
                      onClick={() => fileInputRef.current?.click()}
                    >
                      <Wand2 className="h-3.5 w-3.5" aria-hidden="true" />
                      Choose Photo &amp; Autofill
                    </Button>
                  </div>
                )}

                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/jpeg,image/png,image/webp,image/heic,image/heif"
                  className="sr-only"
                  aria-label="Upload Chihuahua puppy photo for AI autofill"
                  onChange={(e) => handleFileChosen(e.target.files?.[0])}
                />
              </div>
            </div>

            {/* Right: Live Percentage Loader + Skeletons OR AI Draft Preview */}
            <div className="flex flex-col justify-between lg:col-span-7">
              {analyzing ? (
                <div className="space-y-4 rounded-2xl border border-ink/10 bg-cream/45 p-5">
                  <PercentageProgressBar
                    percent={analysisPct}
                    label={stageInfo.label}
                    sublabel={stageInfo.sublabel}
                  />
                  {/* Live Skeletal Loading Cards while Gemini Vision analyzes */}
                  <div className="grid gap-3 pt-1 sm:grid-cols-3">
                    <div className="space-y-2 rounded-xl border border-ink/8 bg-white/80 p-3">
                      <SkeletonBox className="h-2.5 w-16 rounded-full" />
                      <SkeletonBox className="h-4 w-24" />
                    </div>
                    <div className="space-y-2 rounded-xl border border-ink/8 bg-white/80 p-3">
                      <SkeletonBox className="h-2.5 w-20 rounded-full" />
                      <SkeletonBox className="h-4 w-28" />
                    </div>
                    <div className="space-y-2 rounded-xl border border-ink/8 bg-white/80 p-3">
                      <SkeletonBox className="h-2.5 w-16 rounded-full" />
                      <SkeletonBox className="h-4 w-20" />
                    </div>
                  </div>
                  <div className="space-y-2 rounded-xl border border-ink/8 bg-white/80 p-3.5">
                    <SkeletonBox className="h-2.5 w-28 rounded-full" />
                    <SkeletonBox className="h-3.5 w-full" />
                    <SkeletonBox className="h-3.5 w-5/6" />
                  </div>
                </div>
              ) : error ? (
                <div
                  role="alert"
                  className="rounded-2xl border border-danger/30 bg-danger-surface p-4 text-sm text-danger"
                >
                  <p className="font-semibold">AI analysis could not complete</p>
                  <p className="mt-1 text-xs leading-relaxed">{error}</p>
                </div>
              ) : result ? (
                <motion.div
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.32, ease: APPLE_EASE }}
                  className="space-y-4"
                >
                  {/* Status & Latency Strip */}
                  <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-ink/10 bg-cream/65 px-4 py-2.5 text-xs">
                    <div className="flex flex-wrap items-center gap-2">
                      {result.draft.isChihuahuaPuppy ? (
                        <span className="inline-flex items-center gap-1.5 font-semibold text-success">
                          <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                          Chihuahua portrait verified ({result.draft.confidence} confidence)
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1.5 font-semibold text-warning">
                          <AlertTriangle className="h-4 w-4" aria-hidden="true" />
                          Please double-check photo subject
                        </span>
                      )}
                    </div>
                    <span className="inline-flex items-center gap-1.5 text-ink/65 tabular-ledger">
                      <Clock className="h-3.5 w-3.5" aria-hidden="true" />
                      {(result.meta.latencyMs / 1000).toFixed(1)}s &middot; {result.meta.model}
                    </span>
                  </div>

                  {/* Draft Fields Summary */}
                  <dl className="grid gap-3 rounded-xl border border-ink/10 bg-cream-elevated/65 p-4 text-xs sm:grid-cols-4">
                    <div>
                      <dt className="text-[11px] font-medium text-ink/60">Suggested Name</dt>
                      <dd className="mt-0.5 font-semibold text-ink">
                        {result.draft.suggestedName}
                      </dd>
                    </div>
                    <div>
                      <dt className="text-[11px] font-medium text-ink/60">Est. Age</dt>
                      <dd className="mt-0.5 font-semibold text-ink tabular-ledger">
                        {result.draft.estimatedAgeWeeks} weeks old
                      </dd>
                    </div>
                    <div>
                      <dt className="text-[11px] font-medium text-ink/60">Coat &amp; Color</dt>
                      <dd className="mt-0.5 font-semibold text-ink">
                        {result.draft.coatType === "long" ? "Long" : "Smooth"} &middot;{" "}
                        {result.draft.coatColor}
                      </dd>
                    </div>
                    <div>
                      <dt className="text-[11px] font-medium text-ink/60">Est. Adult Weight</dt>
                      <dd className="mt-0.5 font-semibold text-ink tabular-ledger">
                        {result.draft.estimatedAdultWeightMinLbs}&ndash;
                        {result.draft.estimatedAdultWeightMaxLbs} lbs
                      </dd>
                    </div>
                    {result.draft.markings ? (
                      <div className="sm:col-span-4">
                        <dt className="text-[11px] font-medium text-ink/60">Observed Markings</dt>
                        <dd className="mt-0.5 text-ink">{result.draft.markings}</dd>
                      </div>
                    ) : null}
                    <div className="sm:col-span-4">
                      <dt className="text-[11px] font-medium text-ink/60">
                        Editorial Listing Draft
                      </dt>
                      <dd className="mt-0.5 leading-relaxed text-ink/90">
                        {result.draft.personalityNotes}
                      </dd>
                    </div>
                    <div className="sm:col-span-4">
                      <dt className="text-[11px] font-medium text-ink/60">
                        Photo Check &amp; Breeder Reminders
                      </dt>
                      <dd className="mt-1 space-y-1 text-ink/78">
                        <p>{result.draft.photoQualityNote}</p>
                        <ul className="list-disc pl-4 text-[11px] text-ink/70">
                          {result.draft.breederChecklist.map((item) => (
                            <li key={item}>{item}</li>
                          ))}
                        </ul>
                      </dd>
                    </div>
                  </dl>

                  {approveProgress ? (
                    <div className="rounded-xl border border-burnt-orange/30 bg-cream/65 p-3.5">
                      <PercentageProgressBar
                        percent={approveProgress.percent}
                        label={approveProgress.label}
                      />
                    </div>
                  ) : null}

                  {/* Action Buttons: Edit below OR 1-Click Approve & Post */}
                  <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                    <p className="text-xs text-ink/70">
                      {appliedToForm
                        ? "All fields below are pre-filled. Edit any detail or approve immediately."
                        : "Review the generated details above."}
                    </p>
                    <div className="flex flex-wrap items-center gap-2.5">
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        disabled={approving}
                        onClick={() => {
                          document.getElementById("ed-name")?.focus();
                        }}
                      >
                        <PencilLine className="h-3.5 w-3.5" aria-hidden="true" />
                        Edit Details Below
                      </Button>

                      {selectedFile ? (
                        <Button
                          type="button"
                          size="sm"
                          loading={approving}
                          disabled={analyzing || approving}
                          onClick={() =>
                            void onQuickApprove({
                              draft: result.draft,
                              meta: result.meta,
                              file: selectedFile,
                              metadata: {
                                model: result.meta.model,
                                generatedAt: result.meta.generatedAt,
                                approvedAt: new Date().toISOString(),
                                confidence: result.draft.confidence,
                                editedAfterAi: false,
                                photoQualityNote: result.draft.photoQualityNote,
                              },
                            })
                          }
                        >
                          <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                          {isNew ? "Approve & Post Puppy" : "Approve & Update"}
                        </Button>
                      ) : null}
                    </div>
                  </div>
                </motion.div>
              ) : (
                <div className="flex h-full flex-col justify-center rounded-2xl border border-ink/10 bg-cream/45 p-5 text-sm text-ink/78">
                  <p className="font-semibold text-ink">How AI Quick-Post works</p>
                  <ol className="mt-3 space-y-2 text-xs leading-relaxed text-ink/75">
                    <li>
                      <strong className="text-ink">1. Drop one photo</strong> — Gemini 3.5 inspects
                      coat length, AKC color, markings, and age estimate with live progress.
                    </li>
                    <li>
                      <strong className="text-ink">2. Review &amp; refine</strong> — Every field
                      below autofills automatically while keeping exact weeks old, sex, and health
                      records strictly under your control.
                    </li>
                    <li>
                      <strong className="text-ink">3. One-click approve</strong> — Saves the puppy
                      to Neon Postgres and uploads the original high-res photo to Cloudinary with
                      real-time percentage progress.
                    </li>
                  </ol>
                </div>
              )}
            </div>
          </div>
        </div>
      ) : null}
    </section>
  );
}
