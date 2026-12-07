import * as React from "react";
import {
  Html,
  Head,
  Preview,
  Body,
  Container,
  Section,
  Row,
  Column,
  Heading,
  Text,
  Hr,
  Button,
  Link,
  Img,
} from "@react-email/components";
import { render } from "@react-email/render";

/**
 * Luxury Editorial React Email Templates — Chichilicious Puppies
 * Palette: Warm Cream (#F3EEE3 / #FAF7F1), Deep Ink Black (#111111), Burnt Orange (#D9541E).
 * Engineered with email-client-safe inline CSS and hosted Cloudinary retina assets so the
 * bespoke Chihuahua crest logo and editorial photography render crisply across Gmail, Apple Mail,
 * Outlook, iOS Mail, and Android Mail.
 */

const DEFAULT_CONTACT_EMAIL = "chichiliciouspuppies@gmail.com";

function getEmailBrandAssetUrls(siteUrl?: string): { crestUrl: string; bannerUrl: string } {
  const cloudName =
    process.env.CLOUDINARY_CLOUD_NAME?.trim() ||
    process.env.NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME?.trim();

  if (cloudName) {
    return {
      crestUrl: `https://res.cloudinary.com/${cloudName}/image/upload/f_png,q_auto:best,w_160/chichilicious/brand/email-crest-v1.png`,
      bannerUrl: `https://res.cloudinary.com/${cloudName}/image/upload/f_jpg,q_auto:good,c_fill,ar_21:9,g_center,w_1200/chichilicious/brand/email-editorial-banner-v2.jpg`,
    };
  }

  const base = (siteUrl || "http://localhost:3000").replace(/\/+$/, "");
  return {
    crestUrl: `${base}/images/brand/chichi-email-mark.png`,
    bannerUrl: `${base}/images/editorial/philosophy-home.jpg`,
  };
}

function resolveSenderEmail(explicit?: string): string {
  const candidate =
    explicit?.trim() ||
    process.env.BREVO_OWNER_EMAIL?.trim() ||
    process.env.BREVO_SENDER_EMAIL?.trim();
  if (!candidate || candidate.includes("[") || candidate.includes("example.com")) {
    return DEFAULT_CONTACT_EMAIL;
  }
  return candidate;
}

