"use client";

import Link from "next/link";
import { Button } from "@/components/ui/Button";

/**
 * Global client error boundary — never exposes internal stack traces,
 * database details, or server internals to visitors.
 */
export default function GlobalError({
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <main className="flex min-h-[70vh] flex-col items-center justify-center bg-cream px-5 py-20 text-center text-ink">
      <p className="kicker text-ink/65">Temporary Interruption</p>
      <h1 className="mt-3 font-sans text-3xl font-bold tracking-[-0.03em] text-ink sm:text-5xl">
        Something went <span className="font-serif font-normal italic">quietly wrong.</span>
      </h1>
      <p className="mt-4 max-w-md text-sm leading-relaxed text-ink/75">
        We couldn&apos;t load this page right now. Please try again or return to our homepage.
      </p>
      <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
        <Button type="button" onClick={() => reset()}>
          Try again
        </Button>
        <Button asChild variant="outline">
          <Link href="/">Return home</Link>
        </Button>
      </div>
    </main>
  );
}
