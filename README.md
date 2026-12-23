# MintBourse — Portaldot V3 Finance Studio

Independent bilingual (English/Japanese) product concept for the Portaldot ecosystem. This is not an official Portaldot product and is not affiliated with Bankr or any exchange.

**Interactive demo:** https://mintbourse.crypto5555111.chatgpt.site/studio.html

## Five modules

| Module | Interactive studio | Wallet-connected implementation |
| --- | --- | --- |
| Token launch | Configure and create fictional directory entries | Fixed-supply ERC-20 deployment, wallet approval and receipt verification |
| Token directory | Search sample tokens and browser-local verified launch records | No global chain indexer |
| DEX & liquidity | Constant-product swap, add and withdraw simulated LP shares | AMM deployment, exact-token approvals, liquidity and swaps for StudioToken pairs |
| X commands | Parse a sample command and explicitly approve a simulated swap | No X ingestion, authentication, relayer or signature |
| AI finance agent | Deterministic assistant for quotes, risks and launch plans | No LLM, external API or autonomous trading |

The wallet-connected launch and DEX are separate pages and enforce the testnet chain ID. Local Ganache tests are **not** proof of a live Portaldot deployment. No verified live token/pool deployment or swap is claimed.

## Run and test

```sh
npm ci
npm run build
npm test
npm run serve
```

Visit http://localhost:4173/studio.html. Static deployable files are in `dist/`. No API keys are needed for the simulator. No private keys or wallet credentials belong in this repository.

## Network and contracts

- Portaldot V3 Testnet: 420420777 (0x190f1ca9)
- EVM RPC: https://test-evm-rpc-v3.portaldot.dev
- EVM native currency: 18 decimals; display symbol tPOTv3.
- Solidity 0.8.24, Paris EVM target, optimizer enabled (200 runs).
- OpenZeppelin Contracts 5.0.2 and ethers 6.13.5.
- The AMM supports only exact StudioToken pairs; 0.30% LP fee. No native POT or arbitrary tokens. No global pool registry.

Native/Substrate and EVM balances may differ. Verify the wallet chain and cost before signing. No mainnet assets. Contracts are unaudited and for testnet experimentation only.

## Documentation

- [Studio guide](dist/assets/studio-guide.md)
- [Token launch guide](dist/assets/developer-guide.md)
- [DEX guide](dist/assets/dex-guide.md)
- [Operator handoff](docs/HANDOFF.md)
- [Operator proposal](docs/OPERATOR_MESSAGE.md)

Original project source: MIT (see LICENSE). Third-party licenses and notices are retained. Project name and branding are provisional; no trademark clearance is claimed.
