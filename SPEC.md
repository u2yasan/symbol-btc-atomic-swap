# SPEC.md
# Symbol SDK (TypeScript) + Bitcoin regtest/testnet
# Minimal Atomic Swap Implementation Specification

## 1. Purpose

This project implements the minimum viable proof of concept for a Symbol ↔ Bitcoin atomic swap using:

- Symbol SDK (TypeScript)
- Bitcoin Core regtest/testnet
- Symbol `SecretLockTransaction`
- Symbol `SecretProofTransaction`
- Bitcoin HTLC using `OP_HASH256` and `OP_CHECKLOCKTIMEVERIFY`

The implementation goal is not production readiness.
The goal is to verify the correctness of the atomic swap flow end to end.

---

## 2. Scope

### Included
- Symbol-side lock using `SecretLockTransaction`
- Symbol-side claim using `SecretProofTransaction`
- Bitcoin regtest/testnet HTLC funding
- Bitcoin regtest/testnet HTLC redeem
- Bitcoin regtest/testnet HTLC refund
- Secret extraction from Bitcoin redeem transaction
- CLI-driven execution
- Polling-based watchers
- File-based persistence
- Integration tests for happy path and refund path

### Excluded
- GUI / frontend
- order book
- matching engine
- REST API for multiple users
- production-grade key management
- advanced fee estimation
- mempool/ZMQ advanced monitoring
- multi-party concurrency hardening
- production security hardening

---

## 3. Core Design Rules

### 3.1 Shared hash algorithm
The shared hash algorithm MUST be `HASH256`:

- Symbol: `LockHashAlgorithm.Op_Hash_256`
- Bitcoin: `OP_HASH256`

No alternative hash algorithm is allowed in this MVP.

### 3.2 Timeout ordering
Symbol timeout MUST be longer than Bitcoin timeout.

Reason:
Alice redeems BTC first and reveals the secret.
Bob then needs enough time to observe the secret and submit Symbol `SecretProof`.

### 3.3 Chain of truth
- Symbol source of truth: confirmed transaction state from Symbol node REST
- Bitcoin source of truth: Bitcoin Core RPC results

No state transition may rely only on local assumptions.

### 3.4 Refund path is mandatory
The implementation is incomplete if it only supports the happy path.
Refund behavior is part of the core design.

### 3.5 Minimal trust
Coordinator logic may store state and drive automation, but MUST NOT custody funds.

---

## 4. Swap Flow

Assume:

- Alice provides Symbol asset
- Bob provides BTC
- Alice knows the secret initially
- Bob only knows the secret hash

### Step 1
Alice generates a 32-byte random secret.

### Step 2
Alice computes:

- `secretHash = HASH256(secret)`

### Step 3
Alice creates a Symbol `SecretLockTransaction`:

- algorithm: `Op_Hash_256`
- secret: `secretHash`
- recipient: Bob Symbol address
- mosaic: XYM for MVP
- duration: `symbolDurationBlocks`

### Step 4
Bob waits until the Symbol lock is confirmed.

### Step 5
Bob builds a Bitcoin HTLC redeem script using the same `secretHash`.

### Step 6
Bob funds the HTLC P2WSH address on Bitcoin regtest or testnet.

### Step 7
Alice waits until the BTC funding transaction is confirmed.

### Step 8
Alice redeems the BTC HTLC by providing:
- signature
- secret
- correct branch selector

This reveals the secret on-chain.

### Step 9
Bob watches the BTC redeem transaction and extracts the secret.

### Step 10
Bob submits a Symbol `SecretProofTransaction` using the revealed secret.

### Step 11
Bob receives the locked Symbol asset.

### Failure path A
If Bob never funds BTC, the Symbol lock expires naturally.

### Failure path B
If Alice never redeems BTC before refund time, Bob reclaims BTC via refund path.

### Flow diagram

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

### Persisted state machine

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

---

## 5. Roles

### Alice
- initiator of secret
- sender of Symbol asset
- redeemer of BTC HTLC

### Bob
- sender of BTC
- recipient of Symbol asset
- submitter of Symbol proof
- executor of BTC refund if needed

### Local coordinator
- stores swap state
- runs watchers
- invokes transaction builders
- never holds user funds beyond keys explicitly configured for test/dev