const styles = {
  body: {
    backgroundColor: "#EBE4D6",
    color: "#111111",
    fontFamily:
      "-apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif",
    margin: "0",
    padding: "32px 12px",
  },
  outer: {
    maxWidth: "620px",
    margin: "0 auto",
    backgroundColor: "#FAF7F1",
    borderRadius: "16px",
    overflow: "hidden" as const,
    border: "1px solid #DBD2C0",
  },
  accentBar: {
    height: "4px",
    backgroundColor: "#D9541E",
    fontSize: "0",
    lineHeight: "0",
  },
  masthead: {
    backgroundColor: "#111111",
    padding: "26px 32px 24px",
  },
  crestImg: {
    display: "block",
    borderRadius: "11px",
  },
  wordmark: {
    fontFamily: "-apple-system, BlinkMacSystemFont, 'Segoe UI', Helvetica, Arial, sans-serif",
    fontSize: "23px",
    fontWeight: "700",
    letterSpacing: "-0.04em",
    color: "#F9F6EF",
    margin: "0",
    lineHeight: "1.05",
  },
  wordmarkDot: {
    color: "#D9541E",
  },
  mastheadSub: {
    fontSize: "10px",
    letterSpacing: "0.2em",
    textTransform: "uppercase" as const,
    color: "#B9B1A3",
    margin: "5px 0 0",
    fontWeight: "600",
    lineHeight: "1.2",
  },
  headerPill: {
    display: "inline-block",
    border: "1px solid #302D28",
    backgroundColor: "#1D1B18",
    borderRadius: "999px",
    padding: "6px 12px",
    fontSize: "10px",
    letterSpacing: "0.16em",
    textTransform: "uppercase" as const,
    color: "#E8E0D2",
    fontWeight: "600",
    margin: "0",
    whiteSpace: "nowrap" as const,
  },
  bannerWrap: {
    backgroundColor: "#111111",
    borderBottom: "2px solid #D9541E",
  },
  bannerImg: {
    display: "block",
    width: "100%",
    height: "auto",
  },
  letterBody: {
    backgroundColor: "#FAF7F1",
    padding: "36px 34px 30px",
  },
  eyebrow: {
    fontSize: "11px",
    letterSpacing: "0.2em",
    textTransform: "uppercase" as const,
    color: "#B03E11",
    fontWeight: "700",
    margin: "0 0 10px",
  },
  heading: {
    fontFamily: "Georgia, 'Times New Roman', serif",
    fontSize: "30px",
    lineHeight: "1.18",
    color: "#111111",
    margin: "0 0 16px",
    fontWeight: "400",
    letterSpacing: "-0.015em",
  },
  accentDash: {
    width: "40px",
    height: "2px",
    backgroundColor: "#D9541E",
    margin: "0 0 22px",
    fontSize: "0",
    lineHeight: "0",
  },
  text: {
    fontSize: "15.5px",
    lineHeight: "1.72",
    color: "#22201D",
    margin: "0 0 16px",
  },
  metaBox: {
    backgroundColor: "#F3EEE3",
    borderLeft: "3px solid #D9541E",
    borderTop: "1px solid #E2D9C8",
    borderRight: "1px solid #E2D9C8",
    borderBottom: "1px solid #E2D9C8",
    borderRadius: "10px",
    padding: "18px 22px",
    margin: "22px 0",
  },
  metaLabel: {
    fontSize: "10.5px",
    textTransform: "uppercase" as const,
    letterSpacing: "0.18em",
    color: "#8E3410",
    fontWeight: "700",
    margin: "0 0 10px",
  },
  metaRow: {
    fontSize: "14px",
    lineHeight: "1.6",
    color: "#1A1917",
    margin: "0 0 6px",
  },
  pillarsWrap: {
    backgroundColor: "#F4EFE4",
    border: "1px solid #E4DCCB",
    borderRadius: "10px",
    padding: "14px 16px",
    margin: "24px 0 8px",
  },
  pillarTitle: {
    fontSize: "10px",
    fontWeight: "700",
    letterSpacing: "0.14em",
    textTransform: "uppercase" as const,
    color: "#111111",
    margin: "0 0 2px",
  },
  pillarSub: {
    fontSize: "11.5px",
    color: "#666055",
    margin: "0",
    lineHeight: "1.4",
  },
  buttonWrap: {
    marginTop: "26px",
    marginBottom: "8px",
  },
  button: {
    backgroundColor: "#111111",
    color: "#FAF7F1",
    borderRadius: "999px",
    padding: "14px 28px",
    fontSize: "13.5px",
    fontWeight: "600",
    textDecoration: "none",
    display: "inline-block",
    letterSpacing: "0.06em",
    textTransform: "uppercase" as const,
  },
  hr: {
    borderColor: "#E3DAC8",
    margin: "28px 0 22px",
  },
  signatureLabel: {
    fontFamily: "Georgia, 'Times New Roman', serif",
    fontSize: "15px",
    fontStyle: "italic" as const,
    color: "#57524A",
    margin: "0 0 4px",
  },
  signatureBrand: {
    fontFamily: "Georgia, 'Times New Roman', serif",
    fontSize: "21px",
    fontWeight: "600",
    color: "#111111",
    margin: "0 0 6px",
    letterSpacing: "-0.01em",
  },
  signatureMeta: {
    fontSize: "13px",
    lineHeight: "1.55",
    color: "#555048",
    margin: "0",
  },
  replyLink: {
    color: "#B03E11",
    fontWeight: "600",
    textDecoration: "none",
  },
  footer: {
    backgroundColor: "#141311",
    padding: "24px 32px 26px",
  },
  footerNav: {
    fontSize: "11px",
    letterSpacing: "0.14em",
    textTransform: "uppercase" as const,
    color: "#CFC7B8",
    margin: "0 0 14px",
    lineHeight: "1.8",
  },
  footerLink: {
    color: "#E8E0D2",
    textDecoration: "none",
  },
  footerDivider: {
    color: "#5E584F",
    padding: "0 8px",
  },
  footerFine: {
    fontSize: "12px",
    lineHeight: "1.6",
    color: "#9B9386",
    margin: "0",
  },
};

