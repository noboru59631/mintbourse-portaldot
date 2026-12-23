# MintBourse DEX — v0.4 testnet proof of concept

MintBourse DEX is an independent, unaudited constant-product AMM for Portaldot V3 Testnet (420420777). It is not an official Portaldot integration. Its contracts and user interface are original implementations with OpenZeppelin components under MIT license. It does not copy a proprietary exchange interface.

## Testnet workflow

1. Use the existing token launch page to deploy two different fixed-supply StudioToken contracts. Record their verified addresses. Native tPOTv3 is used only for fees and deposits; it is not a trading asset in this version.
2. Open DEX, connect the testnet wallet, and enter the two token contract addresses. Only exact StudioToken runtime bytecode is accepted by the UI and by the pool constructor.
3. Review the pool deployment estimate and sign in the wallet. The pool does not receive assets at creation. A successful receipt and matching pool bytecode and token addresses are required before it is marked verified.
4. Open the new pool address. On the Add liquidity tab, enter maximum amounts for both tokens and get a quote. The first deposit sets the initial price; subsequent deposits are constrained by the existing reserve ratio. Review and sign the exact token approvals separately, then refresh the quote and review the liquidity transaction.
5. Use Swap to obtain an onchain quote. Approve only the required input amount, quote again, review the minimum amount received and sign. The user can revoke residual allowances separately.
6. Remove liquidity by entering LP shares (18-decimal display). The quote shows both expected amounts and minimum outputs. Sign only after checking the values.
7. Share the pool link or address with another testnet user. Each user holds their own assets and signatures.

## Formula and safeguards

- Fee: 30 basis points, retained in pool reserves for LPs.
- Exact-input output: floor(amountIn × 9970 × reserveOut / (reserveIn × 10000 + amountIn × 9970)).
- First LP shares: integer square root of the product of the initial raw token amounts.
- Later LP shares are proportional to the existing reserve ratio, with required inputs rounded up.
- Withdrawal is proportional to shares. Shares are nontransferable.
- No owner, fee controller, upgrade, rescue or mint function exists.
- Pool deployment reverts outside the configured testnet chain ID. The frontend rechecks the wallet chain and sender on each reviewed write.
- Slippage limits and a five-minute contract deadline protect reviewed liquidity and swap transactions. A UI review expires after three minutes; a quote expires for review after one minute.
- Incoming transfers must exactly match the requested amount. Only the exact locally compiled StudioToken runtime is accepted. Arbitrary ERC-20s, fee-on-transfer tokens, wrapped coins and native coin pairs are intentionally excluded.
- Do not directly transfer ERC-20s to the pool. Unsolicited transfers are not included in tracked reserves and cannot be retrieved by an admin.
- Quotes can become stale between read and execution. Pool prices are not external market oracles. Liquidity providers can incur impermanent loss. This is a prototype, not an audited exchange.

## Limitations

No central factory, canonical registry, pool enumeration, shared liquidity indexer, routing, fiat prices, order book, trade aggregation or wrapped native asset. A user deploys one pool per chosen pair and shares its address manually. Other pools for the same pair may exist. Local history is stored only in the user's browser. A wallet or RPC may reject reads or writes, and estimates can include high runtime storage deposits.

A local Ganache test on the matching chain ID checks pool deployment, fixed runtime verification, additions, swaps, fees, invariants, deadline/slippage failures, removal and chain guard. Ganache is not Portaldot. Live testnet pool deployment, real transaction charges and real-chain interoperability still require user-signed transactions and independently verifiable receipts. No mainnet use.

## Reproduce

Run npm ci, npm run build, npm test, and npm run serve from the source package. The frontend is static. Solidity 0.8.24, optimizer 200 runs, Paris EVM target, OpenZeppelin 5.0.2 and ethers 6.13.5. The pool artifact is generated in assets/pool.json.

## Operator roadmap

Verify compatibility and gas/storage costs on Portaldot; commission independent security review; adopt a canonical factory and indexer; evaluate a verified wrapped tPOT implementation; test multiple independent wallets; add documented routing only after testing. Keep testnet and mainnet separate. Confirm regulatory and intellectual-property clearance before any real-asset service.