---

## 6. Repository Structure

```text
symbol-btc-cross-chain-swap/
├─ README.md
├─ SPEC.md
├─ package.json
├─ tsconfig.json
├─ .env.example
├─ docker-compose.yml
├─ bitcoin/
│  ├─ bitcoin.conf
│  └─ init/
│     └─ init-regtest.sh
├─ scripts/
│  ├─ dev-up.sh
│  ├─ dev-down.sh
│  ├─ fund-bob-wallet.sh
│  └─ mine-blocks.sh
├─ src/
│  ├─ index.ts
│  ├─ config/
│  │  ├─ env.ts
│  │  └─ constants.ts
│  ├─ domain/
│  │  ├─ swap.ts
│  │  ├─ types.ts
│  │  ├─ errors.ts
│  │  └─ state-machine.ts
│  ├─ infra/
│  │  ├─ logger.ts
│  │  ├─ clock.ts
│  │  └─ fs-store.ts
│  ├─ symbol/
│  │  ├─ symbol-client.ts
│  │  ├─ symbol-secret-lock.ts
│  │  ├─ symbol-secret-proof.ts
│  │  ├─ symbol-watcher.ts
│  │  └─ symbol-encoder.ts
│  ├─ bitcoin/
│  │  ├─ btc-rpc.ts
│  │  ├─ btc-htlc.ts
│  │  ├─ btc-funding.ts
│  │  ├─ btc-redeem.ts
│  │  ├─ btc-refund.ts
│  │  └─ btc-watcher.ts
│  ├─ app/
│  │  ├─ create-swap.ts
│  │  ├─ lock-symbol.ts
│  │  ├─ fund-btc.ts
│  │  ├─ redeem-btc.ts
│  │  ├─ prove-symbol.ts
│  │  ├─ refund-btc.ts
│  │  └─ run-watchers.ts
│  ├─ cli/
│  │  ├─ main.ts
│  │  └─ commands/
│  │     ├─ create.ts
│  │     ├─ symbol-lock.ts
│  │     ├─ btc-fund.ts
│  │     ├─ btc-redeem.ts
│  │     ├─ symbol-proof.ts
│  │     ├─ btc-refund.ts
│  │     ├─ watch.ts
│  │     └─ status.ts
│  └─ test/
│     ├─ fixtures/
│     │  ├─ vectors.ts
│     │  └─ sample-swap.json
│     ├─ unit/
│     │  ├─ hash256.spec.ts
│     │  ├─ htlc-script.spec.ts
│     │  ├─ secret-encoding.spec.ts
│     │  └─ state-machine.spec.ts
│     └─ integration/
│        ├─ symbol-btc-happy-path.spec.ts
│        ├─ btc-refund.spec.ts
│        └─ symbol-timeout.spec.ts
└─ docs/
   ├─ architecture.md
   ├─ runbook.md
   ├─ regtest.md
   └─ codex-prompt.md
```

---

## 7. Domain Model

### 7.1 SwapStatus

```ts
export type SwapStatus =
  | 'INIT'
  | 'SYMBOL_LOCK_BUILT'
  | 'SYMBOL_LOCK_ANNOUNCED'
  | 'SYMBOL_LOCK_CONFIRMED'
  | 'BTC_HTLC_BUILT'
  | 'BTC_HTLC_FUNDED'
  | 'BTC_HTLC_CONFIRMED'
  | 'BTC_REDEEM_BROADCAST'
  | 'BTC_REDEEM_CONFIRMED'
  | 'SYMBOL_PROOF_ANNOUNCED'
  | 'SYMBOL_PROOF_CONFIRMED'
  | 'COMPLETED'
  | 'BTC_REFUND_BROADCAST'
  | 'BTC_REFUND_CONFIRMED'
  | 'SYMBOL_EXPIRED'
  | 'FAILED';
```

### 7.2 SwapRecord

