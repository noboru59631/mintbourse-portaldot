# MintBourse Studio — Developer Guide v0.5

## Start
Run `npm ci && npm run build && npm test && npm run serve`. Open `/studio.html`. The studio is an interactive, offline simulation with no external services or keys. Choose EN or Japanese in the header. The UI preference is browser-local.

## Demo walkthrough
1. Launch: enter a name, symbol, and supply. Simulate creation. No contract is deployed.
2. Directory: search the sample token symbols, including the one just created. Filter browser-local testnet records from the wallet launch application. These are local records, not a live global index.
3. Exchange: simulate a swap, reverse direction, add liquidity in the reserve ratio, and withdraw demo shares. The state update uses 18-decimal integer arithmetic, a 0.30% fee, and 0.5% illustrative slippage tolerance. All asset quantities are fictional.
4. Social: parse `@mintbourse swap 10 MBTEST for MUSD`, review the quote and minimum, check the consent box, then simulate approval. Pool changes invalidate pending quotes. No post is sent, no X API or wallet is accessed, and approval is not a cryptographic signature.
5. Finance agent: ask for a sample quote, risk checklist, launch plan or pool explanation. Local rules only; no AI inference, prices, custody, signing, or trading.

## Implementation
`studio.html`, `studio.css`, `studio.mjs`, `studio-core.mjs`, and `studio-i18n.mjs` implement the demo. Session state lives in memory and resets on reload; the language and previously recorded wallet launch history are local. The demo does not write to the live wallet history. The existing launch and DEX pages provide separate testnet-only wallet workflows. Their contracts and local test suites are included in the source.

## Verification and remaining work
Local tests validate language coverage, integer AMM arithmetic, conservation, mint/withdraw share accounting, invalid input and command grammar. Ganache is not the Portaldot network. Deployments need actual testnet receipts and event verification. Before any mainnet consideration: independent security review, threat model, global token/pool index, audited routing and token policies, onchain event monitoring, authenticated social integration, wallet-bound commands with nonce/expiry and explicit confirmation, privacy review, and operator/legal review. No external AI or X service is implemented.
