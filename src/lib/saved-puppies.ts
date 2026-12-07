"use client";

import * as React from "react";

const STORAGE_KEY = "chichilicious_saved_puppies_v1";
const CHANGE_EVENT = "chichilicious-saved-puppies-change";
const EMPTY_SLUGS: string[] = [];

let cachedRaw: string | null = null;
let cachedParsed: string[] = EMPTY_SLUGS;

function readSnapshot(): string[] {
  if (typeof window === "undefined") return EMPTY_SLUGS;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (raw === cachedRaw) return cachedParsed;
    cachedRaw = raw;
    if (!raw) {
      cachedParsed = EMPTY_SLUGS;
      return cachedParsed;
    }
    const parsed = JSON.parse(raw);
    cachedParsed = Array.isArray(parsed)
      ? parsed.filter((item): item is string => typeof item === "string")
      : EMPTY_SLUGS;
    return cachedParsed;
  } catch {
    return EMPTY_SLUGS;
  }
}

function subscribe(callback: () => void): () => void {
  if (typeof window === "undefined") return () => {};
  const onStorage = (e: StorageEvent) => {
    if (!e.key || e.key === STORAGE_KEY) callback();
  };
  window.addEventListener("storage", onStorage);
  window.addEventListener(CHANGE_EVENT, callback);
  return () => {
    window.removeEventListener("storage", onStorage);
    window.removeEventListener(CHANGE_EVENT, callback);
  };
}

export function toggleSavedPuppySlug(slug: string): boolean {
  if (typeof window === "undefined") return false;
  const current = readSnapshot();
  const exists = current.includes(slug);
  const next = exists ? current.filter((s) => s !== slug) : [...current, slug];
  try {
    const serialized = JSON.stringify(next);
    window.localStorage.setItem(STORAGE_KEY, serialized);
    cachedRaw = serialized;
    cachedParsed = next;
    window.dispatchEvent(new Event(CHANGE_EVENT));
  } catch {
    // ignore storage quota / private mode failures gracefully
  }
  return !exists;
}

export function useSavedPuppies() {
  const slugs = React.useSyncExternalStore(subscribe, readSnapshot, () => EMPTY_SLUGS);

  const isSaved = React.useCallback((slug: string) => slugs.includes(slug), [slugs]);
  const toggle = React.useCallback((slug: string) => toggleSavedPuppySlug(slug), []);

  return { savedSlugs: slugs, count: slugs.length, isSaved, toggle };
}