```ts
export interface SwapRecord {
  swapId: string;
  status: SwapStatus;

  // Optional because terminal records scrub the preimage.
  secretHex?: string;
  secretHashHex: string;

  symbolNodeUrl: string;
  symbolNetworkType: number;
  symbolGenerationHash: string;
  symbolEpochAdjustment: number;

  // Optional for backward compatibility. New records do not persist it.
  symbolSenderPrivateKey?: string;
  symbolRecipientAddress: string;
  symbolMosaicIdHex: string;
  symbolAmountRelative: string;
  symbolDurationBlocks: number;

  symbolLockTxHash?: string;
  symbolProofTxHash?: string;
  symbolLockConfirmedHeight?: number;
  symbolProofConfirmedHeight?: number;

  btcRpcUrl: string;
  btcNetwork: 'regtest' | 'testnet';
  btcWalletName: string;
  btcAmountSats: number;
  btcRefundLocktime: number;

  btcAlicePubKeyHex: string;
  btcBobPubKeyHex: string;
  // Optional for backward compatibility. New records do not persist them.
  btcAliceWif?: string;
  btcBobWif?: string;

  btcRedeemScriptHex?: string;
  btcP2wshAddress?: string;
  btcFundingTxId?: string;
  btcRedeemTxId?: string;
  btcRefundTxId?: string;

  createdAt: string;
  updatedAt: string;
  error?: string;
}
```

Notes:
- New records persist connection targets and public swap parameters, not signing credentials.
- Signing credentials are supplied at runtime from env or another secure injector.
- Terminal records may omit `secretHex`, `symbolSenderPrivateKey`, `btcAliceWif`, and `btcBobWif` because they are scrubbed.

---

## 8. State Machine Rules

### Allowed transitions

- `INIT` → `SYMBOL_LOCK_BUILT`
- `SYMBOL_LOCK_BUILT` → `SYMBOL_LOCK_ANNOUNCED`
- `SYMBOL_LOCK_ANNOUNCED` → `SYMBOL_LOCK_CONFIRMED`
- `SYMBOL_LOCK_CONFIRMED` → `BTC_HTLC_BUILT`
- `BTC_HTLC_BUILT` → `BTC_HTLC_FUNDED`
- `BTC_HTLC_FUNDED` → `BTC_HTLC_CONFIRMED`
- `BTC_HTLC_CONFIRMED` → `BTC_REDEEM_BROADCAST`
- `BTC_REDEEM_BROADCAST` → `BTC_REDEEM_CONFIRMED`
- `BTC_REDEEM_CONFIRMED` → `SYMBOL_PROOF_ANNOUNCED`
- `SYMBOL_PROOF_ANNOUNCED` → `SYMBOL_PROOF_CONFIRMED`
- `SYMBOL_PROOF_CONFIRMED` → `COMPLETED`
- `BTC_HTLC_CONFIRMED` → `BTC_REFUND_BROADCAST`
- `BTC_REFUND_BROADCAST` → `BTC_REFUND_CONFIRMED`
- Any non-terminal state → `FAILED`
- `SYMBOL_LOCK_CONFIRMED` → `SYMBOL_EXPIRED` if duration elapsed without completion and no later valid state exists

Retryable operational errors do not create a state transition by themselves.
Example:
- attempting BTC refund before locktime should fail explicitly
- the swap record should remain in its current valid state

No other transitions are allowed.

---

## 9. Configuration

### Environment template

The example below is the union of values used across the full manual flow.
Individual commands only require the subset documented in the CLI section.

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

### Rules
- Each command must validate its own required environment subset at process startup.
- Invalid config must fail fast.
- Secret material must never be hardcoded in source.
- Symbol addresses must use the expected 39-character base32 format.
- Symbol generation hash must be 64 hex characters.
- Bitcoin network must be either `regtest` or `testnet`.
- Bitcoin public keys must be compressed 33-byte hex.
- Bitcoin WIF values must match WIF-style Base58 format.

---

## 10. Symbol Module Specification

### 10.1 `symbol-client.ts`
Responsibilities:
- initialize Symbol SDK client primitives
- expose transaction and account helpers
- isolate SDK-specific construction details

### 10.2 `symbol-secret-lock.ts`
Responsibilities:
- build `SecretLockTransaction`
- announce transaction
- return tx hash

Inputs:
- sender private key
- recipient address
- mosaic id
- amount
- duration
- secret hash
- algorithm = `Op_Hash_256`

### 10.3 `symbol-secret-proof.ts`
Responsibilities:
- build `SecretProofTransaction`
- announce transaction
- return tx hash