function LuxuryEmailShell({
  preview,
  badgeText = "Private Correspondence",
  eyebrow,
  heading,
  children,
  businessName = "Chichilicious Puppies",
  contactEmail,
  physicalAddress,
  siteUrl,
  showBanner = true,
  showPillars = true,
  unsubscribeUrl,
}: {
  preview: string;
  badgeText?: string;
  eyebrow?: string;
  heading?: string;
  children: React.ReactNode;
  businessName?: string;
  contactEmail?: string;
  physicalAddress: string;
  siteUrl?: string;
  showBanner?: boolean;
  showPillars?: boolean;
  unsubscribeUrl?: string;
}) {
  const resolvedEmail = resolveSenderEmail(contactEmail);
  const resolvedSiteUrl = (siteUrl || "http://localhost:3000").replace(/\/+$/, "");
  const { crestUrl, bannerUrl } = getEmailBrandAssetUrls(resolvedSiteUrl);
  const cleanAddress =
    physicalAddress && !physicalAddress.includes("[")
      ? physicalAddress
      : "Private Home-Raised American Chihuahua Nursery";

  return (
    <Html lang="en">
      <Head />
      <Preview>{preview}</Preview>
      <Body style={styles.body}>
        <Container style={styles.outer}>
          {/* Burnt Orange Luxury Top Accent Bar */}
          <Section style={styles.accentBar}>&nbsp;</Section>

          {/* Deep Ink Black Architectural Masthead with Retina Crest Logo */}
          <Section style={styles.masthead}>
            <Row>
              <Column style={{ width: "56px", verticalAlign: "middle" }}>
                <Img
                  src={crestUrl}
                  width="44"
                  height="44"
                  alt={`${businessName} Crest`}
                  style={styles.crestImg}
                />
              </Column>
              <Column style={{ verticalAlign: "middle" }}>
                <Text style={styles.wordmark}>
                  chichi<span style={styles.wordmarkDot}>.</span>
                </Text>
                <Text style={styles.mastheadSub}>{businessName}</Text>
              </Column>
              <Column align="right" style={{ verticalAlign: "middle" }}>
                <Text style={styles.headerPill}>{badgeText}</Text>
              </Column>
            </Row>
          </Section>

          {/* Optional Sunlit Editorial Chihuahua Banner */}
          {showBanner ? (
            <Section style={styles.bannerWrap}>
              <Img
                src={bannerUrl}
                width="620"
                alt="American Chihuahua resting calmly in sunlit Belgian linen at Chichilicious Puppies"
                style={styles.bannerImg}
              />
            </Section>
          ) : null}

          {/* Warm Ivory Luxury Stationery Letter Content */}
          <Section style={styles.letterBody}>
            {eyebrow ? <Text style={styles.eyebrow}>{eyebrow}</Text> : null}
            {heading ? <Heading style={styles.heading}>{heading}</Heading> : null}
            <Section style={styles.accentDash}>&nbsp;</Section>

            {children}

            {showPillars ? (
              <Section style={styles.pillarsWrap}>
                <Row>
                  <Column style={{ width: "33.33%", paddingRight: "8px", verticalAlign: "top" }}>
                    <Text style={styles.pillarTitle}>Home Raised</Text>
                    <Text style={styles.pillarSub}>12 weeks of gentle household socialization</Text>
                  </Column>
                  <Column style={{ width: "33.33%", padding: "0 4px", verticalAlign: "top" }}>
                    <Text style={styles.pillarTitle}>Vet Cleared</Text>
                    <Text style={styles.pillarSub}>Licensed exam &amp; written guarantee</Text>
                  </Column>
                  <Column style={{ width: "33.33%", paddingLeft: "8px", verticalAlign: "top" }}>
                    <Text style={styles.pillarTitle}>Lifetime Care</Text>
                    <Text style={styles.pillarSub}>Personal breeder mentorship for life</Text>
                  </Column>
                </Row>
              </Section>
            ) : null}

            <Hr style={styles.hr} />

            {/* Personal Breeder Concierge Signature */}
            <Text style={styles.signatureLabel}>With warmth &amp; appreciation,</Text>
            <Text style={styles.signatureBrand}>{businessName}</Text>
            <Text style={styles.signatureMeta}>
              Direct Breeder Concierge &middot;{" "}
              <Link href={`mailto:${resolvedEmail}`} style={styles.replyLink}>
                {resolvedEmail}
              </Link>
              <br />
              Simply hit reply to this email to speak directly with us.
            </Text>
          </Section>

          {/* Dark Ink Colophon Footer */}
          <Section style={styles.footer}>
            <Text style={styles.footerNav}>
              <Link href={`${resolvedSiteUrl}/puppies`} style={styles.footerLink}>
                Available Puppies
              </Link>
              <span style={styles.footerDivider}>&bull;</span>
              <Link href={`${resolvedSiteUrl}/parents`} style={styles.footerLink}>
                Meet the Parents
              </Link>
              <span style={styles.footerDivider}>&bull;</span>
              <Link href={`${resolvedSiteUrl}/upcoming-litters`} style={styles.footerLink}>
                Upcoming Litters
              </Link>
              <span style={styles.footerDivider}>&bull;</span>
              <Link href={`${resolvedSiteUrl}/placement-process`} style={styles.footerLink}>
                Placement Guide
              </Link>
            </Text>
            <Text style={styles.footerFine}>
              Sent on behalf of {businessName} ({resolvedEmail}) &middot; {cleanAddress}
              {unsubscribeUrl ? (
                <>
                  <br />
                  No longer wish to receive upcoming litter announcements?{" "}
                  <Link href={unsubscribeUrl} style={{ color: "#E8845B" }}>
                    Unsubscribe here
                  </Link>
                  .
                </>
              ) : null}
            </Text>
          </Section>
        </Container>
      </Body>
    </Html>
  );
}

