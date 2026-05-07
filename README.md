# Symbol BTC Atomic Swap MVP

Minimal atomic swap proof of concept using:

- Symbol SDK (TypeScript)
- Bitcoin Core regtest/testnet
- Symbol `SecretLockTransaction`
- Symbol `SecretProofTransaction`
- Bitcoin P2WSH HTLC with `OP_HASH256`

This repository is for correctness testing, not production deployment.

Current state:
- core flow is implemented in TypeScript
- unit tests and mocked integration tests exist
- real Symbol node / real Bitcoin chain verification is still your responsibility
- protocol shape is atomic swap, but implementation maturity is still MVP / PoC

---

## What this does

This project implements a minimal Symbol ↔ BTC atomic swap MVP with:
- Symbol `SecretLock`
- Bitcoin regtest/testnet HTLC funding/redeem/refund
- Symbol `SecretProof`
- file-based swap persistence

The concrete operator flow is documented in `Minimal swap flow` below.

This is not just a generic cross-chain swap demo.
It uses the same `HASH256(secret)` across both chains, reveal-on-redeem semantics on Bitcoin, and timeout/refund paths on both sides.
That is enough to call it an atomic swap MVP, not a production-grade atomic swap system.

---

## What this does not do

This project does **not** include:

- frontend
- order book
- matching engine
- production security hardening
- HSM integration
- multi-user API
- advanced chain reorg handling

If you try to treat this as production-ready, that is a design error.

---

## Current weaknesses and countermeasures

Weak points in the current MVP:
- real-chain verification is still incomplete
- chain reorg handling is weak
- fee management and stuck transaction handling are weak
- watcher-driven operation is not resilient to long coordinator downtime
- key management is developer-grade, not production-grade

Current countermeasures in this repository:
- explicit state machine with bounded transitions
- retryable vs terminal failure separation
- refund path implemented instead of deferred
- secret and signing material scrubbed from terminal persisted records
- fixed-format validation for keys, hashes, addresses, and persisted records
- command-scoped env validation before execution

Remaining TODO:
1. run manual Bitcoin testnet flow end to end and record failures
2. run real Symbol + Bitcoin regtest E2E repeatedly until stable
3. harden confirmation policy for reorg-prone states
4. add fee bump / stuck transaction recovery strategy
5. isolate signing credentials from the coordinator process
6. define recovery rules for watcher downtime and restart gaps

---

## Core rules

- Shared hash algorithm is fixed to `HASH256`
- Symbol uses `LockHashAlgorithm.HASH_256`
- Bitcoin uses `OP_HASH256`
- Symbol timeout must be longer than Bitcoin timeout
- Refund path is mandatory, not optional

---

## Repository structure

```text
symbol-btc-cross-chain-swap/
├─ README.md
├─ SPEC.md
├─ package.json
├─ tsconfig.json
├─ .env.example
├─ docker-compose.yml
├─ bitcoin/
├─ scripts/
├─ src/
└─ docs/
```

Main directories:
- `src/app`: use cases and swap orchestration
- `src/bitcoin`: Bitcoin HTLC, RPC, spend, and watcher logic
- `src/symbol`: Symbol lock/proof, client, and watcher logic
- `src/cli`: command entrypoints, parsing, and presenters
- `src/domain`: types, validation, and state machine
- `src/infra`: file store, logger, and clock
- `src/test`: unit, integration, and real E2E tests

See `SPEC.md` for the complete design.

---

## Prerequisites

You need:

- Node.js 20+
- pnpm or npm
- Docker with Compose support
- a reachable Symbol node
- Bitcoin Core regtest via the provided Docker setup, or a reachable Bitcoin testnet node

---

## Environment

Create `.env` from `.env.example`.

Required groups:
- Symbol network: `SYMBOL_NODE_URL`, `SYMBOL_GENERATION_HASH`, `SYMBOL_EPOCH_ADJUSTMENT`, `SYMBOL_NETWORK_TYPE`
- Symbol actors: `ALICE_SYMBOL_PRIVATE_KEY`, `BOB_SYMBOL_ADDRESS`
- Bitcoin network: `BTC_NETWORK`
- Bitcoin RPC: `BTC_RPC_URL`, `BTC_RPC_USER`, `BTC_RPC_PASSWORD`, `BTC_WALLET_NAME`
- Bitcoin actors: `BTC_ALICE_WIF`, `BTC_BOB_WIF`, `BTC_ALICE_PUBKEY_HEX`, `BTC_BOB_PUBKEY_HEX`