Inputs:
- proof secret
- secret hash
- recipient address
- algorithm = `Op_Hash_256`

### 10.4 `symbol-watcher.ts`
Responsibilities:
- poll Symbol node
- detect confirmed `SecretLock`
- detect confirmed `SecretProof`
- detect expiration conditions

### 10.5 `symbol-encoder.ts`
Responsibilities:
- normalize hex encoding
- validate secret length
- validate secret hash length

---

## 11. Bitcoin Module Specification

### 11.1 `btc-rpc.ts`
Responsibilities:
- thin RPC wrapper
- call Bitcoin Core JSON-RPC
- never embed business logic

### 11.2 `btc-htlc.ts`
Responsibilities:
- build redeem script
- derive P2WSH address
- expose script hex and address

### 11.3 HTLC script
The minimal script MUST follow this logic:

```text
OP_IF
  OP_HASH256 <secretHash> OP_EQUALVERIFY
  <AlicePubKey> OP_CHECKSIG
OP_ELSE
  <locktime> OP_CHECKLOCKTIMEVERIFY OP_DROP
  <BobPubKey> OP_CHECKSIG
OP_ENDIF
```

Rules:
- secret branch allows Alice to spend with secret + signature
- refund branch allows Bob to reclaim after locktime
- script must be wrapped as P2WSH

### 11.4 `btc-funding.ts`
Responsibilities:
- fund HTLC address from Bob wallet
- save txid

### 11.5 `btc-redeem.ts`
Responsibilities:
- build and broadcast Alice redeem transaction
- include secret in witness/script stack
- save txid

### 11.6 `btc-refund.ts`
Responsibilities:
- build and broadcast Bob refund transaction after locktime
- save txid

### 11.7 `btc-watcher.ts`
Responsibilities:
- detect funding confirmation
- detect redeem transaction
- decode witness
- extract secret
- detect refund eligibility
- detect refund confirmation

---

## 12. Application Layer Specification

### 12.1 `create-swap.ts`
Responsibilities:
- generate random 32-byte secret
- compute `HASH256(secret)`
- create initial `SwapRecord`
- persist record

### 12.2 `lock-symbol.ts`
Responsibilities:
- build Symbol lock
- announce
- update state

### 12.3 `fund-btc.ts`
Responsibilities:
- build HTLC
- derive address
- fund address
- update state

### 12.4 `redeem-btc.ts`
Responsibilities:
- redeem funded HTLC using Alice credentials
- update state

### 12.5 `prove-symbol.ts`
Responsibilities:
- submit Symbol proof using extracted secret
- update state

### 12.6 `refund-btc.ts`
Responsibilities:
- execute refund path for Bob after locktime
- update state

### 12.7 `run-watchers.ts`
Responsibilities:
- watch Symbol and Bitcoin states
- trigger deterministic state transitions only
- never bypass validation rules

---

## 13. Persistence

### 13.1 Storage model
File-based JSON storage only.

Path pattern:

```text
data/swaps/<swapId>.json
```

### 13.2 Write rules
Writes must be atomic:
1. write temp file
2. fsync if supported
3. rename to target file

### 13.3 Read rules
- load full record
- validate shape
- reject corrupted or incomplete records

---

## 14. CLI Commands

### `create`
Creates a new swap record and secret.

### `symbol-lock`
Announces Symbol `SecretLock`.

### `btc-fund`
Builds and funds BTC HTLC.

### `btc-redeem`
Redeems BTC HTLC using Alice secret.

### `symbol-proof`
Submits Symbol `SecretProof`.

### `btc-refund`
Executes BTC refund path.

### `watch`
Runs polling watchers.

### `status`
Prints current swap record state.

### `check-env`
Validates the environment subset for a named execution target.

Supported targets:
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

### CLI output contract
- successful commands must return machine-readable JSON on stdout
- the success envelope must include:
  - `ok = true`
  - `command`
  - `data`
- failed commands must return machine-readable JSON on stderr
- the failure envelope must include:
  - `ok = false`
  - `error = true`
  - `retryable`
  - `code`
  - `name`
  - `message`
- `check-env` validation failures must use `code = INVALID_ENV`
- `check-env` validation failures must group field issues into:
  - `missing: ...`
  - `invalid: ...`
