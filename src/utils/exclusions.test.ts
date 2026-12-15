import { describe, expect, it } from "vitest";

import { dedupeExclusions } from "./exclusions";

const toEthereum = (name: string) =>
  name.includes("(sol)") ? "solana" : "ethereum";

describe("dedupeExclusions", () => {
  it("counts an address once when two names resolve to the same chain", () => {
    expect(
      dedupeExclusions(
        [
          ["Treasury (eth)", ["0xAbC"]],
          ["Treasury (arb1)", ["0xabc"]],
        ],
        toEthereum
      )
    ).toEqual([["Treasury (eth)", ["0xAbC"]]]);
  });

  it("keeps the same address on different chains", () => {
    expect(
      dedupeExclusions(
        [
          ["Wallet (eth)", ["0xabc"]],
          ["Wallet (sol)", ["0xabc"]],
        ],
        toEthereum
      )
    ).toEqual([
      ["Wallet (eth)", ["0xabc"]],
      ["Wallet (sol)", ["0xabc"]],
    ]);
  });

  it("keeps the other addresses of a partly duplicated entry", () => {
    expect(
      dedupeExclusions(
        [
          ["A (eth)", ["0x1"]],
          ["B (arb1)", ["0x1", "0x2"]],
        ],
        toEthereum
      )
    ).toEqual([
      ["A (eth)", ["0x1"]],
      ["B (arb1)", ["0x2"]],
    ]);
  });
});
