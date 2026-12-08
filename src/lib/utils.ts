import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]): string {
  return twMerge(clsx(inputs));
}

export function slugify(input: string): string {
  return input
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 80);
}

export function formatCurrencyCents(cents: number | null | undefined): string {
  if (typeof cents !== "number" || Number.isNaN(cents)) return "";
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    maximumFractionDigits: cents % 100 === 0 ? 0 : 2,
  }).format(cents / 100);
}

/**
 * Compute integer age in weeks from a date of birth string (YYYY-MM-DD) or Date.
 */
export function computeWeeksFromDob(dob: string | Date, now: Date = new Date()): number {
  const birthDate = typeof dob === "string" ? new Date(`${dob}T00:00:00Z`) : dob;
  if (Number.isNaN(birthDate.getTime())) return 8;
  const diffMs = now.getTime() - birthDate.getTime();
  if (diffMs <= 0) return 0;
  return Math.max(0, Math.round(diffMs / (1000 * 60 * 60 * 24 * 7)));
}

/**
 * Compute an ISO YYYY-MM-DD date of birth string from an age in weeks
 * so stored database dates stay accurate and advance automatically each week.
 */
export function computeDobFromWeeks(weeksOld: number, now: Date = new Date()): string {
  const safeWeeks = Math.max(0, Math.min(260, Math.round(Number(weeksOld) || 0)));
  const dobMs = now.getTime() - safeWeeks * 7 * 24 * 60 * 60 * 1000;
  return new Date(dobMs).toISOString().slice(0, 10);
}

/**
 * Compute human-readable age in weeks from a date of birth string (YYYY-MM-DD) or Date.
 * Age is NEVER stored statically; always computed at render time.
 */
export function computeAgeFromDob(dob: string | Date, now: Date = new Date()): string {
  const birthDate = typeof dob === "string" ? new Date(`${dob}T00:00:00Z`) : dob;
  if (Number.isNaN(birthDate.getTime())) return "Age unavailable";

  const diffMs = now.getTime() - birthDate.getTime();
  if (diffMs < 0) return "Upcoming";

  const totalDays = Math.floor(diffMs / (1000 * 60 * 60 * 24));
  const weeks = Math.round(totalDays / 7);

  if (totalDays < 7) {
    return totalDays <= 1 ? "Under 1 week old" : `${totalDays} days old`;
  }
  if (weeks <= 52) {
    return `${weeks} ${weeks === 1 ? "week" : "weeks"} old`;
  }
  const years = Math.floor(weeks / 52);
  const remWeeks = weeks % 52;
  if (remWeeks < 4) {
    return `${years} ${years === 1 ? "year" : "years"} old`;
  }
  return `${years} yr ${Math.floor(remWeeks / 4)} mo`;
}

export function formatDisplayDate(value: string | Date | null | undefined): string {
  if (!value) return "—";
  const date = typeof value === "string" ? new Date(value) : value;
  if (Number.isNaN(date.getTime())) return "—";
  return new Intl.DateTimeFormat("en-US", {
    month: "long",
    day: "numeric",
    year: "numeric",
  }).format(date);
}

export function formatShortDate(value: string | Date | null | undefined): string {
  if (!value) return "—";
  const date = typeof value === "string" ? new Date(value) : value;
  if (Number.isNaN(date.getTime())) return "—";
  return new Intl.DateTimeFormat("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  }).format(date);
}

/**
 * Escape HTML entities to prevent injection in emails or plain-text templates.
 */
export function escapeHtml(input: string): string {
  return input
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

/**
 * Strip CR/LF control characters to prevent SMTP/email header injection.
 */
export function sanitizeHeaderValue(input: string): string {
  return input.replace(/[\r\n\t]+/g, " ").trim();
}

/**
 * Returns the trimmed string when a real contact or location value has been
 * provided, or null when blank or still an unconfigured bracketed placeholder.
 */
export function getProvidedValue(value: string | null | undefined): string | null {
  if (!value) return null;
  const trimmed = value.trim();
  if (!trimmed || trimmed.includes("[") || trimmed.includes("]")) return null;
  return trimmed;
}
