export type ClientEmailTemplateKey =
  | "application_approved"
  | "video_meet_greet"
  | "match_reservation"
  | "waitlist_placement"
  | "application_followup"
  | "go_home_prep"
  | "application_declined"
  | "custom_message";

export interface ClientEmailTemplateDefinition {
  key: ClientEmailTemplateKey;
  label: string;
  shortLabel: string;
  category: "Premade" | "Custom";
  description: string;
  suggestedStatus?:
    "contacted" | "interviewed" | "approved" | "waitlisted" | "matched" | "declined";
  buildDraft: (ctx: { clientName: string; puppyName?: string | null; businessName?: string }) => {
    subject: string;
    body: string;
    calloutNote: string;
    ctaLabel: string;
    ctaPath: string;
  };
}

function firstNameOf(fullName: string): string {
  const trimmed = fullName.trim();
  if (!trimmed) return "there";
  return trimmed.split(/\s+/)[0] || trimmed;
}

export const CLIENT_EMAIL_TEMPLATES: ClientEmailTemplateDefinition[] = [
  {
    key: "application_approved",
    label: "Application Approved — Next Steps",
    shortLabel: "Approved",
    category: "Premade",
    description: "Warmly approve a family's adoption application and invite next steps.",
    suggestedStatus: "approved",
    buildDraft: ({ clientName, puppyName, businessName = "Chichilicious Puppies" }) => {
      const first = firstNameOf(clientName);
      const companion = puppyName ? puppyName : "your future Chihuahua companion";
      return {
        subject: puppyName
          ? `Wonderful News: Your Application for ${puppyName} Is Approved — ${businessName}`
          : `Wonderful News: Your Adoption Application Is Approved — ${businessName}`,
        body: [
          `Dear ${first},`,
          `Thank you so much for taking the time to share about your home, daily routine, and love for the Chihuahua breed. After reviewing your family application, we are truly delighted to let you know that your family has been approved to welcome ${companion}.`,
          `Because every placement begins with personal care and clarity, our next step is to connect for a brief phone or live video conversation so we can answer all of your questions, share current updates, and walk through our written placement agreement and health guarantee together.`,
          `Please reply directly to this email with two or three times that work best for you over the next few days, and let us know whether you prefer a phone call or FaceTime / WhatsApp video visit.`,
          `Warmly,\n${businessName}`,
        ].join("\n\n"),
        calloutNote:
          "Next Step: Reply with your preferred day and time for a brief personal call or video introduction. No reservation deposit is ever required before we speak and you review our written agreement.",
        ctaLabel: "Review Our Placement Process",
        ctaPath: "/placement-process",
      };
    },
  },
  {
    key: "video_meet_greet",
    label: "Video Meet & Greet Invitation",
    shortLabel: "Video Visit",
    category: "Premade",
    description: "Invite the family to a live video call to meet the puppy and parents.",
    suggestedStatus: "contacted",
    buildDraft: ({ clientName, puppyName, businessName = "Chichilicious Puppies" }) => {
      const first = firstNameOf(clientName);
      const subjectTarget = puppyName ? `Meet ${puppyName}` : "Meet Our Nursery";
      return {
        subject: `Live Video Invitation: ${subjectTarget} — ${businessName}`,
        body: [
          `Dear ${first},`,
          `Thank you for your thoughtful adoption application with ${businessName}. We thoroughly enjoyed reading about your home and would love to invite you to a live video meet-and-greet${puppyName ? ` with ${puppyName}` : ""}.`,
          `During our 15–20 minute video visit, you will be able to see how calm and social our puppies are inside our living quarters, observe temperament in real time, and ask any questions about nutrition, veterinary care, or transition plans.`,
          `Simply reply to this email with your preferred video platform (FaceTime, WhatsApp, or Zoom) and a few time windows that suit your schedule.`,
          `Looking forward to speaking with you soon,\n${businessName}`,
        ].join("\n\n"),
        calloutNote:
          "We are happy to introduce both the puppy and our foundation parents during your live video call.",
        ctaLabel: "Meet Our Foundation Parents",
        ctaPath: "/parents",
      };
    },
  },
  {
    key: "match_reservation",
    label: "Puppy Match & Reservation Ready",
    shortLabel: "Match & Reserve",
    category: "Premade",
    description: "Confirm a specific puppy match and outline reservation & contract details.",
    suggestedStatus: "matched",
    buildDraft: ({ clientName, puppyName, businessName = "Chichilicious Puppies" }) => {
      const first = firstNameOf(clientName);
      const companion = puppyName ? puppyName : "your matched companion";
      return {
        subject: puppyName
          ? `Placement Match Confirmed for ${puppyName} — ${businessName}`
          : `Your Companion Match Is Confirmed — ${businessName}`,
        body: [
          `Dear ${first},`,
          `It was such a pleasure speaking with you! We are thrilled to officially confirm your family's match with ${companion}.`,
          `To finalize your reservation, we will send over our plain-language Placement Agreement and written Health Guarantee for your review first. Once you have read everything comfortably and confirmed your preferred go-home plan, your reservation deposit will hold ${companion} exclusively for your family.`,
          `From reservation through go-home day, you will receive regular candid portrait updates, weekly weight milestones, and full veterinary examination documentation so you feel connected every step of the way.`,
          `With gratitude,\n${businessName}`,
        ].join("\n\n"),
        calloutNote:
          "Every companion departs with a licensed veterinary wellness certificate, age-appropriate vaccinations, microchip registration, written health guarantee, and familiar nursery comfort blanket.",
        ctaLabel: "View Health Guarantee",
        ctaPath: "/legal/health-guarantee",
      };
    },
  },
  {
    key: "waitlist_placement",
    label: "Priority Waitlist Placement",
    shortLabel: "Waitlist",
    category: "Premade",
    description: "Welcome an approved family onto the priority upcoming-litter waitlist.",
    suggestedStatus: "waitlisted",
    buildDraft: ({ clientName, businessName = "Chichilicious Puppies" }) => {
      const first = firstNameOf(clientName);
      return {
        subject: `Welcome to Our Priority Waitlist — ${businessName}`,
        body: [
          `Dear ${first},`,
          `Thank you sincerely for submitting your adoption application with ${businessName}. We were so impressed by the thoughtfulness and warmth you shared about your household.`,
          `While we do not have an immediate match available today, we have placed your family on our Priority Upcoming Litter Waitlist. Because we raise only a small number of intentionally spaced litters each year, priority families hear from us privately—with early portraits and temperament notes—before any public announcements are posted.`,
          `If your timing or coat/sex preferences change at any point, please feel free to reply to this email anytime so we can keep your family profile updated.`,
          `Warm regards,\n${businessName}`,
        ].join("\n\n"),
        calloutNote:
          "Priority waitlist families receive first private notice as soon as new pairings arrive and puppies begin developing individual temperaments.",
        ctaLabel: "View Upcoming Litters",
        ctaPath: "/upcoming-litters",
      };
    },
  },
  {
    key: "application_followup",
    label: "Personal Application Follow-Up",
    shortLabel: "Follow-Up",
    category: "Premade",
    description: "Send a warm follow-up asking a quick question about their application.",
    suggestedStatus: "contacted",
    buildDraft: ({ clientName, puppyName, businessName = "Chichilicious Puppies" }) => {
      const first = firstNameOf(clientName);
      return {
        subject: puppyName
          ? `A Quick Question About Your Application for ${puppyName} — ${businessName}`
          : `Following Up on Your Adoption Application — ${businessName}`,
        body: [
          `Dear ${first},`,
          `Thank you for reaching out and submitting your family application with ${businessName}. We have personally reviewed your notes and would love to learn just a tiny bit more so we can guide you toward the very best match.`,
          `Could you share a little more about your typical weekday schedule and your ideal timeframe for welcoming a puppy home? If you have any questions about our Smooth Coat vs. Long Coat lines or safe travel options, please include those too.`,
          `Simply reply whenever it is convenient for you—we look forward to continuing the conversation.`,
          `Warmly,\n${businessName}`,
        ].join("\n\n"),
        calloutNote: "",
        ctaLabel: "Explore Available Puppies",
        ctaPath: "/puppies",
      };
    },
  },
  {
    key: "go_home_prep",
    label: "Go-Home Preparation & Travel Checklist",
    shortLabel: "Go-Home Prep",
    category: "Premade",
    description:
      "Share veterinary clearance timing, packing essentials, and pickup/travel details.",
    suggestedStatus: "matched",
    buildDraft: ({ clientName, puppyName, businessName = "Chichilicious Puppies" }) => {
      const first = firstNameOf(clientName);
      const companion = puppyName ? puppyName : "your puppy";
      return {
        subject: puppyName
          ? `Go-Home Preparation Guide for ${puppyName} — ${businessName}`
          : `Preparing for Go-Home Day — ${businessName}`,
        body: [
          `Dear ${first},`,
          `Go-home day is approaching quickly, and ${companion} is thriving! We wanted to share a few gentle preparation reminders so your first week together feels calm, cozy, and effortless.`,
          `Before departure, ${companion} will complete a full licensed veterinary wellness exam and depart with a familiar nursery scent blanket, starter nutrition, documented vaccine & deworming records, microchip paperwork, and our written care dossier.`,
          `At home, we recommend setting up a quiet resting nook with a soft washable bed, ceramic water dish, small-breed harness (rather than a neck collar), and scheduling your wellness hello-visit with your local veterinarian within 72 hours of arrival.`,
          `Please reply to confirm your preferred pickup or hand-carried flight nanny coordination window so we can finalize every detail.`,
          `With excitement for your family,\n${businessName}`,
        ].join("\n\n"),
        calloutNote:
          "Remember: Keep the first 48 hours calm and unhurried with short nap breaks, small frequent meals, and plenty of gentle reassurance.",
        ctaLabel: "Review Delivery & Pickup Policy",
        ctaPath: "/legal/delivery-policy",
      };
    },
  },
  {
    key: "application_declined",
    label: "Graceful Application Update",
    shortLabel: "Decline",
    category: "Premade",
    description: "Send a kind, respectful note when a placement is not the right match.",
    suggestedStatus: "declined",
    buildDraft: ({ clientName, businessName = "Chichilicious Puppies" }) => {
      const first = firstNameOf(clientName);
      return {
        subject: `An Update on Your Application — ${businessName}`,
        body: [
          `Dear ${first},`,
          `Thank you sincerely for the care and honesty you put into your family application with ${businessName}.`,
          `Because we match each Chihuahua based on individual temperament, energy level, and very specific household dynamics, we are unable to move forward with a placement from our current nursery at this time.`,
          `We truly appreciate your interest in ethical breeding and wish your family every happiness in finding the perfect little companion.`,
          `Kind regards,\n${businessName}`,
        ].join("\n\n"),
        calloutNote: "",
        ctaLabel: "",
        ctaPath: "",
      };
    },
  },
  {
    key: "custom_message",
    label: "Write Custom Personal Email",
    shortLabel: "Custom Email",
    category: "Custom",
    description: "Compose a completely custom message from scratch on branded luxury stationery.",
    buildDraft: ({ clientName, businessName = "Chichilicious Puppies" }) => {
      const first = firstNameOf(clientName);
      return {
        subject: `A Personal Note from ${businessName}`,
        body: `Dear ${first},\n\n\n\nWarmly,\n${businessName}`,
        calloutNote: "",
        ctaLabel: "",
        ctaPath: "",
      };
    },
  },
];

export function getClientEmailTemplate(key: ClientEmailTemplateKey): ClientEmailTemplateDefinition {
  return (
    CLIENT_EMAIL_TEMPLATES.find((t) => t.key === key) ??
    CLIENT_EMAIL_TEMPLATES[CLIENT_EMAIL_TEMPLATES.length - 1]!
  );
}