export async function renderInquiryAutoReplyEmail(opts: {
  familyName: string;
  puppyName?: string;
  responseTime: string;
  siteUrl: string;
  physicalAddress: string;
  businessName?: string;
  contactEmail?: string;
}): Promise<{ html: string; text: string; subject: string }> {
  const brand = opts.businessName || "Chichilicious Puppies";
  const subject = opts.puppyName
    ? `We received your inquiry about ${opts.puppyName} — ${brand}`
    : `We received your inquiry — ${brand}`;

  const element = (
    <LuxuryEmailShell
      preview={`Thank you for reaching out to ${brand}.`}
      badgeText="Inquiry Received"
      eyebrow="Private Correspondence"
      heading={`Thank you for writing, ${opts.familyName}.`}
      businessName={brand}
      contactEmail={opts.contactEmail}
      physicalAddress={opts.physicalAddress}
      siteUrl={opts.siteUrl}
    >
      <Text style={styles.text}>
        We have received your message
        {opts.puppyName ? ` regarding ${opts.puppyName}` : ""} and truly appreciate the thought you
        are putting into welcoming an American Chihuahua companion.
      </Text>
      <Text style={styles.text}>
        Because every placement begins with a genuine personal conversation, we read and answer
        every inquiry ourselves. You can expect a personal reply from us{" "}
        <strong>{opts.responseTime.toLowerCase()}</strong>.
      </Text>
      <Section style={styles.buttonWrap}>
        <Button href={`${opts.siteUrl}/placement-process`} style={styles.button}>
          Review Our Placement Process &rarr;
        </Button>
      </Section>
    </LuxuryEmailShell>
  );

  const html = await render(element);
  const text = await render(element, { plainText: true });
  return { html, text, subject };
}

