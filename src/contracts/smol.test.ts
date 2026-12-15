import { describe, expect, it, vi } from "vitest";

import {
  SMOL_ABSTRACT_SUPPLY_SNAPSHOT,
  getSmolAbstractTotalSupply,
} from "./smol";

describe("getSmolAbstractTotalSupply", () => {
  it("returns the live value while Abstract answers", async () => {
    const read = vi.fn().mockResolvedValue(5n * 10n ** 18n);
    expect(await getSmolAbstractTotalSupply(read)).toBe(5);
  });

  it("falls back to the snapshot when every Abstract RPC fails", async () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    const read = vi.fn().mockRejectedValue(new Error("fetch failed"));
    expect(await getSmolAbstractTotalSupply(read)).toBe(
      SMOL_ABSTRACT_SUPPLY_SNAPSHOT.totalSupply
    );
    expect(warn).toHaveBeenCalledOnce();
    warn.mockRestore();
  });
});
