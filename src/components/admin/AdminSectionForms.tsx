"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/Button";
import {
  createParentAction,
  addHealthClearanceAction,
  createLitterAction,
  updateApplicationStatusAction,
  createTestimonialAction,
  saveSiteSettingsAction,
} from "@/features/admin/actions";
import type { PublicSiteSettings } from "@/features/site/service";

export function AddParentForm() {
  const router = useRouter();
  const [name, setName] = React.useState("");
  const [sex, setSex] = React.useState<"male" | "female">("female");
  const [coatType, setCoatType] = React.useState<"smooth" | "long">("smooth");
  const [coatColor, setCoatColor] = React.useState("");
  const [weightLbs, setWeightLbs] = React.useState("");
  const [akcNumber, setAkcNumber] = React.useState("");
  const [titles, setTitles] = React.useState("");
  const [bio, setBio] = React.useState("");
  const [msg, setMsg] = React.useState<string | null>(null);

  const onSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setMsg(null);
    const res = await createParentAction({
      name,
      sex,
      coatType,
      coatColor,
      weightLbs: weightLbs ? Number(weightLbs) : null,
      akcNumber: akcNumber || null,
      titles: titles || null,
      bio: bio || null,
      isActive: true,
      isPublished: true,
    });
    if (res.ok) {
      setName("");
      setCoatColor("");
      setWeightLbs("");
      setAkcNumber("");
      setTitles("");
      setBio("");
      setMsg("Parent profile created.");
      router.refresh();
    } else {
      setMsg(res.error);
    }
  };

  return (
    <form
      onSubmit={onSubmit}
      className="space-y-4 rounded-xl border border-ink/14 bg-cream-elevated p-6"
    >
      <h2 className="font-serif text-xl font-medium text-ink">Add Parent (Sire or Dam)</h2>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        <input
          required
          placeholder="Call Name *"
          value={name}
          onChange={(e) => setName(e.target.value)}
          className="min-h-11 rounded-lg border border-ink/28 px-3.5 text-sm"
        />
        <select
          value={sex}
          onChange={(e) => setSex(e.target.value as "male" | "female")}
          className="min-h-11 rounded-lg border border-ink/28 px-3.5 text-sm"
        >
          <option value="female">Dam (Female)</option>
          <option value="male">Sire (Male)</option>
        </select>
        <select
          value={coatType}
          onChange={(e) => setCoatType(e.target.value as "smooth" | "long")}
          className="min-h-11 rounded-lg border border-ink/28 px-3.5 text-sm"
        >
          <option value="smooth">Smooth Coat</option>
          <option value="long">Long Coat</option>
        </select>
        <input
          required
          placeholder="Coat Color *"
          value={coatColor}
          onChange={(e) => setCoatColor(e.target.value)}
          className="min-h-11 rounded-lg border border-ink/28 px-3.5 text-sm"
        />
        <input
          type="number"
          step="0.1"
          placeholder="Adult Weight (lbs)"
          value={weightLbs}
          onChange={(e) => setWeightLbs(e.target.value)}
          className="min-h-11 rounded-lg border border-ink/28 px-3.5 text-sm"
        />
        <input
          placeholder="AKC Registration # (optional)"
          value={akcNumber}
          onChange={(e) => setAkcNumber(e.target.value)}
          className="min-h-11 rounded-lg border border-ink/28 px-3.5 text-sm"
        />
        <input
          placeholder="Titles (optional)"
          value={titles}
          onChange={(e) => setTitles(e.target.value)}
          className="min-h-11 rounded-lg border border-ink/28 px-3.5 text-sm sm:col-span-2 lg:col-span-3"
        />
      </div>
      <textarea
        rows={2}
        placeholder="Short biography (optional)"
        value={bio}
        onChange={(e) => setBio(e.target.value)}
        className="w-full rounded-lg border border-ink/28 px-3.5 py-2 text-sm"
      />
      {msg ? <p className="text-sm text-burnt-orange-text">{msg}</p> : null}
      <Button type="submit">Add Parent</Button>
    </form>
  );
}