export async function renderApplicationReceivedEmail(opts: {
  familyName: string;
  cityState: string;
  puppyName?: string;
  preferredSex?: string;
  preferredCoat?: string;
  timeline?: string;
  responseTime: string;
  siteUrl: string;
  physicalAddress: string;
  businessName?: string;
  contactEmail?: string;
}): Promise<{ html: string; text: string; subject: string }> {
  const brand = opts.businessName || "Chichilicious Puppies";
  const firstName = opts.familyName.trim().split(/\s+/)[0] || opts.familyName;
  const subject = opts.puppyName
    ? `Adoption Application Received for ${opts.puppyName} — ${brand}`
    : `Your Adoption Application Has Been Received — ${brand}`;

  const formatPref = (val?: string) => {
    if (!val || val === "no_preference") return "Open / No preference";
    return val.charAt(0).toUpperCase() + val.slice(1);
  };

  const element = (
    <LuxuryEmailShell
      preview={`Your adoption application has been received by ${brand}.`}
      badgeText="Adoption Application"
      eyebrow="Application Confirmed"
      heading={`Thank you for applying, ${firstName}.`}
      businessName={brand}
      contactEmail={opts.contactEmail}
      physicalAddress={opts.physicalAddress}
      siteUrl={opts.siteUrl}
    >
      <Text style={styles.text}>
        We have safely received your family adoption application
        {opts.puppyName ? ` for ${opts.puppyName}` : ""} and truly appreciate the care you took in
        introducing your household to our nursery.
      </Text>

      <Section style={styles.metaBox}>
        <Text style={styles.metaLabel}>Your Application Dossier</Text>
        <Text style={styles.metaRow}>
          <strong>Family:</strong> {opts.familyName} ({opts.cityState})
        </Text>
        {opts.puppyName ? (
          <Text style={styles.metaRow}>
            <strong>Companion of Interest:</strong> {opts.puppyName}
          </Text>
        ) : null}
        <Text style={styles.metaRow}>
          <strong>Coat &amp; Sex Preference:</strong> {formatPref(opts.preferredCoat)} &middot;{" "}
          {formatPref(opts.preferredSex)}
        </Text>
        {opts.timeline ? (
          <Text style={{ ...styles.metaRow, marginBottom: "0" }}>
            <strong>Preferred Timeline:</strong> {opts.timeline}
          </Text>
        ) : null}
      </Section>

      <Text style={styles.text}>
        <strong>What happens next:</strong> We personally review every application ourselves and
        will follow up <strong>{opts.responseTime.toLowerCase()}</strong> to arrange a relaxed phone
        or live video introduction. No reservation deposit is ever requested before we speak
        personally, confirm a wonderful match, and share our written placement agreement and health
        guarantee.
      </Text>

      <Section style={styles.buttonWrap}>
        <Button href={`${opts.siteUrl}/puppies`} style={styles.button}>
          Explore Our Nursery &rarr;
        </Button>
      </Section>
    </LuxuryEmailShell>
  );

  const html = await render(element);
  const text = await render(element, { plainText: true });
  return { html, text, subject };
}

export async function renderOwnerNewInquiryEmail(opts: {
  familyName: string;
  familyEmail: string;
  familyPhone?: string;
  puppyName?: string;
  message: string;
  adminUrl: string;
  physicalAddress: string;
  businessName?: string;
  contactEmail?: string;
  isApplication?: boolean;
  cityState?: string;
  experience?: string;
}): Promise<{ html: string; text: string; subject: string }> {
  const label = opts.isApplication ? "Adoption Application" : "Website Inquiry";
  const subject = opts.puppyName
    ? `New ${label}: ${opts.familyName} — ${opts.puppyName}`
    : `New ${label} from ${opts.familyName}`;

  const element = (
    <LuxuryEmailShell
      preview={`New ${label.toLowerCase()} from ${opts.familyName}`}
      badgeText="Admin Alert"
      eyebrow={opts.isApplication ? "New Adoption Application" : "New Family Inquiry"}
      heading={`${label} from ${opts.familyName}`}
      businessName={opts.businessName}
      contactEmail={opts.contactEmail}
      physicalAddress={opts.physicalAddress}
      showBanner={false}
      showPillars={false}
    >
      <Section style={styles.metaBox}>
        <Text style={styles.metaLabel}>Client Dossier</Text>
        <Text style={styles.metaRow}>
          <strong>Family:</strong> {opts.familyName}
        </Text>
        <Text style={styles.metaRow}>
          <strong>Email:</strong> {opts.familyEmail}
        </Text>
        {opts.familyPhone ? (
          <Text style={styles.metaRow}>
            <strong>Phone:</strong> {opts.familyPhone}
          </Text>
        ) : null}
        {opts.cityState ? (
          <Text style={styles.metaRow}>
            <strong>Location:</strong> {opts.cityState}
          </Text>
        ) : null}
        {opts.puppyName ? (
          <Text style={styles.metaRow}>
            <strong>Puppy of Interest:</strong> {opts.puppyName}
          </Text>
        ) : null}
        <Text style={styles.metaRow}>
          <strong>{opts.isApplication ? "Household Summary" : "Message"}:</strong> {opts.message}
        </Text>
        {opts.experience ? (
          <Text style={{ ...styles.metaRow, marginBottom: "0" }}>
            <strong>Chihuahua Experience:</strong> {opts.experience}
          </Text>
        ) : null}
      </Section>

      <Section style={styles.buttonWrap}>
        <Button href={opts.adminUrl} style={styles.button}>
          Open in Admin Email Studio &rarr;
        </Button>
      </Section>
    </LuxuryEmailShell>
  );

  const html = await render(element);
  const text = await render(element, { plainText: true });
  return { html, text, subject };
}

