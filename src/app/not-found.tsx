import Link from "next/link";
import { Button } from "@/components/ui/Button";

export default function NotFound() {
  return (
    <main className="flex min-h-[70vh] flex-col items-center justify-center bg-cream px-5 py-20 text-center text-ink">
      <p className="kicker text-ink/65">Page Not Found</p>
      <h1 className="mt-3 font-sans text-4xl font-bold tracking-[-0.03em] text-ink sm:text-5xl">
        This page could not <span className="font-serif font-normal italic">be found.</span>
      </h1>
      <p className="mt-4 max-w-md text-sm leading-relaxed text-ink/75">
        The link you followed may have moved or is no longer available.
      </p>
      <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
        <Button asChild>
          <Link href="/">Return home</Link>
        </Button>
        <Button asChild variant="outline">
          <Link href="/puppies">Explore puppies</Link>
        </Button>
      </div>
    </main>
  );
}