Operational values:
- `BTC_MIN_CONFIRMATIONS`
- `SYMBOL_MIN_CONFIRMATIONS`
- `SWAP_DATA_DIR`
- `LOG_LEVEL`

Example:

```dotenv
SYMBOL_NODE_URL=http://localhost:3000
SYMBOL_GENERATION_HASH=3B5E1FA6445653C971A50687E75E6D09FB30481055E3990C84B25E9222DC1155
SYMBOL_EPOCH_ADJUSTMENT=1616694977
SYMBOL_NETWORK_TYPE=152

ALICE_SYMBOL_PRIVATE_KEY=
BOB_SYMBOL_ADDRESS=

BTC_NETWORK=testnet
BTC_RPC_URL=http://127.0.0.1:18332
BTC_RPC_USER=bitcoin
BTC_RPC_PASSWORD=bitcoin
BTC_WALLET_NAME=swapbob

BTC_ALICE_WIF=
BTC_BOB_WIF=
BTC_ALICE_PUBKEY_HEX=
BTC_BOB_PUBKEY_HEX=

BTC_MIN_CONFIRMATIONS=1
SYMBOL_MIN_CONFIRMATIONS=1

SWAP_DATA_DIR=./data
LOG_LEVEL=debug
```

Do not commit real keys.

Validation rules:
- Symbol addresses are expected in 39-character base32 form
- Symbol generation hash must be 64 hex characters
- Bitcoin network must be `regtest` or `testnet`
- Bitcoin pubkeys must be compressed 33-byte hex
- Bitcoin WIF values must match WIF-style Base58 form
- `symbol-amount` and `btc-amount-sats` must be positive integers

Command-specific minimum env:
- `create`: `SYMBOL_NODE_URL`, `SYMBOL_GENERATION_HASH`, `SYMBOL_EPOCH_ADJUSTMENT`, `SYMBOL_NETWORK_TYPE`, `BOB_SYMBOL_ADDRESS`, `BTC_NETWORK`, `BTC_RPC_URL`, `BTC_WALLET_NAME`, `BTC_ALICE_PUBKEY_HEX`, `BTC_BOB_PUBKEY_HEX`, `SWAP_DATA_DIR`
- `status`: `SWAP_DATA_DIR`
- `watch`: `BTC_RPC_USER`, `BTC_RPC_PASSWORD`, `BTC_MIN_CONFIRMATIONS`, `SYMBOL_MIN_CONFIRMATIONS`, `SWAP_DATA_DIR`
- `btc-fund`: `BTC_RPC_USER`, `BTC_RPC_PASSWORD`, `SWAP_DATA_DIR`
- `btc-redeem`: `BTC_RPC_USER`, `BTC_RPC_PASSWORD`, `BTC_ALICE_WIF`, `SWAP_DATA_DIR`
- `btc-refund`: `BTC_RPC_USER`, `BTC_RPC_PASSWORD`, `BTC_BOB_WIF`, `SWAP_DATA_DIR`
- `symbol-lock`: `ALICE_SYMBOL_PRIVATE_KEY`, `SWAP_DATA_DIR`
- `symbol-proof`: `ALICE_SYMBOL_PRIVATE_KEY`, `SWAP_DATA_DIR`

You can validate one target without running it:

```bash
npm run cli -- check-env --for real-e2e
npm run cli -- check-env --for testnet-manual
```

If validation fails, the CLI returns grouped env errors on stderr:

```json
{
  "ok": false,
  "error": true,
  "retryable": false,
  "code": "INVALID_ENV",
  "name": "CliUsageError",
  "message": "Invalid environment for target: real-e2e; missing: BTC_RPC_USER; invalid: BTC_RPC_URL"
}
```

Supported `--for` targets:
- `create`: persisted swap creation inputs
- `status`: read-only local record inspection
- `watch`: polling watcher execution
- `btc-fund`: Bitcoin funding broadcast
- `btc-redeem`: Alice BTC redeem path
- `btc-refund`: Bob BTC refund path
- `symbol-lock`: Symbol lock signing and announce
- `symbol-proof`: Symbol proof signing and announce
- `real-e2e`: automated regtest-only end-to-end execution
- `testnet-manual`: manual Bitcoin testnet execution path

---

## Install

Use either package manager:

```bash
pnpm install
```

or

```bash
npm install
```

---

## Start Bitcoin regtest

```bash
docker compose up -d
```

Expected result:
- start `bitcoind`
- create wallet
- mine initial blocks
- prepare spendable funds

If those steps do not happen, your local regtest bootstrap is incomplete.

---

## Development scripts

Optional local helpers:

```bash
./scripts/dev-up.sh
./scripts/dev-down.sh
./scripts/mine-blocks.sh 1
./scripts/fund-bob-wallet.sh
```

Typical usage:
- `dev-up.sh`: start local support services
- `dev-down.sh`: stop local support services
- `mine-blocks.sh`: advance regtest confirmations
- `fund-bob-wallet.sh`: top up the Bob-side Bitcoin wallet

Adjust them to your environment. They are convenience wrappers, not protocol requirements.

---

## Minimal swap flow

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

### 1. Create a swap

```bash
npm run cli -- create \
  --symbol-amount 10 \
  --btc-amount-sats 50000 \
  --symbol-recipient TB... \
  --btc-alice-pubkey 02... \
  --btc-bob-pubkey 03...
```

Input rules:
- `--symbol-amount`: positive integer string
- `--btc-amount-sats`: positive integer
- `--symbol-recipient`: 39-character Symbol address
- `--btc-alice-pubkey`, `--btc-bob-pubkey`: compressed 33-byte pubkey hex

This generates:
- swap record
- secret
- secret hash

Example output:

```json
{
  "ok": true,
  "command": "create",
  "data": {
    "swapId": "2b6c0b4b-9d1e-4a66-8fb0-7ff5f9f5b6c0",
    "status": "INIT",
    "secretHashHex": "2f287b4d3d4910f6cada9e1bd1b4648099e8c52c81aa4a6aebfa6fc86f19834e",
    "path": "./data/swaps/2b6c0b4b-9d1e-4a66-8fb0-7ff5f9f5b6c0.json"
  }
}
```

---

### 2. Lock Symbol

```bash
npm run cli -- symbol-lock --swap-id <swapId>
```

This should:
- build Symbol `SecretLockTransaction`
- announce transaction
- save tx hash

Typical output:

```json
{
  "ok": true,
  "command": "symbol-lock",
  "data": {
    "swapId": "2b6c0b4b-9d1e-4a66-8fb0-7ff5f9f5b6c0",
    "status": "SYMBOL_LOCK_ANNOUNCED",
    "symbolLockTxHash": "11...11"
  }
}
```

---

### 3. Watch for Symbol confirmation

```bash
npm run cli -- watch --swap-id <swapId>
```

Compact watch output:

```bash
npm run cli -- watch --swap-id <swapId> --summary
```

Typical one-shot watch output:

```json
{
  "ok": true,
  "command": "watch",
  "data": {
    "swapId": "2b6c0b4b-9d1e-4a66-8fb0-7ff5f9f5b6c0",
    "status": "SYMBOL_LOCK_CONFIRMED",
    "secretHashHex": "2f287b4d3d4910f6cada9e1bd1b4648099e8c52c81aa4a6aebfa6fc86f19834e",
    "symbolNetworkType": 152,
    "symbolRecipientAddress": "TB...",
    "symbolAmountRelative": "10",
    "symbolLockTxHash": "11...11",
    "symbolLockConfirmedHeight": 12345,
    "btcAmountSats": 50000,
    "btcRefundLocktime": 20,
    "btcAlicePubKeyHex": "02...",
    "btcBobPubKeyHex": "03...",
    "createdAt": "2026-03-28T00:00:00.000Z",
    "updatedAt": "2026-03-28T00:00:05.000Z"
  }
}
```

Or check status manually:

```bash
npm run cli -- status --swap-id <swapId>
```

`status` and `watch` full output are sanitized. They do not include:
- secret preimage
- Symbol private key
- Bitcoin WIF values

Do not proceed until the lock is confirmed.

---

### 4. Build and fund BTC HTLC

```bash
npm run cli -- btc-fund --swap-id <swapId>
```

This should:
- build redeem script
- derive P2WSH address
- fund address from Bob wallet
- save funding txid

Typical output:

```json
{
  "ok": true,
  "command": "btc-fund",
  "data": {
    "swapId": "2b6c0b4b-9d1e-4a66-8fb0-7ff5f9f5b6c0",
    "status": "BTC_HTLC_FUNDED",
    "btcFundingTxId": "aa...aa",
    "btcP2wshAddress": "bcrt1..."
  }
}
```