export async function renderApplicationStatusEmail(opts: {
  familyName: string;
  status: "approved" | "waitlisted" | "declined" | "matched";
  puppyName?: string;
  personalNote?: string;
  siteUrl: string;
  physicalAddress: string;
  businessName?: string;
  contactEmail?: string;
}): Promise<{ html: string; text: string; subject: string }> {
  const brand = opts.businessName || "Chichilicious Puppies";
  const copyMap = {
    approved: {
      badge: "Application Approved",
      eyebrow: "Adoption Update",
      subject: `Your ${brand} Application Has Been Approved`,
      heading: `Warm news, ${opts.familyName}.`,
      body: "Thank you for speaking with us and sharing about your home. We are delighted to let you know your family application has been approved. Our next step is to confirm timing, review our placement agreement, and discuss reserving your companion.",
    },
    waitlisted: {
      badge: "Priority Waitlist",
      eyebrow: "Upcoming Litters",
      subject: `Waitlist Update — ${brand}`,
      heading: `You are on our priority waitlist, ${opts.familyName}.`,
      body: "Thank you for your thoughtful application. While we do not have an immediate match available today, we would love to keep you on our upcoming litter waitlist and contact you first as soon as a suitable puppy arrives.",
    },
    matched: {
      badge: "Match Confirmed",
      eyebrow: "Companion Match",
      subject: opts.puppyName
        ? `Placement Match Confirmed: ${opts.puppyName}`
        : `Your Puppy Match — ${brand}`,
      heading: `We have a wonderful match, ${opts.familyName}.`,
      body: `We are thrilled to confirm your match${opts.puppyName ? ` with ${opts.puppyName}` : ""}. We will follow up directly with veterinary timelines, preparation notes, and go-home details.`,
    },
    declined: {
      badge: "Application Update",
      eyebrow: "Personal Note",
      subject: `An Update on Your Application — ${brand}`,
      heading: `Thank you for applying, ${opts.familyName}.`,
      body: "We genuinely appreciate the time and care you put into your application. After careful consideration of our current puppies' temperaments and needs, we are unable to move forward with a placement at this time. We wish your family the very best in finding the right little companion.",
    },
  }[opts.status];

  const element = (
    <LuxuryEmailShell
      preview={copyMap.subject}
      badgeText={copyMap.badge}
      eyebrow={copyMap.eyebrow}
      heading={copyMap.heading}
      businessName={brand}
      contactEmail={opts.contactEmail}
      physicalAddress={opts.physicalAddress}
      siteUrl={opts.siteUrl}
      showBanner={opts.status !== "declined"}
      showPillars={opts.status !== "declined"}
    >
      <Text style={styles.text}>{copyMap.body}</Text>
      {opts.personalNote ? (
        <Section style={styles.metaBox}>
          <Text style={styles.metaLabel}>Personal Note from Our Nursery</Text>
          <Text style={{ ...styles.text, marginBottom: "0", fontSize: "14.5px" }}>
            {opts.personalNote}
          </Text>
        </Section>
      ) : null}
      <Section style={styles.buttonWrap}>
        <Button href={`${opts.siteUrl}/puppies`} style={styles.button}>
          Visit {brand} &rarr;
        </Button>
      </Section>
    </LuxuryEmailShell>
  );

  const html = await render(element);
  const text = await render(element, { plainText: true });
  return { html, text, subject: copyMap.subject };
}

