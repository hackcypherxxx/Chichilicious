"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import * as Dialog from "@radix-ui/react-dialog";
import { CheckCircle2, Eye, Mail, PenLine, Send, Sparkles, User, X } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { BrandMark } from "@/components/ui/BrandLogo";
import { AdminPageReveal } from "@/components/admin/AdminMotion";
import { sendClientEmailAction, updateApplicationStatusAction } from "@/features/admin/actions";
import {
  CLIENT_EMAIL_TEMPLATES,
  getClientEmailTemplate,
  type ClientEmailTemplateKey,
} from "@/lib/brevo/client-templates";
import { cn, formatShortDate } from "@/lib/utils";

export interface AdminApplicationView {
  id: string;
  fullName: string;
  email: string;
  phone: string;
  cityState: string;
  puppyName: string | null;
  householdSummary: string;
  experienceWithChihuahuas: string;
  vetReference: string | null;
  preferredSex: string | null;
  preferredCoat: string | null;
  timeline: string | null;
  status: string;
  createdAt: Date | string;
}

export interface AdminInquiryView {
  id: string;
  fullName: string;
  email: string;
  phone: string | null;
  location: string | null;
  puppyName: string | null;
  message: string;
  status: string;
  createdAt: Date | string;
}

export interface AdminWaitlistView {
  id: string;
  email: string;
  fullName: string | null;
  doubleOptInStatus: string;
  consentTimestamp: Date | string;
}

export interface ComposerTarget {
  recipientName: string;
  recipientEmail: string;
  puppyName?: string | null;
  applicationId?: string | null;
  inquiryId?: string | null;
  defaultTemplate?: ClientEmailTemplateKey;
}

const APPLICATION_STATUS_OPTIONS = [
  { value: "new", label: "New" },
  { value: "contacted", label: "Contacted" },
  { value: "interviewed", label: "Interviewed" },
  { value: "approved", label: "Approved" },
  { value: "waitlisted", label: "Waitlisted" },
  { value: "matched", label: "Matched" },
  { value: "declined", label: "Declined" },
] as const;

const STATUS_BADGE_STYLES: Record<string, string> = {
  new: "border-burnt-orange/30 bg-burnt-orange/10 text-burnt-orange-text",
  contacted: "border-ink/18 bg-white text-ink",
  interviewed: "border-ink/18 bg-white text-ink",
  approved: "border-success/30 bg-success-surface text-success",
  matched: "border-success/30 bg-success-surface text-success",
  waitlisted: "border-warning/30 bg-warning-surface text-warning",
  declined: "border-danger/30 bg-danger-surface text-danger",
};