export function AddClearanceInline({ parentId }: { parentId: string }) {
  const router = useRouter();
  const [testType, setTestType] = React.useState<
    "cardiac" | "patella" | "eye" | "dna_panel" | "other"
  >("cardiac");
  const [registry, setRegistry] = React.useState("OFA");
  const [result, setResult] = React.useState("");
  const [testedDate, setTestedDate] = React.useState(new Date().toISOString().slice(0, 10));

  const onSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await addHealthClearanceAction({
      parentId,
      testType,
      registry,
      result,
      testedDate,
      isPublic: true,
    });
    if (res.ok) {
      setResult("");
      router.refresh();
    }
  };

  return (
    <form onSubmit={onSubmit} className="mt-3 flex flex-wrap gap-2 border-t border-ink/14 pt-3">
      <select
        value={testType}
        onChange={(e) => setTestType(e.target.value as typeof testType)}
        className="min-h-9 rounded-lg border border-ink/28 bg-cream px-2.5 text-xs"
      >
        <option value="cardiac">Cardiac</option>
        <option value="patella">Patella</option>
        <option value="eye">Eye</option>
        <option value="dna_panel">DNA Panel</option>
      </select>
      <input
        required
        placeholder="Registry (e.g. OFA, Embark)"
        value={registry}
        onChange={(e) => setRegistry(e.target.value)}
        className="min-h-9 w-32 rounded-lg border border-ink/28 bg-cream-elevated px-2.5 text-xs"
      />
      <input
        required
        placeholder="Result (e.g. Normal)"
        value={result}
        onChange={(e) => setResult(e.target.value)}
        className="min-h-9 flex-1 rounded-lg border border-ink/28 bg-cream-elevated px-2.5 text-xs"
      />
      <input
        type="date"
        required
        value={testedDate}
        onChange={(e) => setTestedDate(e.target.value)}
        className="min-h-9 rounded-lg border border-ink/28 bg-cream-elevated px-2.5 text-xs"
      />
      <Button type="submit" size="sm" variant="outline">
        Add Clearance
      </Button>
    </form>
  );
}

export function AddLitterForm({
  sires,
  dams,
}: {
  sires: { id: string; name: string }[];
  dams: { id: string; name: string }[];
}) {
  const router = useRouter();
  const [name, setName] = React.useState("");
  const [sireId, setSireId] = React.useState("");
  const [damId, setDamId] = React.useState("");
  const [status, setStatus] = React.useState<"planned" | "expecting" | "born">("planned");
  const [expectedWhelpDate, setExpectedWhelpDate] = React.useState("");
  const [msg, setMsg] = React.useState<string | null>(null);

  const onSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await createLitterAction({
      name,
      sireId: sireId || null,
      damId: damId || null,
      status,
      expectedWhelpDate: expectedWhelpDate || null,
      waitlistOpen: true,
      isPublished: true,
    });
    if (res.ok) {
      setName("");
      setMsg("Litter created and published.");
      router.refresh();
    } else {
      setMsg(res.error);
    }
  };

  return (
    <form
      onSubmit={onSubmit}
      className="space-y-4 rounded-xl border border-ink/14 bg-cream-elevated p-6"
    >
      <h2 className="font-serif text-xl font-medium text-ink">Create Litter</h2>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
        <input
          required
          placeholder="Litter Name *"
          value={name}
          onChange={(e) => setName(e.target.value)}
          className="min-h-11 rounded-lg border border-ink/28 px-3.5 text-sm"
        />
        <select
          value={sireId}
          onChange={(e) => setSireId(e.target.value)}
          className="min-h-11 rounded-lg border border-ink/28 px-3.5 text-sm"
        >
          <option value="">Sire (Optional)</option>
          {sires.map((s) => (
            <option key={s.id} value={s.id}>
              {s.name}
            </option>
          ))}
        </select>
        <select
          value={damId}
          onChange={(e) => setDamId(e.target.value)}
          className="min-h-11 rounded-lg border border-ink/28 px-3.5 text-sm"
        >
          <option value="">Dam (Optional)</option>
          {dams.map((d) => (
            <option key={d.id} value={d.id}>
              {d.name}
            </option>
          ))}
        </select>
        <select
          value={status}
          onChange={(e) => setStatus(e.target.value as typeof status)}
          className="min-h-11 rounded-lg border border-ink/28 px-3.5 text-sm"
        >
          <option value="planned">Planned</option>
          <option value="expecting">Expecting</option>
          <option value="born">Born</option>
        </select>
        <input
          type="date"
          value={expectedWhelpDate}
          onChange={(e) => setExpectedWhelpDate(e.target.value)}
          className="min-h-11 rounded-lg border border-ink/28 px-3.5 text-sm"
        />
      </div>
      {msg ? <p className="text-sm text-burnt-orange-text">{msg}</p> : null}
      <Button type="submit">Add Litter</Button>
    </form>
  );
}

