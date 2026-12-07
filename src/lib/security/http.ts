import crypto from "node:crypto";

/**
 * Extracts client IP safely from standard proxy headers without trusting spoofed arrays.
 */
export function getClientIp(request: Request): string {
  const cfIp = request.headers.get("cf-connecting-ip")?.trim();
  if (cfIp) return cfIp.slice(0, 64);

  const forwarded = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim();
  if (forwarded) return forwarded.slice(0, 64);

  const realIp = request.headers.get("x-real-ip")?.trim();
  if (realIp) return realIp.slice(0, 64);

  return "unknown";
}

/**
 * Constant-time string comparison using SHA-256 digests so neither length nor byte
 * position can leak via timing side channels.
 */
export function timingSafeEqualString(a: string, b: string): boolean {
  const digestA = crypto.createHash("sha256").update(a).digest();
  const digestB = crypto.createHash("sha256").update(b).digest();
  return crypto.timingSafeEqual(digestA, digestB);
}

/**
 * Validates that state-changing requests originate from the same site (CSRF defense-in-depth).
 * Allows same-origin browser requests and non-browser server-to-server calls without Origin when
 * Sec-Fetch-Site is not cross-site.
 */
export function isSameOriginRequest(request: Request): boolean {
  const fetchSite = request.headers.get("sec-fetch-site")?.toLowerCase();
  if (fetchSite && fetchSite !== "same-origin" && fetchSite !== "none") {
    return false;
  }

  const origin = request.headers.get("origin");
  if (!origin) {
    // No Origin header: allow only when Sec-Fetch-Site did not mark it cross-site
    return true;
  }

  try {
    const originUrl = new URL(origin);
    const reqUrl = new URL(request.url);
    const hostHeader = request.headers.get("x-forwarded-host") || request.headers.get("host");

    const allowedHosts = new Set<string>([reqUrl.host.toLowerCase()]);
    if (hostHeader) allowedHosts.add(hostHeader.toLowerCase());
    if (process.env.SITE_URL) {
      try {
        allowedHosts.add(new URL(process.env.SITE_URL).host.toLowerCase());
      } catch {
        // ignore invalid SITE_URL
      }
    }
    if (process.env.NEXT_PUBLIC_SITE_URL) {
      try {
        allowedHosts.add(new URL(process.env.NEXT_PUBLIC_SITE_URL).host.toLowerCase());
      } catch {
        // ignore invalid NEXT_PUBLIC_SITE_URL
      }
    }

    return allowedHosts.has(originUrl.host.toLowerCase());
  } catch {
    return false;
  }
}

/**
 * Strict allowlist validator for post-login ?next= redirects to prevent open redirects.
 */
export function sanitizeAdminNextPath(raw: string | null | undefined): string {
  if (!raw || typeof raw !== "string") return "/admin";
  const trimmed = raw.trim();
  if (!/^\/admin(\/[a-zA-Z0-9/_-]*)?$/.test(trimmed)) return "/admin";
  if (trimmed.includes("//") || trimmed.includes("..") || trimmed.includes("\\")) {
    return "/admin";
  }
  return trimmed;
}

const SCANNER_PROBE_PATTERNS: RegExp[] = [
  /(?:^|\/)\.env(?:\.|$)/i,
  /(?:^|\/)\.git(?:\/|$)/i,
  /(?:^|\/)\.svn(?:\/|$)/i,
  /(?:^|\/)\.hg(?:\/|$)/i,
  /(?:^|\/)\.aws(?:\/|$)/i,
  /(?:^|\/)\.htaccess$/i,
  /(?:^|\/)\.htpasswd$/i,
  /(?:^|\/)\.ds_store$/i,
  /(?:^|\/)wp-(?:admin|login|content|includes|config)/i,
  /(?:^|\/)xmlrpc\.php$/i,
  /(?:^|\/)phpmyadmin(?:\/|$)/i,
  /(?:^|\/)phpinfo(?:\.php)?$/i,
  /\.(?:php|asp|aspx|jsp|cgi|sql|bak|old|orig|swp|pem|key|crt|log|ini|yml|yaml)$/i,
  /(?:^|\/)(?:package\.json|package-lock\.json|tsconfig\.json|docker-compose|dockerfile|composer\.json)$/i,
  /(?:^|\/)(?:actuator|server-status|server-info|cgi-bin|shell|cmd|eval|debug)(?:\/|$)/i,
];

/**
 * Detects automated scanner/reconnaissance probes targeting secrets, backups, CMS paths,
 * or path-traversal payloads.
 */
export function isSuspiciousProbePath(pathname: string): boolean {
  let decoded = pathname;
  try {
    decoded = decodeURIComponent(pathname);
  } catch {
    return true; // malformed percent-encoding is always suspicious
  }

  if (
    decoded.includes("\0") ||
    decoded.includes("..") ||
    decoded.includes("\\") ||
    pathname.toLowerCase().includes("%00") ||
    pathname.toLowerCase().includes("%2e%2e")
  ) {
    return true;
  }

  return SCANNER_PROBE_PATTERNS.some((pattern) => pattern.test(decoded));
}
