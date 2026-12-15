/**
 * Drops any address an earlier entry already covers on the same chain, so a
 * wallet listed under two names that resolve to one chain is counted once.
 * Entries left with no addresses are removed.
 */
export const dedupeExclusions = (
  entries: [string, string[]][],
  getChain: (name: string) => string
): [string, string[]][] => {
  const seen = new Set<string>();
  return entries
    .map(([name, addresses]): [string, string[]] => {
      const chain = getChain(name);
      return [
        name,
        addresses.filter((address) => {
          const key = `${chain}:${address.toLowerCase()}`;
          if (seen.has(key)) return false;
          seen.add(key);
          return true;
        }),
      ];
    })
    .filter(([, addresses]) => addresses.length > 0);
};