export function ClientEmailComposerDialog({
  open,
  onOpenChange,
  target,
  businessName,
  physicalAddress,
  senderEmail = "info@chichiliciouspuppies.com",
  replyToEmail = "chichiliciouspuppies@gmail.com",
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  target: ComposerTarget | null;
  businessName: string;
  physicalAddress: string;
  senderEmail?: string;
  replyToEmail?: string;
}) {
  const sessionKey = open
    ? `${target?.recipientEmail || "blank"}-${target?.applicationId || ""}-${target?.inquiryId || ""}-${target?.defaultTemplate || ""}`
    : "closed";

  return (
    <Dialog.Root open={open} onOpenChange={onOpenChange}>
      <Dialog.Portal>
        <Dialog.Overlay className="glass-ink fixed inset-0 z-50" />
        <Dialog.Content className="fixed inset-2 z-50 m-auto flex max-h-[94dvh] max-w-4xl flex-col overflow-hidden rounded-[22px] border border-ink/16 bg-cream shadow-[0_32px_90px_-24px_rgba(17,17,17,0.45)] sm:inset-6">
          {open ? (
            <ClientEmailComposerInner
              key={sessionKey}
              target={target}
              businessName={businessName}
              physicalAddress={physicalAddress}
              senderEmail={senderEmail}
              replyToEmail={replyToEmail}
            />
          ) : null}
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}

function ClientEmailComposerInner({
  target,
  businessName,
  physicalAddress,
  senderEmail,
  replyToEmail,
}: {
  target: ComposerTarget | null;
  businessName: string;
  physicalAddress: string;
  senderEmail: string;
  replyToEmail: string;
}) {
  const router = useRouter();
  const initialKey: ClientEmailTemplateKey =
    target?.defaultTemplate || (target?.applicationId ? "application_approved" : "custom_message");
  const initialDef = getClientEmailTemplate(initialKey);
  const initialDraft = initialDef.buildDraft({
    clientName: target?.recipientName || "Friend",
    puppyName: target?.puppyName,
    businessName,
  });

  const [recipientName, setRecipientName] = React.useState(target?.recipientName || "");
  const [recipientEmail, setRecipientEmail] = React.useState(target?.recipientEmail || "");
  const [templateKey, setTemplateKey] = React.useState<ClientEmailTemplateKey>(initialKey);
  const [subject, setSubject] = React.useState(initialDraft.subject);
  const [body, setBody] = React.useState(initialDraft.body);
  const [calloutNote, setCalloutNote] = React.useState(initialDraft.calloutNote);
  const [ctaLabel, setCtaLabel] = React.useState(initialDraft.ctaLabel);
  const [ctaPath, setCtaPath] = React.useState(initialDraft.ctaPath);
  const [updateStatus, setUpdateStatus] = React.useState(Boolean(target?.applicationId));
  const [nextStatus, setNextStatus] = React.useState<string>(
    initialDef.suggestedStatus || "approved"
  );
  const [viewMode, setViewMode] = React.useState<"write" | "preview">("write");
  const [sending, setSending] = React.useState(false);
  const [result, setResult] = React.useState<{ ok: boolean; text: string } | null>(null);

  const applyTemplate = React.useCallback(
    (key: ClientEmailTemplateKey, nameVal: string, puppyVal?: string | null) => {
      const def = getClientEmailTemplate(key);
      const draft = def.buildDraft({
        clientName: nameVal || "Friend",
        puppyName: puppyVal,
        businessName,
      });
      setTemplateKey(key);
      setSubject(draft.subject);
      setBody(draft.body);
      setCalloutNote(draft.calloutNote);
      setCtaLabel(draft.ctaLabel);
      setCtaPath(draft.ctaPath);
      if (def.suggestedStatus) {
        setNextStatus(def.suggestedStatus);
      }
      setResult(null);
    },
    [businessName]
  );

  const handleSend = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!recipientEmail.trim() || !recipientName.trim() || !subject.trim() || !body.trim()) {
      setResult({
        ok: false,
        text: "Please enter recipient name, email address, subject line, and message.",
      });
      return;
    }

    setSending(true);
    setResult(null);
    try {
      const res = await sendClientEmailAction({
        recipientEmail: recipientEmail.trim(),
        recipientName: recipientName.trim(),
        subject: subject.trim(),
        body: body.trim(),
        templateKey,
        calloutNote: calloutNote.trim() || null,
        ctaLabel: ctaLabel.trim() || null,
        ctaPath: ctaPath.trim() || null,
        applicationId: target?.applicationId || null,
        inquiryId: target?.inquiryId || null,
        updateApplicationStatusTo: target?.applicationId && updateStatus ? nextStatus : null,
      });

      if (!res.ok) {
        setResult({ ok: false, text: res.error });
        return;
      }

      setResult({
        ok: true,
        text: res.simulated
          ? `Email logged (Brevo preview mode — add BREVO_API_KEY in env for live inbox delivery).`
          : `Professional email delivered to ${recipientEmail.trim()} via Brevo!`,
      });
      router.refresh();
    } catch (err) {
      setResult({
        ok: false,
        text: err instanceof Error ? err.message : "Unable to send email right now.",
      });
    } finally {
      setSending(false);
    }
  };

  const previewParagraphs = body
    .replace(/\r\n/g, "\n")
    .split(/\n{2,}/)
    .map((p) => p.trim())
    .filter(Boolean);

  return (
    <>
      {/* Header */}
      <div className="flex items-center justify-between gap-3 border-b border-ink/12 bg-cream-elevated px-5 py-4 sm:px-7">
        <div className="min-w-0">
          <p className="kicker text-burnt-orange-text">Brevo Branded Stationery</p>
          <Dialog.Title className="mt-0.5 truncate font-serif text-xl font-medium text-ink sm:text-2xl">
            Client Adoption Email Studio
          </Dialog.Title>
        </div>
        <div className="flex items-center gap-2">
          <div className="inline-flex rounded-full border border-ink/14 bg-cream p-0.5 text-xs">
            <button
              type="button"
              onClick={() => setViewMode("write")}
              className={cn(
                "inline-flex min-h-8 items-center gap-1.5 rounded-full px-3 font-medium transition-colors",
                viewMode === "write" ? "bg-ink text-cream" : "text-ink/72 hover:text-ink"
              )}
            >
              <PenLine className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Compose</span>
            </button>
            <button
              type="button"
              onClick={() => setViewMode("preview")}
              className={cn(
                "inline-flex min-h-8 items-center gap-1.5 rounded-full px-3 font-medium transition-colors",
                viewMode === "preview" ? "bg-ink text-cream" : "text-ink/72 hover:text-ink"
              )}
            >
              <Eye className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Preview</span>
            </button>
          </div>
          <Dialog.Close asChild>
            <button
              type="button"
              aria-label="Close email composer"
              className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-ink/14 bg-white text-ink transition-colors hover:bg-cream-subtle"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          </Dialog.Close>
        </div>
      </div>

      {/* Body */}
      <form onSubmit={handleSend} className="flex min-h-0 flex-1 flex-col">
        <div className="flex-1 space-y-5 overflow-y-auto px-5 py-5 sm:px-7">
          {/* Premade & Custom Template Picker */}
          <div>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="text-xs font-semibold uppercase tracking-[0.14em] text-ink/70">
                Premade Professional Templates &amp; Custom
              </p>
              <span className="text-[11px] text-ink/60">
                Pick a premade template to auto-fill, or choose Custom Email
              </span>
            </div>
            <div className="mt-2.5 flex flex-wrap gap-1.5">
              {CLIENT_EMAIL_TEMPLATES.map((tpl) => {
                const active = templateKey === tpl.key;
                return (
                  <button
                    key={tpl.key}
                    type="button"
                    onClick={() => applyTemplate(tpl.key, recipientName, target?.puppyName)}
                    className={cn(
                      "inline-flex min-h-9 items-center gap-1.5 rounded-full border px-3.5 text-xs font-medium transition-all",
                      active
                        ? "border-ink bg-ink text-cream shadow-xs"
                        : tpl.category === "Custom"
                          ? "border-burnt-orange/40 bg-burnt-orange/10 text-burnt-orange-text hover:bg-burnt-orange/18"
                          : "border-ink/16 bg-white text-ink/80 hover:border-burnt-orange hover:text-burnt-orange-text"
                    )}
                  >
                    {tpl.category === "Custom" ? (
                      <PenLine className="h-3 w-3" aria-hidden="true" />
                    ) : (
                      <Sparkles className="h-3 w-3 text-burnt-orange" aria-hidden="true" />
                    )}
                    <span>{tpl.shortLabel}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {viewMode === "write" ? (
            <div className="space-y-4">
              <div className="grid gap-3.5 sm:grid-cols-2">
                <div>
                  <label htmlFor="em-name" className="block text-xs font-medium text-ink">
                    Client Name *
                  </label>
                  <input
                    id="em-name"
                    required
                    value={recipientName}
                    onChange={(e) => setRecipientName(e.target.value)}
                    placeholder="e.g. Sarah Johnson"
                    className="mt-1 min-h-11 w-full rounded-xl border border-ink/20 bg-white px-3.5 text-sm text-ink"
                  />
                </div>
                <div>
                  <label htmlFor="em-to" className="block text-xs font-medium text-ink">
                    Client Email *
                  </label>
                  <input
                    id="em-to"
                    type="email"
                    required
                    value={recipientEmail}
                    onChange={(e) => setRecipientEmail(e.target.value)}
                    placeholder="client@example.com"
                    className="mt-1 min-h-11 w-full rounded-xl border border-ink/20 bg-white px-3.5 text-sm text-ink"
                  />
                </div>
              </div>

              <div>
                <label htmlFor="em-subject" className="block text-xs font-medium text-ink">
                  Email Subject Line *
                </label>
                <input
                  id="em-subject"
                  required
                  value={subject}
                  onChange={(e) => setSubject(e.target.value)}
                  placeholder="Write a warm, clear subject line"
                  className="mt-1 min-h-11 w-full rounded-xl border border-ink/20 bg-white px-3.5 text-sm font-medium text-ink"
                />
              </div>

              <div>
                <label htmlFor="em-body" className="block text-xs font-medium text-ink">
                  Message Body * (separate paragraphs with a blank line)
                </label>
                <textarea
                  id="em-body"
                  required
                  rows={9}
                  value={body}
                  onChange={(e) => setBody(e.target.value)}
                  placeholder="Write your personalized message to the family..."
                  className="mt-1 w-full rounded-xl border border-ink/20 bg-white px-3.5 py-3 text-sm leading-relaxed text-ink"
                />
              </div>

              <div className="grid gap-3.5 sm:grid-cols-2">
                <div className="sm:col-span-2">
                  <label htmlFor="em-callout" className="block text-xs font-medium text-ink">
                    Highlighted Next-Step Box (Optional)
                  </label>
                  <input
                    id="em-callout"
                    value={calloutNote}
                    onChange={(e) => setCalloutNote(e.target.value)}
                    placeholder="Optional callout note highlighted in a cream accent card"
                    className="mt-1 min-h-10 w-full rounded-xl border border-ink/18 bg-white px-3.5 text-sm text-ink"
                  />
                </div>
                <div>
                  <label htmlFor="em-cta-label" className="block text-xs font-medium text-ink">
                    Button Label (Optional)
                  </label>
                  <input
                    id="em-cta-label"
                    value={ctaLabel}
                    onChange={(e) => setCtaLabel(e.target.value)}
                    placeholder="e.g. Review Our Placement Process"
                    className="mt-1 min-h-10 w-full rounded-xl border border-ink/18 bg-white px-3.5 text-sm text-ink"
                  />
                </div>
                <div>
                  <label htmlFor="em-cta-path" className="block text-xs font-medium text-ink">
                    Button Link Path (Optional)
                  </label>
                  <input
                    id="em-cta-path"
                    value={ctaPath}
                    onChange={(e) => setCtaPath(e.target.value)}
                    placeholder="e.g. /puppies or /placement-process"
                    className="mt-1 min-h-10 w-full rounded-xl border border-ink/18 bg-white px-3.5 text-sm text-ink"
                  />
                </div>
              </div>

              {target?.applicationId ? (
                <div className="flex flex-wrap items-center gap-3 rounded-xl border border-ink/12 bg-cream-elevated px-4 py-3 text-xs">
                  <label className="inline-flex cursor-pointer items-center gap-2 font-medium text-ink">
                    <input
                      type="checkbox"
                      checked={updateStatus}
                      onChange={(e) => setUpdateStatus(e.target.checked)}
                      className="h-4 w-4 accent-burnt-orange"
                    />
                    Also update application status to:
                  </label>
                  <select
                    value={nextStatus}
                    disabled={!updateStatus}
                    onChange={(e) => setNextStatus(e.target.value)}
                    className="min-h-9 rounded-lg border border-ink/20 bg-white px-2.5 text-xs font-medium text-ink disabled:opacity-50"
                  >
                    {APPLICATION_STATUS_OPTIONS.map((opt) => (
                      <option key={opt.value} value={opt.value}>
                        {opt.label}
                      </option>
                    ))}
                  </select>
                </div>
              ) : null}
            </div>
          ) : (
            /* Ultra-Premium Luxury Maison Live Stationery Preview */
            <div className="rounded-2xl border border-ink/14 bg-[#EBE4D6] p-3.5 sm:p-6">
              {/* Envelope Metadata Bar */}
              <div className="mx-auto mb-3.5 max-w-[600px] rounded-xl border border-ink/12 bg-white/85 px-4 py-2.5 text-xs text-ink/75">
                <p>
                  <strong className="text-ink">From:</strong> {businessName} &lt;{senderEmail}&gt;
                </p>
                <p className="mt-0.5">
                  <strong className="text-ink">To:</strong> {recipientName || "Client"} &lt;
                  {recipientEmail || "client@example.com"}&gt; &middot;{" "}
                  <strong className="text-ink">Reply-To:</strong> {replyToEmail}
                </p>
              </div>

              <div className="mx-auto max-w-[600px] overflow-hidden rounded-2xl border border-[#DBD2C0] bg-[#FAF7F1] shadow-[0_24px_60px_-28px_rgba(17,17,17,0.38)]">
                {/* Burnt Orange Luxury Top Accent Bar */}
                <div className="h-1 w-full bg-burnt-orange" />

                {/* Deep Ink Black Architectural Masthead with Official Crest Logo */}
                <div className="flex flex-wrap items-center justify-between gap-3 bg-[#111111] px-6 py-5 sm:px-8">
                  <div className="flex items-center gap-3.5">
                    <BrandMark surface="dark" className="h-11 w-11 shrink-0" />
                    <div>
                      <p className="font-sans text-[22px] leading-none font-bold tracking-[-0.04em] text-[#F9F6EF]">
                        chichi<span className="text-burnt-orange">.</span>
                      </p>
                      <p className="mt-1 text-[10px] font-semibold uppercase tracking-[0.2em] text-[#B9B1A3]">
                        {businessName}
                      </p>
                    </div>
                  </div>
                  <span className="rounded-full border border-[#302D28] bg-[#1D1B18] px-3 py-1 text-[10px] font-semibold uppercase tracking-[0.16em] text-[#E8E0D2]">
                    Breeder Concierge
                  </span>
                </div>

                {/* Sunlit Editorial Chihuahua Banner Strip */}
                {templateKey !== "application_declined" ? (
                  <div className="relative h-36 w-full overflow-hidden border-b-2 border-burnt-orange bg-[#111111] sm:h-48">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src="/images/editorial/philosophy-home.jpg"
                      alt="American Chihuahua editorial banner"
                      className="h-full w-full object-cover object-center"
                    />
                  </div>
                ) : null}

                {/* Ivory Luxury Letter Sheet */}
                <div className="px-6 py-7 sm:px-9 sm:py-8">
                  <p className="text-[10.5px] font-bold uppercase tracking-[0.2em] text-burnt-orange-text">
                    Personal Correspondence
                  </p>
                  <h3 className="mt-2 font-serif text-2xl leading-tight font-normal text-ink sm:text-[28px]">
                    {subject || "(No subject yet)"}
                  </h3>
                  <div className="mt-3.5 h-0.5 w-10 bg-burnt-orange" />

                  <div className="mt-5 space-y-4 text-[15px] leading-[1.72] text-[#22201D]">
                    {previewParagraphs.map((para, i) => (
                      <p key={i} className="whitespace-pre-line">
                        {para}
                      </p>
                    ))}
                  </div>

                  {calloutNote.trim() ? (
                    <div className="mt-6 rounded-xl border border-[#E2D9C8] border-l-[3px] border-l-burnt-orange bg-[#F3EEE3] px-5 py-4 text-xs leading-relaxed text-ink">
                      <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-[#8E3410]">
                        Next Step &amp; Helpful Note
                      </p>
                      <p className="mt-1.5 text-[13.5px] text-ink/90">{calloutNote}</p>
                    </div>
                  ) : null}

                  {ctaLabel.trim() ? (
                    <div className="mt-6">
                      <span className="inline-block rounded-full bg-[#111111] px-6 py-3 text-xs font-semibold uppercase tracking-[0.08em] text-[#FAF7F1]">
                        {ctaLabel} &rarr;
                      </span>
                    </div>
                  ) : null}

                  {/* 3-Pillar Stewardship Bar */}
                  <div className="mt-7 grid grid-cols-3 gap-3 rounded-xl border border-[#E4DCCB] bg-[#F4EFE4] p-3.5 text-left">
                    <div>
                      <p className="text-[9.5px] font-bold uppercase tracking-[0.14em] text-ink">
                        Home Raised
                      </p>
                      <p className="mt-0.5 text-[11px] leading-snug text-ink/65">
                        12 weeks gentle socialization
                      </p>
                    </div>
                    <div>
                      <p className="text-[9.5px] font-bold uppercase tracking-[0.14em] text-ink">
                        Vet Cleared
                      </p>
                      <p className="mt-0.5 text-[11px] leading-snug text-ink/65">
                        Licensed exam &amp; guarantee
                      </p>
                    </div>
                    <div>
                      <p className="text-[9.5px] font-bold uppercase tracking-[0.14em] text-ink">
                        Lifetime Care
                      </p>
                      <p className="mt-0.5 text-[11px] leading-snug text-ink/65">
                        Personal breeder support
                      </p>
                    </div>
                  </div>

                  <hr className="my-6 border-[#E3DAC8]" />

                  {/* Breeder Concierge Signature */}
                  <p className="font-serif text-sm italic text-[#57524A]">
                    With warmth &amp; appreciation,
                  </p>
                  <p className="mt-0.5 font-serif text-xl font-semibold text-ink">{businessName}</p>
                  <p className="mt-1 text-xs text-[#555048]">
                    Direct Breeder Concierge &middot;{" "}
                    <span className="font-semibold text-burnt-orange-text">{replyToEmail}</span>
                  </p>
                </div>

                {/* Dark Ink Colophon Footer */}
                <div className="bg-[#141311] px-6 py-5 text-[#CFC7B8] sm:px-8">
                  <p className="text-[10px] font-medium uppercase tracking-[0.14em] text-[#E8E0D2]">
                    Available Puppies &nbsp;&bull;&nbsp; Meet the Parents &nbsp;&bull;&nbsp;
                    Upcoming Litters &nbsp;&bull;&nbsp; Placement Guide
                  </p>
                  <p className="mt-2.5 text-[11px] leading-relaxed text-[#9B9386]">
                    Sent on behalf of {businessName} ({replyToEmail}) &middot;{" "}
                    {physicalAddress && !physicalAddress.includes("[")
                      ? physicalAddress
                      : "Private Home-Raised American Chihuahua Nursery"}
                  </p>
                </div>
              </div>
            </div>
          )}

          {result ? (
            <div
              role="status"
              className={cn(
                "flex items-center gap-2 rounded-xl border px-4 py-3 text-sm font-medium",
                result.ok
                  ? "border-success/30 bg-success-surface text-success"
                  : "border-danger/30 bg-danger-surface text-danger"
              )}
            >
              {result.ok ? <CheckCircle2 className="h-4 w-4 shrink-0" /> : null}
              <span>{result.text}</span>
            </div>
          ) : null}
        </div>

        {/* Footer Actions */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-ink/12 bg-cream-elevated px-5 py-3.5 sm:px-7">
          <p className="text-xs text-ink/65">
            Sending via Brevo from <strong className="text-ink">{senderEmail}</strong> · Replies go
            to <strong className="text-ink">{replyToEmail}</strong>.
          </p>
          <div className="flex items-center gap-2">
            <Dialog.Close asChild>
              <Button type="button" variant="ghost">
                Close
              </Button>
            </Dialog.Close>
            <Button type="submit" disabled={sending}>
              <Send className="h-4 w-4" aria-hidden="true" />
              {sending ? "Sending Email..." : "Send Professional Email"}
            </Button>
          </div>
        </div>
      </form>
    </>
  );
}

export function QuickComposeEmailButton({
  businessName,
  physicalAddress,
  senderEmail = "info@chichiliciouspuppies.com",
  replyToEmail = "chichiliciouspuppies@gmail.com",
  label = "Compose Client Email",
}: {
  businessName: string;
  physicalAddress: string;
  senderEmail?: string;
  replyToEmail?: string;
  label?: string;
}) {
  const [open, setOpen] = React.useState(false);
  return (
    <>
      <Button type="button" onClick={() => setOpen(true)}>
        <Mail className="h-4 w-4" aria-hidden="true" />
        {label}
      </Button>
      <ClientEmailComposerDialog
        open={open}
        onOpenChange={setOpen}
        target={{
          recipientName: "",
          recipientEmail: "",
          defaultTemplate: "application_approved",
        }}
        businessName={businessName}
        physicalAddress={physicalAddress}
        senderEmail={senderEmail}
        replyToEmail={replyToEmail}
      />
    </>
  );
}

export function AdminInquiriesEmailHub({
  applications,
  inquiries,
  waitlist,
  businessName,
  physicalAddress,
  senderEmail = "info@chichiliciouspuppies.com",
  replyToEmail = "chichiliciouspuppies@gmail.com",
}: {
  applications: AdminApplicationView[];
  inquiries: AdminInquiryView[];
  waitlist: AdminWaitlistView[];
  businessName: string;
  physicalAddress: string;
  senderEmail?: string;
  replyToEmail?: string;
}) {
  const router = useRouter();
  const [composerOpen, setComposerOpen] = React.useState(false);
  const [composerTarget, setComposerTarget] = React.useState<ComposerTarget | null>(null);
  const [statusMap, setStatusMap] = React.useState<Record<string, string>>(() =>
    Object.fromEntries(applications.map((a) => [a.id, a.status]))
  );
  const [savingStatusId, setSavingStatusId] = React.useState<string | null>(null);

  const openComposer = (target: ComposerTarget) => {
    setComposerTarget(target);
    setComposerOpen(true);
  };

  const handleQuickStatusSave = async (appId: string) => {
    const next = statusMap[appId];
    if (!next) return;
    setSavingStatusId(appId);
    try {
      await updateApplicationStatusAction({
        applicationId: appId,
        status: next,
        sendStatusEmail: false,
      });
      router.refresh();
    } finally {
      setSavingStatusId(null);
    }
  };

  return (
    <AdminPageReveal className="space-y-10">
      <div className="flex flex-col gap-4 border-b border-ink/14 pb-6 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="kicker text-burnt-orange-text">Family Pipeline &amp; Brevo Mail Studio</p>
          <h1 className="mt-1.5 font-serif text-3xl font-normal text-ink sm:text-4xl">
            Applications, Inquiries &amp; <span className="italic font-light">Client Emails</span>
          </h1>
          <p className="mt-1 max-w-2xl text-sm text-ink/75">
            Adoption applicants automatically receive a branded confirmation email. Send premade
            approval, video-visit, waitlist, or custom personal emails directly from here.
          </p>
        </div>
        <Button
          type="button"
          size="lg"
          onClick={() =>
            openComposer({
              recipientName: "",
              recipientEmail: "",
              defaultTemplate: "custom_message",
            })
          }
          className="w-full shrink-0 sm:w-auto"
        >
          <Mail className="h-4 w-4" aria-hidden="true" />
          Compose Custom Email
        </Button>
      </div>

      {/* Applications Pipeline */}
      <section className="space-y-4">
        <div className="flex items-baseline justify-between gap-3">
          <h2 className="font-serif text-2xl font-medium text-ink">
            Adoption Applications ({applications.length})
          </h2>
          <span className="text-xs text-ink/60">Auto-confirmed upon submission</span>
        </div>

        {applications.length === 0 ? (
          <div className="rounded-2xl border border-ink/14 bg-cream-elevated p-6 text-sm text-ink/72">
            No family adoption applications submitted yet. You can still send a premade or custom
            email anytime using the button above.
          </div>
        ) : (
          <div className="space-y-4">
            {applications.map((app) => {
              const currentStatus = statusMap[app.id] ?? app.status;
              return (
                <article
                  key={app.id}
                  className="rounded-2xl border border-ink/14 bg-cream-elevated p-5 shadow-[0_12px_30px_-24px_rgba(17,17,17,0.18)] sm:p-6"
                >
                  <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
                    <div className="min-w-0 flex-1 space-y-2.5">
                      <div className="flex flex-wrap items-center gap-2.5">
                        <span className="inline-flex h-8 w-8 items-center justify-center rounded-full bg-ink text-xs font-semibold text-cream">
                          <User className="h-4 w-4" aria-hidden="true" />
                        </span>
                        <h3 className="font-serif text-xl font-medium text-ink">{app.fullName}</h3>
                        <span
                          className={cn(
                            "rounded-full border px-2.5 py-0.5 text-[11px] font-semibold capitalize",
                            STATUS_BADGE_STYLES[app.status] || "border-ink/16 bg-cream text-ink"
                          )}
                        >
                          {app.status}
                        </span>
                        {app.puppyName ? (
                          <span className="rounded-full border border-burnt-orange/25 bg-burnt-orange/10 px-2.5 py-0.5 text-[11px] font-medium text-burnt-orange-text">
                            Interested in {app.puppyName}
                          </span>
                        ) : null}
                      </div>

                      <p className="text-xs text-ink/72">
                        {app.email} · {app.phone} · {app.cityState} · Applied{" "}
                        {formatShortDate(app.createdAt)}
                      </p>

                      <div className="grid gap-3 rounded-xl border border-ink/10 bg-white/80 p-4 text-sm sm:grid-cols-2">
                        <div>
                          <p className="text-[10px] font-semibold uppercase tracking-[0.14em] text-ink/55">
                            Household &amp; Schedule
                          </p>
                          <p className="mt-1 leading-relaxed text-ink/85">{app.householdSummary}</p>
                        </div>
                        <div>
                          <p className="text-[10px] font-semibold uppercase tracking-[0.14em] text-ink/55">
                            Chihuahua Experience &amp; Preferences
                          </p>
                          <p className="mt-1 leading-relaxed text-ink/85">
                            {app.experienceWithChihuahuas}
                          </p>
                          <p className="mt-2 text-xs text-ink/65">
                            Sex:{" "}
                            <span className="capitalize">
                              {(app.preferredSex || "any").replace("_", " ")}
                            </span>{" "}
                            · Coat:{" "}
                            <span className="capitalize">
                              {(app.preferredCoat || "any").replace("_", " ")}
                            </span>
                            {app.timeline ? ` · Timeline: ${app.timeline}` : ""}
                          </p>
                          {app.vetReference ? (
                            <p className="mt-1 text-xs text-ink/65">Vet Ref: {app.vetReference}</p>
                          ) : null}
                        </div>
                      </div>
                    </div>

                    {/* Right Action Column */}
                    <div className="flex flex-col gap-2.5 sm:flex-row sm:flex-wrap lg:w-64 lg:shrink-0 lg:flex-col">
                      <Button
                        type="button"
                        onClick={() =>
                          openComposer({
                            recipientName: app.fullName,
                            recipientEmail: app.email,
                            puppyName: app.puppyName,
                            applicationId: app.id,
                            defaultTemplate: "application_approved",
                          })
                        }
                        className="w-full"
                      >
                        <Mail className="h-4 w-4" aria-hidden="true" />
                        Email Client
                      </Button>

                      <div className="flex items-center gap-2">
                        <select
                          aria-label={`Pipeline status for ${app.fullName}`}
                          value={currentStatus}
                          onChange={(e) =>
                            setStatusMap((prev) => ({ ...prev, [app.id]: e.target.value }))
                          }
                          className="min-h-10 flex-1 rounded-xl border border-ink/20 bg-white px-3 text-xs font-medium text-ink"
                        >
                          {APPLICATION_STATUS_OPTIONS.map((opt) => (
                            <option key={opt.value} value={opt.value}>
                              {opt.label}
                            </option>
                          ))}
                        </select>
                        <Button
                          type="button"
                          size="sm"
                          variant="outline"
                          disabled={savingStatusId === app.id}
                          onClick={() => void handleQuickStatusSave(app.id)}
                        >
                          {savingStatusId === app.id ? "..." : "Save"}
                        </Button>
                      </div>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>

      {/* Direct Inquiries */}
      <section className="space-y-4">
        <h2 className="font-serif text-2xl font-medium text-ink">
          Direct Inquiries ({inquiries.length})
        </h2>
        {inquiries.length === 0 ? (
          <div className="rounded-2xl border border-ink/14 bg-cream-elevated p-6 text-sm text-ink/72">
            No direct inquiries received yet.
          </div>
        ) : (
          <div className="space-y-3">
            {inquiries.map((inq) => (
              <div key={inq.id} className="rounded-2xl border border-ink/14 bg-cream-elevated p-5">
                <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <p className="font-serif text-lg font-medium text-ink">{inq.fullName}</p>
                      {inq.puppyName ? (
                        <span className="rounded-full bg-burnt-orange/10 px-2.5 py-0.5 text-[11px] font-medium text-burnt-orange-text">
                          Re: {inq.puppyName}
                        </span>
                      ) : null}
                    </div>
                    <p className="text-xs text-ink/72">
                      {inq.email}
                      {inq.phone ? ` · ${inq.phone}` : ""}
                      {inq.location ? ` · ${inq.location}` : ""} · {formatShortDate(inq.createdAt)}
                    </p>
                  </div>
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    onClick={() =>
                      openComposer({
                        recipientName: inq.fullName,
                        recipientEmail: inq.email,
                        puppyName: inq.puppyName,
                        inquiryId: inq.id,
                        defaultTemplate: "application_followup",
                      })
                    }
                    className="w-fit shrink-0"
                  >
                    <Mail className="h-3.5 w-3.5" aria-hidden="true" />
                    Reply via Email Studio
                  </Button>
                </div>
                <p className="mt-3 text-sm leading-relaxed text-ink/85">{inq.message}</p>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Double Opt-In Waitlist */}
      <section className="space-y-4">
        <h2 className="font-serif text-2xl font-medium text-ink">
          Double Opt-In Waitlist ({waitlist.length})
        </h2>
        <div className="overflow-x-auto rounded-2xl border border-ink/14 bg-cream-elevated">
          <table className="w-full min-w-[540px] text-left text-sm">
            <thead className="border-b border-ink/14 bg-cream text-xs uppercase text-ink/72">
              <tr>
                <th className="px-4 py-3">Email</th>
                <th className="px-4 py-3">Name</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3">Consent Date</th>
                <th className="px-4 py-3 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-ink/12">
              {waitlist.length === 0 ? (
                <tr>
                  <td colSpan={5} className="px-4 py-6 text-center text-ink/72">
                    No waitlist subscribers yet.
                  </td>
                </tr>
              ) : (
                waitlist.map((w) => (
                  <tr key={w.id}>
                    <td className="px-4 py-3 font-medium">{w.email}</td>
                    <td className="px-4 py-3">{w.fullName || "—"}</td>
                    <td className="px-4 py-3 capitalize">{w.doubleOptInStatus}</td>
                    <td className="px-4 py-3">{formatShortDate(w.consentTimestamp)}</td>
                    <td className="px-4 py-3 text-right">
                      <button
                        type="button"
                        onClick={() =>
                          openComposer({
                            recipientName: w.fullName || "Friend",
                            recipientEmail: w.email,
                            defaultTemplate: "waitlist_placement",
                          })
                        }
                        className="text-xs font-semibold text-burnt-orange-text hover:underline"
                      >
                        Email
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </section>

      <ClientEmailComposerDialog
        open={composerOpen}
        onOpenChange={setComposerOpen}
        target={composerTarget}
        businessName={businessName}
        physicalAddress={physicalAddress}
        senderEmail={senderEmail}
        replyToEmail={replyToEmail}
      />
    </AdminPageReveal>
  );
}