export function ApplicationPipelineRow({
  app,
}: {
  app: {
    id: string;
    fullName: string;
    email: string;
    cityState: string;
    householdSummary: string;
    status: string;
  };
}) {
  const router = useRouter();
  const [status, setStatus] = React.useState(app.status);
  const [sendEmail, setSendEmail] = React.useState(false);
  const [saving, setSaving] = React.useState(false);

  const onSave = async () => {
    setSaving(true);
    await updateApplicationStatusAction({
      applicationId: app.id,
      status,
      sendStatusEmail: sendEmail,
    });
    setSaving(false);
    router.refresh();
  };

  return (
    <div className="rounded-xl border border-ink/14 bg-cream-elevated p-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <p className="font-serif text-lg font-medium text-ink">{app.fullName}</p>
          <p className="text-xs text-ink/72">
            {app.email} · {app.cityState}
          </p>
          <p className="mt-2 text-sm text-ink/85">{app.householdSummary}</p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <select
            aria-label={`Status for ${app.fullName}`}
            value={status}
            onChange={(e) => setStatus(e.target.value)}
            className="min-h-10 rounded-lg border border-ink/28 bg-cream px-3 text-sm"
          >
            <option value="new">New</option>
            <option value="contacted">Contacted</option>
            <option value="interviewed">Interviewed</option>
            <option value="approved">Approved</option>
            <option value="waitlisted">Waitlisted</option>
            <option value="matched">Matched</option>
            <option value="declined">Declined</option>
          </select>
          <label className="flex items-center gap-1.5 text-xs text-ink/85">
            <input
              type="checkbox"
              checked={sendEmail}
              onChange={(e) => setSendEmail(e.target.checked)}
              className="accent-burnt-orange"
            />
            Email family
          </label>
          <Button size="sm" disabled={saving} onClick={onSave}>
            {saving ? "Saving..." : "Update"}
          </Button>
        </div>
      </div>
    </div>
  );
}

export function AddTestimonialForm() {
  const router = useRouter();
  const [familyName, setFamilyName] = React.useState("");
  const [location, setLocation] = React.useState("");
  const [puppyName, setPuppyName] = React.useState("");
  const [quote, setQuote] = React.useState("");
  const [consentVerified, setConsentVerified] = React.useState(false);
  const [isApproved, setIsApproved] = React.useState(false);
  const [msg, setMsg] = React.useState<string | null>(null);

  const onSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await createTestimonialAction({
      familyName,
      location,
      puppyName: puppyName || null,
      quote,
      consentVerified,
      isApproved,
    });
    if (res.ok) {
      setFamilyName("");
      setLocation("");
      setPuppyName("");
      setQuote("");
      setConsentVerified(false);
      setIsApproved(false);
      setMsg("Testimonial saved.");
      router.refresh();
    } else {
      setMsg(res.error);
    }
  };

  return (
    <form
      onSubmit={onSubmit}
      className="space-y-4 rounded-xl border border-ink/14 bg-cream-elevated p-6"
    >
      <h2 className="font-serif text-xl font-medium text-ink">Add Verified Family Note</h2>
      <p className="text-xs text-ink/72">
        Notes appear publicly ONLY when both Consent Verified and Approved are checked.
      </p>
      <div className="grid gap-4 sm:grid-cols-3">
        <input
          required
          placeholder="Family Name *"
          value={familyName}
          onChange={(e) => setFamilyName(e.target.value)}
          className="min-h-11 rounded-lg border border-ink/28 px-3.5 text-sm"
        />
        <input
          required
          placeholder="City, State *"
          value={location}
          onChange={(e) => setLocation(e.target.value)}
          className="min-h-11 rounded-lg border border-ink/28 px-3.5 text-sm"
        />
        <input
          placeholder="Puppy Name (optional)"
          value={puppyName}
          onChange={(e) => setPuppyName(e.target.value)}
          className="min-h-11 rounded-lg border border-ink/28 px-3.5 text-sm"
        />
      </div>
      <textarea
        required
        rows={3}
        placeholder="Family's exact reflection (min 20 chars) *"
        value={quote}
        onChange={(e) => setQuote(e.target.value)}
        className="w-full rounded-lg border border-ink/28 px-3.5 py-2 text-sm"
      />
      <div className="flex flex-wrap gap-6 text-sm">
        <label className="flex items-center gap-2">
          <input
            type="checkbox"
            checked={consentVerified}
            onChange={(e) => setConsentVerified(e.target.checked)}
            className="accent-burnt-orange"
          />
          Written family consent verified
        </label>
        <label className="flex items-center gap-2">
          <input
            type="checkbox"
            checked={isApproved}
            onChange={(e) => setIsApproved(e.target.checked)}
            className="accent-burnt-orange"
          />
          Approved for public display
        </label>
      </div>
      {msg ? <p className="text-sm text-burnt-orange-text">{msg}</p> : null}
      <Button type="submit">Save Family Note</Button>
    </form>
  );
}