Mine a block if needed:

```bash
./scripts/mine-blocks.sh 1
```

---

### 5. Redeem BTC as Alice

```bash
npm run cli -- btc-redeem --swap-id <swapId>
```

This should:
- spend the HTLC via secret branch
- reveal the secret on-chain
- save redeem txid

Typical output:

```json
{
  "ok": true,
  "command": "btc-redeem",
  "data": {
    "swapId": "2b6c0b4b-9d1e-4a66-8fb0-7ff5f9f5b6c0",
    "status": "BTC_REDEEM_BROADCAST",
    "btcRedeemTxId": "bb...bb"
  }
}
```

Mine a block if needed:

```bash
./scripts/mine-blocks.sh 1
```

---

### 6. Extract secret and prove on Symbol

If watcher automation is enabled:

```bash
npm run cli -- watch --swap-id <swapId> --summary
```

Otherwise:

```bash
npm run cli -- symbol-proof --swap-id <swapId>
```

This should:
- build Symbol `SecretProofTransaction`
- announce proof
- save proof tx hash

Typical output:

```json
{
  "ok": true,
  "command": "symbol-proof",
  "data": {
    "swapId": "2b6c0b4b-9d1e-4a66-8fb0-7ff5f9f5b6c0",
    "status": "SYMBOL_PROOF_ANNOUNCED",
    "symbolProofTxHash": "22...22"
  }
}
```

Then confirm it:

```bash
npm run cli -- watch --swap-id <swapId> --summary
```

---

### 7. Check final status

```bash
npm run cli -- status --swap-id <swapId>
```

Compact status:

```bash
npm run cli -- status --swap-id <swapId> --summary
```

Expected final state:

```text
COMPLETED
```

Typical summary output:

```json
{
  "ok": true,
  "command": "status",
  "data": {
    "swapId": "2b6c0b4b-9d1e-4a66-8fb0-7ff5f9f5b6c0",
    "status": "COMPLETED",
    "btcAmountSats": 50000,
    "secretHashHex": "2f287b4d3d4910f6cada9e1bd1b4648099e8c52c81aa4a6aebfa6fc86f19834e",
    "symbolLockTxHash": "11...11",
    "btcFundingTxId": "aa...aa",
    "btcRedeemTxId": "bb...bb",
    "symbolProofTxHash": "22...22",
    "updatedAt": "2026-03-28T00:00:10.000Z"
  }
}
```

Full sanitized output uses the same field set as the `watch` example above. The practical difference is the command name and the current status, for example:
- `command: "status"`
- `status: "COMPLETED"`
- completion-related fields such as `symbolProofTxHash` and `symbolProofConfirmedHeight` may be present

---

## Refund flow

If Alice does not redeem BTC before timeout:

```bash
npm run cli -- btc-refund --swap-id <swapId>
```

Expected result:
- refund transaction broadcast
- refund confirmed after mining as needed and running `watch`
- final state becomes `BTC_REFUND_CONFIRMED`

Typical output:

```json
{
  "ok": true,
  "command": "btc-refund",
  "data": {
    "swapId": "2b6c0b4b-9d1e-4a66-8fb0-7ff5f9f5b6c0",
    "status": "BTC_REFUND_BROADCAST",
    "btcRefundTxId": "cc...cc"
  }
}
```

If refund does not work after locktime, your HTLC implementation is wrong.

---

## Tests

Run unit tests:
- pure logic and fixed-vector coverage

```bash
npm test
```

Run integration tests:
- multi-module flow coverage with real store and mocked chain boundaries

```bash
npm run test:integration
```

Run real-environment E2E:
- opt-in execution against real configured infrastructure

```bash
RUN_REAL_E2E=1 npm run test:real
```

Without `RUN_REAL_E2E=1`, the test is skipped on purpose and prints the skip reason.

Requirements for `test:real`:
- reachable Symbol node with the configured account funded
- `BTC_NETWORK=regtest`
- reachable Bitcoin regtest wallet with spendable funds
- valid `.env` values for both chains
- patience, because confirmations are polled and the test can take minutes

If `RUN_REAL_E2E=1` is set but env is incomplete or malformed, the test fails fast and reports `missing:` and `invalid:` field groups.

