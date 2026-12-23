# Operator handoff

MintBourse is an independent prototype for community discussion. The aim is to make Portaldot easier to discover and use, not to issue a real-value token or solicit investment.

The five-module studio is available at https://mintbourse.crypto5555111.chatgpt.site/studio.html. The simulator requires no wallet, account, API key or funds. Separate launch and DEX pages contain testnet-only wallet integration and locally tested ERC-20 / AMM contracts. No live deployment is established.

## Proposed development phases
1. Review runtime and EVM compatibility; deploy and verify test contracts with an authorized testnet wallet.
2. Build chain-wide token and pool discovery with indexed creation events, verification, metadata and safety flags.
3. Add audited pool factory/routing, liquidity and operational controls.
4. Design a consent-preserving social command service with X authentication, wallet authorization, nonce, expiration, transaction previews and replay protection.
5. Integrate a read-only finance agent, then evaluate transaction proposals with explicit wallet consent. Never infer a trading authorization from a social post.

Mainnet is out of scope until audit, governance, compliance and operational readiness are addressed. License information is in LICENSE and third-party notices.
