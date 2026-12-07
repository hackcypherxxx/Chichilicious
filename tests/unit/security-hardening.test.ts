import { describe, it, expect } from "vitest";
import {
  isSameOriginRequest,
  isSuspiciousProbePath,
  sanitizeAdminNextPath,
  timingSafeEqualString,
} from "@/lib/security/http";

describe("Security Hardening & Anti-Reconnaissance Controls", () => {
  it("blocks automated vulnerability scanner probes and path traversal attempts", () => {
    const maliciousPaths = [
      "/.env",
      "/.env.local",
      "/.git/config",
      "/.aws/credentials",
      "/wp-admin/install.php",
      "/wp-login.php",
      "/xmlrpc.php",
      "/phpinfo.php",
      "/phpmyadmin/",
      "/backup.sql",
      "/config.bak",
      "/package.json",
      "/actuator/health",
      "/puppies/../../etc/passwd",
      "/puppies/%2e%2e/secret",
      "/puppies/test%00.jpg",
      "/%ZZ-malformed-encoding",
    ];

    for (const p of maliciousPaths) {
      expect(isSuspiciousProbePath(p), `Expected probe to be blocked: ${p}`).toBe(true);
    }

    const legitimatePaths = [
      "/",
      "/puppies",
      "/puppies/clara-fawn-1024",
      "/parents/arthur",
      "/upcoming-litters",
      "/apply",
      "/admin",
      "/admin/puppies/new",
      "/api/health",
    ];

    for (const p of legitimatePaths) {
      expect(isSuspiciousProbePath(p), `Expected legitimate path to pass: ${p}`).toBe(false);
    }
  });

  it("prevents open redirects on admin ?next= parameter", () => {
    expect(sanitizeAdminNextPath("/admin/puppies")).toBe("/admin/puppies");
    expect(sanitizeAdminNextPath("/admin/puppies/new")).toBe("/admin/puppies/new");
    expect(sanitizeAdminNextPath("//evil.com")).toBe("/admin");
    expect(sanitizeAdminNextPath("https://evil.com/admin")).toBe("/admin");
    expect(sanitizeAdminNextPath("/admin\\@evil.com")).toBe("/admin");
    expect(sanitizeAdminNextPath("/admin/../puppies")).toBe("/admin");
    expect(sanitizeAdminNextPath("javascript:alert(1)")).toBe("/admin");
  });

  it("enforces same-origin CSRF protection on state-changing requests", () => {
    const sameOriginReq = new Request("https://chichilicious.example/api/auth/local-login", {
      method: "POST",
      headers: {
        host: "chichilicious.example",
        origin: "https://chichilicious.example",
        "sec-fetch-site": "same-origin",
      },
    });
    expect(isSameOriginRequest(sameOriginReq)).toBe(true);

    const crossOriginReq = new Request("https://chichilicious.example/api/auth/local-login", {
      method: "POST",
      headers: {
        host: "chichilicious.example",
        origin: "https://attacker.evil",
        "sec-fetch-site": "cross-site",
      },
    });
    expect(isSameOriginRequest(crossOriginReq)).toBe(false);

    const spoofedOriginReq = new Request("https://chichilicious.example/api/auth/local-login", {
      method: "POST",
      headers: {
        host: "chichilicious.example",
        origin: "https://chichilicious.example.evil.com",
      },
    });
    expect(isSameOriginRequest(spoofedOriginReq)).toBe(false);
  });

  it("performs constant-time string comparison accurately", () => {
    expect(timingSafeEqualString("correct-secret", "correct-secret")).toBe(true);
    expect(timingSafeEqualString("correct-secret", "wrong-secret")).toBe(false);
    expect(timingSafeEqualString("short", "much-longer-secret")).toBe(false);
  });
});
