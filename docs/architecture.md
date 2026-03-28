# Architecture

This repository separates:
- domain logic
- Symbol-specific integration
- Bitcoin-specific integration
- application orchestration
- CLI entrypoints

Persistence rules:
- swap records persist operational context and chain state
- new swap records do not persist Symbol private keys or Bitcoin WIF values
- runtime signing credentials are provided from environment at execution time
- swap records persist `btcNetwork` so derived addresses and WIF decoding stay network-consistent after creation
- terminal persisted records scrub secret preimage, private keys, and WIF values
- persisted error messages are bounded and truncated before storage
- persisted identifiers and key material use fixed-format validation where possible

The MVP is intentionally narrow:
- one swap at a time
- file-based persistence
- no REST server
- no matching engine

Bitcoin network model:
- runtime Bitcoin support covers `regtest` and `testnet`
- `BTC_NETWORK` controls HTLC address derivation, destination address derivation, and WIF decoding
- automated real E2E remains `regtest`-only because it mines confirmations with `generatetoaddress`

High-level flow:

```mermaid
flowchart TD
  A["Alice: generate 32-byte secret"] --> B["Alice: compute HASH256(secret)"]
  B --> C["Alice: announce Symbol SecretLock"]
  C --> D{"Symbol lock confirmed?"}

  D -->|Yes| E["Bob: build BTC HTLC with same secretHash"]
  E --> F["Bob: fund BTC P2WSH HTLC"]
  F --> G{"BTC funding confirmed?"}

  G -->|Yes| H["Alice: redeem BTC HTLC with secret"]
  H --> I["Secret becomes visible on Bitcoin"]
  I --> J["Bob: extract secret from redeem tx"]
  J --> K["Bob: announce Symbol SecretProof"]
  K --> L{"Symbol proof confirmed?"}
  L -->|Yes| M["COMPLETED"]

  D -->|No, Symbol lock expires| X["SYMBOL_EXPIRED"]
  G -->|Alice does not redeem before refund locktime| R["Bob: refund BTC HTLC"]
  R --> S{"BTC refund confirmed?"}
  S -->|Yes| T["BTC_REFUND_CONFIRMED"]
```

Persisted state machine:

```mermaid
stateDiagram-v2
  [*] --> INIT
  INIT --> SYMBOL_LOCK_BUILT
  SYMBOL_LOCK_BUILT --> SYMBOL_LOCK_ANNOUNCED
  SYMBOL_LOCK_ANNOUNCED --> SYMBOL_LOCK_CONFIRMED

  SYMBOL_LOCK_CONFIRMED --> BTC_HTLC_BUILT
  BTC_HTLC_BUILT --> BTC_HTLC_FUNDED
  BTC_HTLC_FUNDED --> BTC_HTLC_CONFIRMED

  BTC_HTLC_CONFIRMED --> BTC_REDEEM_BROADCAST
  BTC_REDEEM_BROADCAST --> BTC_REDEEM_CONFIRMED
  BTC_REDEEM_CONFIRMED --> SYMBOL_PROOF_ANNOUNCED
  SYMBOL_PROOF_ANNOUNCED --> SYMBOL_PROOF_CONFIRMED
  SYMBOL_PROOF_CONFIRMED --> COMPLETED

  SYMBOL_LOCK_CONFIRMED --> SYMBOL_EXPIRED
  BTC_HTLC_CONFIRMED --> BTC_REFUND_BROADCAST
  BTC_REFUND_BROADCAST --> BTC_REFUND_CONFIRMED

  INIT --> FAILED
  SYMBOL_LOCK_BUILT --> FAILED
  SYMBOL_LOCK_ANNOUNCED --> FAILED
  SYMBOL_LOCK_CONFIRMED --> FAILED
  BTC_HTLC_BUILT --> FAILED
  BTC_HTLC_FUNDED --> FAILED
  BTC_HTLC_CONFIRMED --> FAILED
  BTC_REDEEM_BROADCAST --> FAILED
  BTC_REDEEM_CONFIRMED --> FAILED
  SYMBOL_PROOF_ANNOUNCED --> FAILED
  BTC_REFUND_BROADCAST --> FAILED
```
