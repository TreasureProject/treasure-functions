import { abstract, arbitrum, mainnet } from "viem/chains";
import { describe, expect, it } from "vitest";

import { rpcUrlsFor } from "./provider";

describe("rpcUrlsFor", () => {
  it("puts the public RPCs first and Alchemy last", () => {
    expect(rpcUrlsFor(mainnet.id, "key")).toEqual([
      "https://eth.drpc.org",
      "https://ethereum-rpc.publicnode.com",
      "https://eth-mainnet.g.alchemy.com/v2/key",
    ]);
    expect(rpcUrlsFor(arbitrum.id, "key")).toEqual([
      "https://arb1.arbitrum.io/rpc",
      "https://arbitrum-one-rpc.publicnode.com",
      "https://arb-mainnet.g.alchemy.com/v2/key",
    ]);
    expect(rpcUrlsFor(abstract.id, "key")).toEqual([
      "https://api.mainnet.abs.xyz",
      "https://abstract-mainnet.g.alchemy.com/v2/key",
    ]);
  });

  it("leaves Alchemy out when the key is empty or missing", () => {
    expect(rpcUrlsFor(mainnet.id, "")).toEqual([
      "https://eth.drpc.org",
      "https://ethereum-rpc.publicnode.com",
    ]);
    expect(rpcUrlsFor(arbitrum.id)).toHaveLength(2);
  });

  it("returns nothing for an unknown chain", () => {
    expect(rpcUrlsFor(1234, "key")).toEqual([]);
  });
});
