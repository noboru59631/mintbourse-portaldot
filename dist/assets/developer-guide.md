# MintBourse Launch v0.3 — Developer guide

## Scope

MintBourse is an independent testnet-only prototype for creating fixed-supply ERC-20 tokens with the user's own EVM wallet. It uses no external AI, social-account access, server wallet, backend, or transaction scheduler. The English interface is the default; Japanese is optional. All project documentation and source comments are English. Translation strings are intentionally bilingual.

## Architecture

- `index.html` and `style.css`: responsive interface.
- `i18n.mjs`: translations and structured UI errors.
- `core.mjs`: validated inputs and chain gate.
- `app.js`: wallet reads, explicit signing, local transaction history, verification.
- `assets/token.json`: compiled constructor/deployment bytecode, runtime bytecode, and ABI.
- `assets/StudioToken.sol`: ERC-20 source, built from OpenZeppelin Contracts 5.0.2.
- `scripts/build.cjs` and `scripts/test.cjs`: reproducible compilation and local tests in the source distribution.

The token mints once to the deployer in its constructor. There is no additional mint function, owner privilege, pause, tax, or upgrade mechanism. Standard transfer and allowance features come from OpenZeppelin. The app requires a whole-token supply between 1 and 1 trillion and 18 decimal places. Direct contract calls are not subject to every UI validation rule.

## Testnet launch

1. Open the app in an EIP-1193 browser wallet.
2. Connect to Portaldot V3 Testnet, chain ID 420420777 (hex 0x190f1ca9).
3. Confirm the address and spendable testnet EVM balance. Native Substrate balance alone is not proof of EVM funds.
4. Enter a name, symbol, and supply. The example is MintBourse Test / MBTEST / 1,000,000.
5. Select Review & estimate gas. Verify the recipient, required funds, and wallet fee.
6. Confirm the testnet/name-rights checkbox and select Sign & deploy in wallet. Review and sign in the wallet.
7. Copy the transaction hash and contract address. Use Check status if verification remains pending.

RPC: https://test-evm-rpc-v3.portaldot.dev
Official guide: https://github.com/ItsCogumellum/portaldot-v3-testnet-guide
Gas model reference: https://docs.parity.io/smart-contracts/for-eth-devs/gas-model/

The application sends only one transaction on explicit user authorization. It does not retry automatically. It checks the chain and sender immediately before requesting signature, and invalidates reviews when inputs, account or chain change. An estimate expires after three minutes.

## Verification criteria

A successful receipt alone is insufficient. Verify all of:

- Receipt status 1 and a valid contract address.
- Sender matches the approved account; contract creation has no recipient and zero native transfer value.
- Transaction input matches compiled bytecode and encoded constructor arguments.
- Runtime code matches the expected artifact.
- Read-only calls match name, symbol, decimals and total supply.
- A Transfer event from the zero address, emitted by the new contract, credits the deploying wallet with the exact initial supply.

Record the chain ID, transaction hash, contract address, receipt block, metadata and initial Transfer log. If any item is unavailable, mark it unverified. The read-only RPC may be unavailable or CORS-restricted; the app may fall back to a wallet provider on the verified testnet. Wallet/RPC error detail may remain in the provider's own language. There is no independent finality proof beyond the returned receipt and state checks.

## Local privacy and limitations

Wallet addresses, history and language preference are browser-local. Do not publish these records without permission. Clearing browser storage removes history. No access to private keys or seed phrases is needed. No DEX, swap, liquidity, token factory, registry, social integration, fee collection, indexer, or mainnet deployment is part of this version. New tokens do not automatically have market value.

Do not use this unaudited prototype with real assets. Maintain an independently reviewed audit, threat model, name/trademark check, chain-specific compatibility and legal review before any public mainnet offering. Never use an operator's or user's seed phrase in application code.