export function SiteSettingsForm({ settings }: { settings: PublicSiteSettings }) {
  const router = useRouter();
  const [form, setForm] = React.useState({
    businessName: settings.businessName,
    tagline: settings.tagline,
    locationDisplay: settings.locationDisplay,
    phone: settings.phone,
    email: settings.email,
    responseTime: settings.responseTime,
    stateLicenseNumber: settings.stateLicenseNumber || "",
    akcKennelName: settings.akcKennelName || "",
    clubMemberships: settings.clubMemberships || "",
    physicalMailingAddress: settings.physicalMailingAddress,
    placementFeeRangeNote: settings.placementFeeRangeNote,
    depositTermsSummary: settings.depositTermsSummary,
    legalDisclaimer: settings.legalDisclaimer,
    heroPhotoCredit: settings.heroPhotoCredit || "",
  });
  const [status, setStatus] = React.useState<{ ok: boolean; text: string } | null>(null);

  const onSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await saveSiteSettingsAction({
      ...form,
      stateLicenseNumber: form.stateLicenseNumber || null,
      akcKennelName: form.akcKennelName || null,
      clubMemberships: form.clubMemberships || null,
      heroPhotoCredit: form.heroPhotoCredit || null,
    });
    if (res.ok) {
      setStatus({ ok: true, text: "Settings saved and public site revalidated." });
      router.refresh();
    } else {
      setStatus({ ok: false, text: res.error });
    }
  };

  return (
    <form
      onSubmit={onSubmit}
      className="space-y-6 rounded-xl border border-ink/14 bg-cream-elevated p-6 sm:p-8"
    >
      <div className="grid gap-5 sm:grid-cols-2">
        {[
          { key: "businessName", label: "Business Name" },
          { key: "tagline", label: "Editorial Tagline" },
          { key: "locationDisplay", label: "Public Location (City, State — hidden if blank)" },
          { key: "phone", label: "Public Phone (hidden if blank)" },
          { key: "email", label: "Public Contact Email" },
          { key: "responseTime", label: "Typical Response Time" },
          { key: "stateLicenseNumber", label: "State Breeder License # (shown only if filled)" },
          { key: "akcKennelName", label: "AKC Kennel Name (shown only if filled)" },
          { key: "heroPhotoCredit", label: "Hero Photograph Credit" },
          {
            key: "physicalMailingAddress",
            label: "Physical Mailing Address (hidden if blank)",
          },
        ].map((f) => (
          <div key={f.key}>
            <label htmlFor={`set-${f.key}`} className="block text-sm font-medium text-ink">
              {f.label}
            </label>
            <input
              id={`set-${f.key}`}
              value={form[f.key as keyof typeof form]}
              onChange={(e) => setForm((prev) => ({ ...prev, [f.key]: e.target.value }))}
              className="mt-1.5 min-h-11 w-full rounded-lg border border-ink/28 px-3.5 text-sm text-ink"
            />
          </div>
        ))}
      </div>

      <div className="space-y-4">
        <div>
          <label htmlFor="set-fee-range" className="block text-sm font-medium text-ink">
            Placement Fee Range &amp; Pricing Summary
          </label>
          <textarea
            id="set-fee-range"
            rows={2}
            value={form.placementFeeRangeNote}
            onChange={(e) => setForm((p) => ({ ...p, placementFeeRangeNote: e.target.value }))}
            className="mt-1.5 w-full rounded-lg border border-ink/28 px-3.5 py-2 text-sm"
          />
        </div>
        <div>
          <label htmlFor="set-dep" className="block text-sm font-medium text-ink">
            Deposit Terms Summary
          </label>
          <textarea
            id="set-dep"
            rows={3}
            value={form.depositTermsSummary}
            onChange={(e) => setForm((p) => ({ ...p, depositTermsSummary: e.target.value }))}
            className="mt-1.5 w-full rounded-lg border border-ink/28 px-3.5 py-2 text-sm"
          />
        </div>
        <div>
          <label htmlFor="set-legal" className="block text-sm font-medium text-ink">
            Footer Legal Disclaimer
          </label>
          <textarea
            id="set-legal"
            rows={2}
            value={form.legalDisclaimer}
            onChange={(e) => setForm((p) => ({ ...p, legalDisclaimer: e.target.value }))}
            className="mt-1.5 w-full rounded-lg border border-ink/28 px-3.5 py-2 text-sm"
          />
        </div>
      </div>

      {status ? (
        <p className={`text-sm ${status.ok ? "text-burnt-orange-text" : "text-danger"}`}>
          {status.text}
        </p>
      ) : null}
      <Button type="submit">Save Site Settings</Button>
    </form>
  );
}
