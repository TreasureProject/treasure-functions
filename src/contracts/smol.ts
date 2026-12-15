import { erc20Abi } from "viem";

import {
  CONTRACT_SMOL_ABSTRACT,
  CONTRACT_SMOL_L1,
  CONTRACT_SMOL_SOL,
} from "../constants";
import { parseNumber } from "../utils/number";
import { abstractClient, ethereumClient } from "../utils/provider";
import { getTokenBalance, getTokenSupply } from "../utils/solana";

// Abstract is scheduled to shut down (Dec 2026). When its RPC stops
// answering, the SMOL endpoints fall back to this snapshot instead of failing.
// Replace it with the final-block value once the chain has halted.
export const SMOL_ABSTRACT_SUPPLY_SNAPSHOT = {
  block: 90_333_231,
  timestamp: "2026-12-15T20:22:49Z",
  totalSupply: 93_626_981.127768709643096948,
};

// Reads SMOL totalSupply on Abstract, or the snapshot if Abstract is
// unreachable. Every RPC in the fallback list has already failed by the time
// this catches, so the chain (or its RPC) is down.
export const getSmolAbstractTotalSupply = async (
  read: () => Promise<bigint> = () =>
    abstractClient.readContract({
      address: CONTRACT_SMOL_ABSTRACT,
      abi: erc20Abi,
      functionName: "totalSupply",
    })
): Promise<number> => {
  try {
    return parseNumber(await read());
  } catch (error) {
    console.warn(
      `Abstract unreachable, using SMOL snapshot from block ${SMOL_ABSTRACT_SUPPLY_SNAPSHOT.block}: ${error instanceof Error ? error.message : String(error)}`
    );
    return SMOL_ABSTRACT_SUPPLY_SNAPSHOT.totalSupply;
  }
};

interface TotalSupplyResult {
  totalSupplyAbstract: number;
  totalSupplyEth: number;
  totalSupplySol: number;
}

export const getSmolContractTotalSupply =
  async (): Promise<TotalSupplyResult> => {
    const [totalSupplyAbstract, totalSupplyEth, totalSupplySol] =
      await Promise.all([
        getSmolAbstractTotalSupply(),
        ethereumClient.readContract({
          address: CONTRACT_SMOL_L1,
          abi: erc20Abi,
          functionName: "totalSupply",
        }),
        getTokenSupply(CONTRACT_SMOL_SOL),
      ]);

    return {
      totalSupplyAbstract,
      totalSupplyEth: parseNumber(totalSupplyEth),
      totalSupplySol: totalSupplySol, // Already in the correct format from getTokenSupply
    };
  };

export const getSmolBalanceOf = async (
  address: string,
  chain = "ethereum"
): Promise<number> => {
  if (chain === "solana") {
    try {
      return await getTokenBalance(CONTRACT_SMOL_SOL, address);
    } catch (error) {
      console.error(
        `Error getting Solana balance: ${error instanceof Error ? error.message : String(error)}`
      );
      return 0;
    }
  }

  return parseNumber(
    chain === "abstract"
      ? await abstractClient.readContract({
          address: CONTRACT_SMOL_ABSTRACT,
          abi: erc20Abi,
          functionName: "balanceOf",
          args: [address as `0x${string}`],
        })
      : await ethereumClient.readContract({
          address: CONTRACT_SMOL_L1,
          abi: erc20Abi,
          functionName: "balanceOf",
          args: [address as `0x${string}`],
        })
  );
};