`test:real` is intentionally regtest-only.
The runtime and CLI support Bitcoin `testnet`, but the automated E2E still mines confirmations with `generatetoaddress`, which is not valid on public testnet.

For manual Bitcoin testnet validation, prefer:

```bash
npm run cli -- check-env --for testnet-manual
```

At minimum, the following test categories must exist:

- hash256 correctness
- HTLC script correctness
- secret encoding correctness
- state machine correctness
- happy path integration
- BTC refund integration
- Symbol timeout integration

The real-environment E2E test is opt-in and skipped unless `RUN_REAL_E2E=1`.

Without fixed test vectors, you are guessing.

---

## CLI Output Format

Successful CLI commands return:

```json
{
  "ok": true,
  "command": "<command-name>",
  "data": { ... }
}
```

`status` and `watch` have 2 output modes:
- default: full sanitized swap record
- `--summary`: compact operator-facing fields

Use default mode when you need the persisted swap context. Use `--summary` when you only need the current operational state.

Full output intentionally excludes secret and private key material:
- `secretHex`
- `symbolSenderPrivateKey`
- `btcAliceWif`
- `btcBobWif`

Terminal swap records additionally scrub these fields from persisted state.

Failed CLI commands return JSON on stderr:

```json
{
  "ok": false,
  "error": true,
  "retryable": false,
  "code": "CLI_ERROR",
  "name": "Error",
  "message": "..."
}
```

`retryable: true` means the operation can be attempted again without treating the swap as terminally failed.
Persisted `error` messages are truncated to 500 characters.

---

## Implemented CLI Commands

The currently implemented commands are:

```text
create
check-env
status
symbol-lock
btc-fund
btc-redeem
symbol-proof
btc-refund
watch
```

Use them through:

```bash
npm run cli -- <command> [args]
```

Basic help is available:

```bash
npm run cli -- --help
```

---

## Actual Watch Behavior

`watch` currently handles:
- Symbol lock confirmation
- Symbol proof confirmation
- Symbol expiration
- BTC funding confirmation
- BTC redeem confirmation and secret extraction
- BTC refund confirmation

One-shot mode:
- `npm run cli -- watch --swap-id <swapId>`
- `npm run cli -- watch --swap-id <swapId> --summary`

Loop mode:
- `npm run cli -- watch --swap-id <swapId> --loop`
- `npm run cli -- watch --swap-id <swapId> --loop --summary`
- `npm run cli -- watch --swap-id <swapId> --loop --interval-ms 3000`
- `npm run cli -- watch --swap-id <swapId> --loop --interval-ms 3000 --max-iterations 20`

Loop mode exits when:
- the swap reaches a terminal state
- `--max-iterations` is reached

---

## Design notes

### Why `HASH256`?
Because both sides support it directly:

- Symbol `Op_Hash_256`
- Bitcoin `OP_HASH256`

Using anything else in the MVP only creates avoidable failure points.

### Why P2WSH?
Because it is the cleanest modern way to carry the HTLC script in regtest for this use case.

### Why file-based persistence?
Because introducing a DB at MVP stage adds complexity without solving the actual atomic swap problem.

### Why CLI first?
Because the core problem is protocol correctness, not UI.

---

## Common failure points

### Wrong secret encoding
This is the most common class of failure.
Do not confuse:
- raw bytes
- hex strings
- UTF-8 string bytes

### Wrong timeout ordering
If Bitcoin timeout is not shorter than Symbol timeout, Bob may lose the claim window.

### Weak state handling
If you allow arbitrary state transitions, recovery becomes unreliable.

### Incomplete refund logic
If refund is postponed to “later,” the implementation is not complete.

---

## Current implementation target

This repository aims only for:

- one swap at a time
- one counterpart
- fixed CLI flow
- manual or simple polling-driven operation
- testnet / regtest proof of correctness

Anything beyond that is a separate project.

---

## Next steps after MVP

Only after MVP passes end-to-end tests should you consider:

1. signer isolation
2. robust retry strategy
3. better confirmation policies
4. fee bumping
5. multi-swap support
6. REST API
7. production runbook

Do not skip directly to API or frontend.
That is how projects become technically impressive and operationally useless.

---

## Documents

- `SPEC.md`: full implementation specification
- `docs/codex-prompt.md`: Codex implementation rules
- `docs/regtest.md`: regtest-only setup details
- `docs/runbook.md`: manual execution and recovery notes
