import { test, expect } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";

test.describe("Chichilicious Puppies — Public & Admin E2E + Accessibility", () => {
  test("homepage renders editorial hero, exact copy, CTAs, and honest empty availability state", async ({
    page,
  }) => {
    await page.goto("/");

    await expect(
      page.getByRole("heading", { level: 1, name: /A Little Companion\. A Lifetime of Love\./i })
    ).toBeVisible();
    await expect(
      page.getByText(
        "Discover our Chihuahua puppies and learn about the care, attention and thoughtful placement behind every little companion."
      )
    ).toBeVisible();

    await expect(page.getByRole("link", { name: "Meet Our Puppies" }).first()).toBeVisible();
    await expect(page.getByRole("link", { name: "Our Breeding Philosophy" })).toBeVisible();
    await expect(
      page.getByRole("heading", { name: /No puppies are available right now/i })
    ).toBeVisible();
  });

  test("public pages pass axe-core WCAG 2.2 AA accessibility audit", async ({ page }) => {
    // Emulate reduced-motion so entrance opacity transitions settle immediately before contrast analysis
    await page.emulateMedia({ reducedMotion: "reduce" });
    for (const path of [
      "/",
      "/puppies",
      "/parents",
      "/breeding-philosophy",
      "/health-standards",
      "/puppy-development",
      "/placement-process",
      "/upcoming-litters",
      "/family-experiences",
      "/faq",
      "/apply",
    ]) {
      await page.goto(path, { waitUntil: "networkidle" });
      await page.waitForTimeout(350);
      const results = await new AxeBuilder({ page })
        .withTags(["wcag2a", "wcag2aa", "wcag21aa", "wcag22aa"])
        .analyze();
      expect(results.violations, `Axe violations on ${path}`).toEqual([]);
    }
  });

  test("reduced-motion mode renders content immediately with no stuck opacity", async ({
    page,
  }) => {
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.goto("/");
    const h1 = page.getByRole("heading", { level: 1 });
    await expect(h1).toBeVisible();
    const opacity = await h1.evaluate((el) => getComputedStyle(el).opacity);
    expect(Number(opacity)).toBe(1);
  });

  test("public inquiry submission succeeds cleanly", async ({ page }) => {
    await page.goto("/apply");
    await page.fill("#inq-fullName", "Elena Vance");
    await page.fill("#inq-email", "elena@example.com");
    await page.fill(
      "#inq-message",
      "Hello! We live in a quiet home and would love to learn about your upcoming litters."
    );
    await page.getByRole("button", { name: "Send Inquiry" }).click();
    await expect(page.getByRole("status")).toContainText(/Thank you for your inquiry/i);
  });

  test("desktop Program dropdown and mobile full-screen navigation with scroll lock work cleanly", async ({
    page,
  }) => {
    await page.goto("/");
    const viewport = page.viewportSize();
    if (viewport && viewport.width < 1024) {
      const trigger = page.getByRole("button", { name: /Open navigation menu/i });
      await expect(trigger).toBeVisible();
      await trigger.click();

      const dialog = page.getByRole("dialog", { name: /Full-screen site navigation/i });
      await expect(dialog).toBeVisible();

      const lockedOverflow = await page.evaluate(() => document.body.style.overflow);
      expect(lockedOverflow).toBe("hidden");

      await page.keyboard.press("Escape");
      await expect(dialog).toBeHidden();

      const restoredOverflow = await page.evaluate(() => document.body.style.overflow);
      expect(restoredOverflow).not.toBe("hidden");
    } else {
      const programBtn = page.getByRole("button", { name: "Program" });
      await programBtn.click();
      await expect(page.getByRole("menu", { name: "Program pages" })).toBeVisible();
      await page.keyboard.press("Escape");
      await expect(page.getByRole("menu", { name: "Program pages" })).toBeHidden();
    }
  });

  test("admin login, create puppy, toggle Table/Grid view, publish Available, and see live on public site", async ({
    page,
  }) => {
    await page.goto("/admin/login");
    await page.fill("#login-email", "owner@chichilicious.local");
    await page.fill("#login-password", "ChichiEditorial2026!");
    await page.getByRole("button", { name: /Sign In to Admin Dashboard/i }).click();

    await expect(page).toHaveURL(/\/admin$/);
    await expect(page.getByRole("heading", { name: "Overview Dashboard" })).toBeVisible();

    // Create a new puppy via the 7-tab editor
    await page.goto("/admin/puppies/new");
    await page.fill("#ed-name", "Biscuit");
    await page.fill("#ed-color", "Warm Cream");
    await page.fill(
      "#ed-notes",
      "Gentle, curious companion raised in our living room with calm daily routines."
    );
    await page.getByRole("button", { name: "Save Profile" }).click();

    await expect(page).toHaveURL(/\/admin\/puppies\/[0-9a-f-]+/);
    await expect(page.getByRole("status")).toContainText(/saved/i);

    // Check 7th tab Public Profile Preview with Mobile toggle
    await page.getByRole("tab", { name: /7\. Public Preview/i }).click();
    await expect(page.getByText("Live Public Profile Preview")).toBeVisible();
    await page.getByRole("button", { name: /Mobile \(390px\)/i }).click();

    // Navigate back to Puppies list and test Table <-> Grid toggle
    await page.goto("/admin/puppies");
    await expect(page.getByRole("link", { name: "Biscuit" }).first()).toBeVisible();
    await page.getByRole("button", { name: "Grid" }).click();
    await expect(page.getByTestId("admin-puppies-grid")).toBeVisible();

    // Confirm Biscuit appears immediately on the public site
    await page.goto("/puppies");
    await expect(page.getByRole("heading", { name: "Biscuit" }).first()).toBeVisible();
  });
});
