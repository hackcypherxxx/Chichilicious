import type { Metadata } from "next";
import { Suspense } from "react";
import Link from "next/link";
import { redirect } from "next/navigation";
import { getAdminSession, isLocalPreviewAuthAllowed } from "@/lib/auth/session";
import { AdminLoginForm } from "@/components/admin/AdminLoginForm";
import { BrandLogo } from "@/components/ui/BrandLogo";
import { EditorialPhoto } from "@/components/ui/EditorialPhoto";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Breeder Studio Sign In",
  robots: {
    index: false,
    follow: false,
  },
};

export default async function AdminLoginPage() {
  const existing = await getAdminSession();
  if (existing) redirect("/admin");

  return (
    <main id="main-content" className="grid min-h-screen bg-cream lg:grid-cols-12">
      {/* Left Brand Atmosphere Column */}
      <div className="relative hidden flex-col justify-between bg-ink p-12 text-cream lg:col-span-6 lg:flex">
        <Link href="/" className="inline-flex items-center text-cream">
          <BrandLogo businessName="Chichilicious" subtitle="Studio" variant="dark" />
        </Link>

        <div className="mx-auto my-8 w-full max-w-md overflow-hidden rounded-[6px] border border-cream/20">
          <EditorialPhoto
            editorialSrc="/images/editorial/hero-chihuahua.jpg"
            altText="American Chihuahua portrait in warm daylight"
            aspectRatio="3:4"
            width={800}
            priority
          />
        </div>

        <p className="max-w-md text-xs leading-relaxed text-cream/80">
          Private breeder administration portal. Authorized owner and administrator access only.
        </p>
      </div>

      {/* Right Sign-In Column */}
      <div className="flex flex-col items-center justify-center px-6 py-14 lg:col-span-6 lg:px-16">
        <div className="w-full max-w-md">
          <p className="kicker text-ink/72">Breeder Studio</p>
          <h1 className="mt-3 font-serif text-4xl font-normal text-ink sm:text-5xl">
            Sign in to <span className="italic font-light">Administration</span>
          </h1>
          <p className="mt-3 text-sm leading-relaxed text-ink/78">
            Authorized owner and administrator accounts only. Public self-registration is disabled.
          </p>

          <div className="mt-8 border-t border-ink/20 pt-8">
            <Suspense fallback={null}>
              <AdminLoginForm localPreviewMode={isLocalPreviewAuthAllowed()} />
            </Suspense>
          </div>

          <div className="mt-8 border-t border-ink/15 pt-5">
            <Link
              href="/"
              className="editorial-link text-xs font-semibold uppercase tracking-[0.14em] text-burnt-orange-text"
            >
              &larr; Return to Public Website
            </Link>
          </div>
        </div>
      </div>
    </main>
  );
}