export async function renderBrandedCustomEmail(opts: {
  subject: string;
  body: string;
  calloutNote?: string | null;
  ctaLabel?: string | null;
  ctaUrl?: string | null;
  eyebrow?: string;
  badgeText?: string;
  showBanner?: boolean;
  businessName?: string;
  contactEmail?: string;
  siteUrl?: string;
  physicalAddress: string;
}): Promise<{ html: string; text: string; subject: string }> {
  const brand = opts.businessName || "Chichilicious Puppies";
  const paragraphs = opts.body
    .replace(/\r\n/g, "\n")
    .split(/\n{2,}/)
    .map((p) => p.trim())
    .filter(Boolean);

  const element = (
    <LuxuryEmailShell
      preview={opts.subject}
      badgeText={opts.badgeText || "Breeder Concierge"}
      eyebrow={opts.eyebrow || "Personal Correspondence"}
      heading={opts.subject}
      businessName={brand}
      contactEmail={opts.contactEmail}
      physicalAddress={opts.physicalAddress}
      siteUrl={opts.siteUrl}
      showBanner={opts.showBanner ?? true}
      showPillars={true}
    >
      {paragraphs.map((para, i) => {
        const lines = para.split("\n");
        return (
          <Text key={i} style={styles.text}>
            {lines.map((line, lineIdx) => (
              <React.Fragment key={lineIdx}>
                {line}
                {lineIdx < lines.length - 1 ? <br /> : null}
              </React.Fragment>
            ))}
          </Text>
        );
      })}

      {opts.calloutNote && opts.calloutNote.trim() ? (
        <Section style={styles.metaBox}>
          <Text style={styles.metaLabel}>Next Step &amp; Helpful Note</Text>
          <Text style={{ ...styles.text, marginBottom: "0", fontSize: "14.5px" }}>
            {opts.calloutNote.trim()}
          </Text>
        </Section>
      ) : null}

      {opts.ctaLabel && opts.ctaUrl ? (
        <Section style={styles.buttonWrap}>
          <Button href={opts.ctaUrl} style={styles.button}>
            {opts.ctaLabel} &rarr;
          </Button>
        </Section>
      ) : null}
    </LuxuryEmailShell>
  );

  const html = await render(element);
  const text = await render(element, { plainText: true });
  return { html, text, subject: opts.subject };
}

export async function renderWaitlistConfirmationEmail(opts: {
  familyName?: string;
  siteUrl: string;
  unsubscribeUrl: string;
  physicalAddress: string;
  businessName?: string;
  contactEmail?: string;
}): Promise<{ html: string; text: string; subject: string }> {
  const brand = opts.businessName || "Chichilicious Puppies";
  const subject = `Confirm your upcoming litter notifications — ${brand}`;

  const element = (
    <LuxuryEmailShell
      preview="Please confirm you would like upcoming litter announcements."
      badgeText="Priority Waitlist"
      eyebrow="Seasonal Nursery Notices"
      heading={`Welcome${opts.familyName ? `, ${opts.familyName}` : ""}.`}
      businessName={brand}
      contactEmail={opts.contactEmail}
      physicalAddress={opts.physicalAddress}
      siteUrl={opts.siteUrl}
      unsubscribeUrl={opts.unsubscribeUrl}
    >
      <Text style={styles.text}>
        Thank you for asking to be notified about upcoming litters at {brand}. We only send
        occasional, thoughtful updates when a planned pairing is confirmed or puppies become
        available.
      </Text>
      <Section style={styles.buttonWrap}>
        <Button href={`${opts.siteUrl}/upcoming-litters`} style={styles.button}>
          View Upcoming Litters &rarr;
        </Button>
      </Section>
    </LuxuryEmailShell>
  );

  const html = await render(element);
  const text = await render(element, { plainText: true });
  return { html, text, subject };
}