- `status` and `watch` must support:
  - full sanitized output
  - compact `--summary` output
- full CLI output must never expose:
  - secret preimage
  - private keys
  - WIF values
- terminal persisted swap records must scrub:
  - secret preimage
  - private keys
  - WIF values

---

## 15. Error Handling Rules

- Exceptions must not be swallowed.
- Every failure must update the swap record with:
  - `status = FAILED` where appropriate
  - `error` string
  - `updatedAt`
- Persisted `error` strings must be bounded in size.
- Oversized error messages must be truncated before persistence.
- Retryable operational errors must be distinguishable from terminal failures.
- Retryable errors must not force the swap record into `FAILED`.
- Recoverable errors may be retried, but retries must be explicit and logged.
- Parsing failures for secret extraction are fatal.
- Terminal states should minimize retained secret material in persisted records.

---

## 16. Logging Rules

- All logs must be structured JSON.
- Logs must include:
  - timestamp
  - level
  - module
  - swapId when available
  - event name
- Secrets must never be logged in plain text.
- Secret hash may be logged.
- Private keys and WIF must never be logged.

---

## 17. Known Weaknesses And Required Follow-up

Current MVP weaknesses:
- real-chain verification is still incomplete
- chain reorg handling is weak
- fee bumping and stuck transaction recovery are weak
- polling watchers are not resilient to long coordinator downtime
- signer handling is developer-grade, not production-grade

Current mitigations already present in this repository:
- explicit state machine with bounded transitions
- retryable vs terminal failure separation
- mandatory refund path
- terminal record scrubbing for secret material
- fixed-format validation for persisted and env inputs
- command-scoped env validation before execution

Required follow-up work before stronger cross-chain swap claims:
1. run the manual Bitcoin testnet path end to end and record observed failure modes
2. repeat real Symbol + Bitcoin regtest E2E until the flow is operationally stable
3. define stronger confirmation policies for reorg-sensitive transitions
4. implement fee bumping and stuck transaction recovery
5. isolate signing credentials from the coordinator process
6. define restart and recovery behavior for watcher downtime gaps

---

## 18. Testing

### 18.1 Unit tests
Required:
- `hash256.spec.ts`
- `htlc-script.spec.ts`
- `secret-encoding.spec.ts`
- `state-machine.spec.ts`

### 18.2 Integration tests
Required:
- `symbol-btc-happy-path.spec.ts`
- `btc-refund.spec.ts`
- `symbol-timeout.spec.ts`

### 18.3 Test vector requirement
A fixed vector must exist with:
- secret
- secretHash
- HTLC redeem script hex
- P2WSH address expectation if deterministic
- Symbol input normalization expectations

This is mandatory. Without fixed vectors, implementation drift is likely.

---

## 19. Acceptance Criteria

The MVP is accepted only if all of the following are true:

### Happy path
- create swap record
- announce and confirm Symbol `SecretLock`
- build and fund BTC HTLC
- confirm BTC funding
- redeem BTC with secret
- extract secret from Bitcoin transaction
- submit and confirm Symbol `SecretProof`
- final state is `COMPLETED`

### Refund path
- fund BTC HTLC
- do not redeem BTC
- wait until locktime
- refund BTC successfully
- final state is `BTC_REFUND_CONFIRMED`

### Expiration path
- announce Symbol lock
- do not fund BTC
- Symbol lock expires
- final state is `SYMBOL_EXPIRED` or equivalent observed expiration state

---

## 19. Non-Goals

This project does not attempt to solve:
- production liquidity
- fair market pricing
- routing across counterparties
- decentralized discovery
- production wallet isolation
- anti-front-running guarantees beyond the base HTLC model
- chain reorg hardening beyond basic confirmation assumptions

---

## 20. Implementation Priority

### P0
1. fixed vector
2. hash256 utility
3. Symbol secret lock
4. Bitcoin HTLC script
5. Bitcoin funding
6. Bitcoin redeem
7. secret extraction
8. Symbol proof

### P1
9. file store
10. state machine
11. watchers
12. refund path

### P2
13. CLI refinement
14. logging polish
15. integration test automation
16. docs

This order is mandatory.
Do not start with UI, API, or optimization.
