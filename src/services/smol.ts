import {
  CIRCULATING_SUPPLY_EXCLUDED,
  CIRCULATING_SUPPLY_EXCLUDED_EXTENDED,
  TOTAL_SUPPLY_EXCLUDED,
} from "../constants";
import { getSmolBalanceOf } from "../contracts/smol";
import { getSmolContractTotalSupply } from "../contracts/smol";
import { sumArray } from "../utils/array";
import { dedupeExclusions } from "../utils/exclusions";

// Define types for the service
interface ExcludedBalance {
  name: string;
  addresses: string[];
  balance: number;
}

interface TotalSupplyResult {
  totalSupply: number;
  totalSupplyAbstract: number;
  totalSupplyEth: number;
  totalSupplySol: number;
  excludedBalances: ExcludedBalance[];
}

interface CirculatingSupplyResult {
  totalSupply: number;
  totalExcluded: number;
  circulatingSupply: number;
  excludedBalances: ExcludedBalance[];
}

// Helper function to determine chain from address name
const getChainFromName = (name: string): string => {
  if (name.includes("(abstract)")) return "abstract";
  if (name.includes("(eth)")) return "ethereum";
  if (name.includes("(treasure)")) return "treasure";
  if (name.includes("(sol)")) return "solana";
  return "ethereum"; // Default to Ethereum
};

export const getSmolTotalSupply = async (): Promise<TotalSupplyResult> => {
  const { totalSupplyAbstract, totalSupplyEth, totalSupplySol } =
    await getSmolContractTotalSupply();

  // Hardcoded because the total supply is not minted yet
  const totalSupply = 1_210_995_204.282397572845138055;
  // const totalSupply = totalSupplyEth + totalSupplySol;

  const excludedList = Object.entries(TOTAL_SUPPLY_EXCLUDED);
  const excludedBalances = await Promise.all(
    excludedList.map(([name, addresses]) =>
      Promise.all(
        addresses.map((address) =>
          getSmolBalanceOf(address, getChainFromName(name))
        )
      )
    )
  );

  const totalExcluded = excludedBalances.reduce(
    (acc, balances) => acc + sumArray(balances),
    0
  );

  return {
    totalSupply: totalSupply - totalExcluded,
    totalSupplyAbstract,
    totalSupplyEth,
    totalSupplySol,
    excludedBalances: excludedList.map(([name, addresses], i) => ({
      name,
      addresses,
      balance: sumArray(excludedBalances[i]),
    })),
  };
};

export const getSmolCirculatingSupply =
  async (): Promise<CirculatingSupplyResult> => {
    // For now, we'll use the same excluded addresses as MAGIC
    // In a production environment, this should be updated with SMOL-specific exclusions
    // The MAGIC list has per-chain entries such as (eth) and (arb1) for one
    // wallet. SMOL has no Arbitrum contract, so both resolve to Ethereum and
    // would subtract the same balance twice without the dedupe.
    const excludedList = dedupeExclusions(
      Object.entries({
        ...CIRCULATING_SUPPLY_EXCLUDED,
        ...CIRCULATING_SUPPLY_EXCLUDED_EXTENDED,
      }),
      getChainFromName
    );
    const totalSupplyData = await getSmolTotalSupply();
    const totalSupply = totalSupplyData.totalSupply;

    const excludedBalances = await Promise.all(
      excludedList.map(([name, addresses]) =>
        Promise.all(
          addresses.map((address) =>
            getSmolBalanceOf(address, getChainFromName(name))
          )
        )
      )
    );

    const totalExcluded = excludedBalances.reduce(
      (acc, balances) => acc + sumArray(balances),
      0
    );

    return {
      totalSupply,
      totalExcluded,
      circulatingSupply: totalSupply - totalExcluded,
      excludedBalances: excludedList.map(([name, addresses], i) => ({
        name,
        addresses,
        balance: sumArray(excludedBalances[i]),
      })),
    };
  };
