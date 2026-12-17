# Treasure Functions

Serverless functions for the Treasure ecosystem

## Development

### Pre-requisites

- Node v22+ (the Lambda runtime is `nodejs22.x`)

### Setup

Install dependencies:

```sh
npm install
```

Create an environment variables file based off the example and fill in with your values:

```sh
cp .env.example .env
```

### Run

Invoke any function locally by replacing `functionName` in the following command:

```sh
serverless invoke local -f functionName
```

### Deploy

Merge changes to `main` branch to automatically deploy to Treasure's AWS instance via GitHub Actions. Changes will be visible in ~5 minutes after cache expires.

`main` is protected and every merge deploys, so test before merging. To dry-run the deploy job with the real repository secrets without deploying, push a temporary branch whose `.github/workflows/deploy.yaml` runs `serverless package && serverless info` in place of `deploy`, run `gh workflow run deploy.yaml --ref <branch>`, then delete the branch.

The API sits behind Cloudflare. When checking a deploy, add a throwaway query string (`?cb=123`) and read the `cf-cache-status` header, or you may be looking at a cached response.

## Supply endpoints

Exchanges poll these, so a wrong number or a 500 is visible outside Treasure.

| endpoint                                           | handler                                          |
| -------------------------------------------------- | ------------------------------------------------ |
| `/total-supply`, `/magic/total-supply`             | `getMagicTotalSupply`                            |
| `/circulating-supply`, `/magic/circulating-supply` | `getMagicCirculatingSupply`                      |
| `/smol/total-supply`, `/smol/circulating-supply`   | `getSmolTotalSupply`, `getSmolCirculatingSupply` |

Add `?more=true` to any of them to get every excluded address and its live balance.

### How MAGIC supply is calculated

- **Total supply** = Ethereum `totalSupply()` minus the balances in `TOTAL_SUPPLY_EXCLUDED` (burn addresses such as `0xdead` on Ethereum and Arbitrum). MAGIC on Arbitrum is bridged from Ethereum, so it is not added again.
- **Circulating supply** = total supply minus the live balances of every address in `CIRCULATING_SUPPLY_EXCLUDED`, `CIRCULATING_SUPPLY_EXCLUDED_EXTENDED` and `MAGIC_CIRCULATING_SUPPLY_EXCLUDED`.

The chain an address is read on comes from its label: `(eth)` reads Ethereum, anything else reads Arbitrum.

### Editing the exclusion lists (`src/constants.ts`)

- The lists should match the wallet list Treasure discloses to exchanges (the token schedule sent to Upbit). Change them together.
- The SMOL endpoints reuse `CIRCULATING_SUPPLY_EXCLUDED` and `CIRCULATING_SUPPLY_EXCLUDED_EXTENDED`. Anything that must not affect SMOL goes in `MAGIC_CIRCULATING_SUPPLY_EXCLUDED`.
- Treasure Chain is shut down. All MAGIC bridged to it is held by the zkSync L1 Native Token Vault `0xbeD1EB542f9a5aA6419Ff3deb921A372681111f6` on Ethereum, which is excluded by its live balance.
- Prefer a live address balance over a hardcoded number, so anyone can verify the figure on a block explorer.

### RPC providers (`src/utils/provider.ts`)

Each chain tries free public RPCs first and Alchemy last (`ALCHEMY_API_KEY` repository secret). Each endpoint gets 1.5s and no retries, so a whole chain fails inside the 6s Lambda timeout. Without the key, Alchemy is skipped and the public endpoints are used alone.

### Abstract

Abstract is scheduled to shut down. If every Abstract RPC fails, the SMOL code uses `SMOL_ABSTRACT_SUPPLY_SNAPSHOT` (`src/contracts/smol.ts`) and logs a warning. After the chain halts, replace the snapshot with the value at the final block, and exclude the Hyperlane MAGIC left on Abstract from MAGIC circulating supply.
