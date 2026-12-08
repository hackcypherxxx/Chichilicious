import { describe, expect, it } from "vitest";
import { buildPaginationTokens } from "@/components/public/PuppyFilterGrid";

describe("Puppy catalogue pagination tokens", () => {
  it("lists every page directly when total pages are 7 or fewer", () => {
    expect(buildPaginationTokens(1, 1)).toEqual([1]);
    expect(buildPaginationTokens(2, 5)).toEqual([1, 2, 3, 4, 5]);
    expect(buildPaginationTokens(4, 7)).toEqual([1, 2, 3, 4, 5, 6, 7]);
  });

  it("uses compact ellipses around the active page when there are many pages", () => {
    expect(buildPaginationTokens(1, 12)).toEqual([1, 2, "ellipsis", 12]);
    expect(buildPaginationTokens(6, 12)).toEqual([1, "ellipsis", 5, 6, 7, "ellipsis", 12]);
    expect(buildPaginationTokens(12, 12)).toEqual([1, "ellipsis", 11, 12]);
  });
});
