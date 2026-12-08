import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { BrandLogo } from "@/components/ui/BrandLogo";
import { Button } from "@/components/ui/Button";
import type { PublicSiteSettings } from "@/features/site/service";
import { getProvidedValue } from "@/lib/utils";

export function SiteFooter({ settings }: { settings: PublicSiteSettings }) {
  const year = new Date().getFullYear();
  const providedLocation = getProvidedValue(settings.locationDisplay);
  const providedPhone = getProvidedValue(settings.phone);
  const providedMailingAddress = getProvidedValue(settings.physicalMailingAddress);

  return (
    <footer className="bg-ink text-cream">
      <div className="mx-auto max-w-[90rem] px-5 pt-20 pb-14 sm:px-8 lg:px-12">
        {/* Editorial colophon lead */}
        <div className="grid gap-8 border-b border-cream/20 pb-14 lg:grid-cols-12 lg:items-end">
          <div className="lg:col-span-8">
            <BrandLogo businessName={settings.businessName} variant="dark" size="sm" />
            <p className="mt-4 max-w-2xl font-serif text-3xl leading-[1.15] font-light text-cream sm:text-4xl lg:text-[2.8rem]">
              Thoughtful placement, quiet care, and{" "}
              <span className="italic">lifetime stewardship</span> behind every companion.
            </p>
          </div>
          <div className="flex flex-wrap gap-3 lg:col-span-4 lg:justify-end">
            <Button asChild variant="primary" size="lg">
              <Link href="/apply">
                Begin an Inquiry
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
            </Button>
          </div>
        </div>

        {/* Architectural ledger columns */}
        <div className="grid gap-12 py-14 md:grid-cols-2 lg:grid-cols-12">
          <div className="space-y-3 lg:col-span-4">
            <p className="kicker text-cream/75">Correspondence</p>
            <dl className="mt-4 space-y-2.5 text-sm text-cream/90">
              {providedLocation ? (
                <div>
                  <dt className="sr-only">Location</dt>
                  <dd>{providedLocation}</dd>
                </div>
              ) : null}
              <div>
                <dt className="sr-only">Email</dt>
                <dd>
                  <a
                    href={`mailto:${settings.email}`}
                    className="editorial-link text-cream hover:text-burnt-orange"
                  >
                    {settings.email}
                  </a>
                </dd>
              </div>
              {providedPhone ? (
                <div>
                  <dt className="sr-only">Phone</dt>
                  <dd>{providedPhone}</dd>
                </div>
              ) : null}
              <div className="pt-1 text-xs text-cream/75">
                <dt className="sr-only">Response Time</dt>
                <dd>Typical personal reply: {settings.responseTime}</dd>
              </div>
            </dl>
            {settings.stateLicenseNumber || settings.akcKennelName ? (
              <div className="space-y-1 border-t border-cream/15 pt-4 text-xs text-cream/85">
                {settings.stateLicenseNumber ? (
                  <p>State Breeder License: {settings.stateLicenseNumber}</p>
                ) : null}
                {settings.akcKennelName ? (
                  <p>AKC Registered Kennel: {settings.akcKennelName}</p>
                ) : null}
              </div>
            ) : null}
          </div>

          <div className="lg:col-span-3">
            <h2 className="kicker text-cream/75">The Program</h2>
            <ul className="mt-4 space-y-2.5 text-sm text-cream/90">
              <li>
                <Link
                  href="/puppies"
                  className="hover:text-burnt-orange hover:underline underline-offset-4"
                >
                  Available Puppies
                </Link>
              </li>
              <li>
                <Link
                  href="/parents"
                  className="hover:text-burnt-orange hover:underline underline-offset-4"
                >
                  Meet the Parents
                </Link>
              </li>
              <li>
                <Link
                  href="/upcoming-litters"
                  className="hover:text-burnt-orange hover:underline underline-offset-4"
                >
                  Upcoming Litters &amp; Waitlist
                </Link>
              </li>
              <li>
                <Link
                  href="/breeding-philosophy"
                  className="hover:text-burnt-orange hover:underline underline-offset-4"
                >
                  Breeding Philosophy
                </Link>
              </li>
              <li>
                <Link
                  href="/health-standards"
                  className="hover:text-burnt-orange hover:underline underline-offset-4"
                >
                  Health &amp; Veterinary Standards
                </Link>
              </li>
              <li>
                <Link
                  href="/puppy-development"
                  className="hover:text-burnt-orange hover:underline underline-offset-4"
                >
                  Puppy Development
                </Link>
              </li>
            </ul>
          </div>

          <div className="lg:col-span-2">
            <h2 className="kicker text-cream/75">Families</h2>
            <ul className="mt-4 space-y-2.5 text-sm text-cream/90">
              <li>
                <Link
                  href="/placement-process"
                  className="hover:text-burnt-orange hover:underline underline-offset-4"
                >
                  Placement &amp; Fees
                </Link>
              </li>
              <li>
                <Link
                  href="/family-experiences"
                  className="hover:text-burnt-orange hover:underline underline-offset-4"
                >
                  Family Stories
                </Link>
              </li>
              <li>
                <Link
                  href="/faq"
                  className="hover:text-burnt-orange hover:underline underline-offset-4"
                >
                  FAQ
                </Link>
              </li>
              <li>
                <Link
                  href="/apply"
                  className="hover:text-burnt-orange hover:underline underline-offset-4"
                >
                  Apply / Contact
                </Link>
              </li>
            </ul>
          </div>

          <div className="lg:col-span-3">
            <h2 className="kicker text-cream/75">Policies &amp; Guarantees</h2>
            <ul className="mt-4 space-y-2.5 text-sm text-cream/90">
              <li>
                <Link
                  href="/legal/health-guarantee"
                  className="hover:text-burnt-orange hover:underline underline-offset-4"
                >
                  Health Guarantee
                </Link>
              </li>
              <li>
                <Link
                  href="/legal/deposit-policy"
                  className="hover:text-burnt-orange hover:underline underline-offset-4"
                >
                  Deposit &amp; Refund Policy
                </Link>
              </li>
              <li>
                <Link
                  href="/legal/delivery-policy"
                  className="hover:text-burnt-orange hover:underline underline-offset-4"
                >
                  Delivery &amp; Pickup Policy
                </Link>
              </li>
              <li>
                <Link
                  href="/legal/privacy"
                  className="hover:text-burnt-orange hover:underline underline-offset-4"
                >
                  Privacy Policy
                </Link>
              </li>
              <li>
                <Link
                  href="/legal/terms"
                  className="hover:text-burnt-orange hover:underline underline-offset-4"
                >
                  Terms of Use
                </Link>
              </li>
            </ul>
          </div>
        </div>

        <div className="border-t border-cream/20 pt-8 text-xs leading-relaxed text-cream/75">
          <p className="max-w-4xl">{settings.legalDisclaimer}</p>
          <div className="mt-5 flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
            <p>
              &copy; {year} {settings.businessName}. All rights reserved.
            </p>
            {providedMailingAddress ? <p>{providedMailingAddress}</p> : null}
          </div>
        </div>
      </div>
    </footer>
  );
}
