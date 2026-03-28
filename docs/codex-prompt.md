# Codex Implementation Prompt
# Symbol BTC Atomic Swap MVP

You are implementing a minimal Symbol ↔ Bitcoin atomic swap MVP in TypeScript.

Read `SPEC.md` first.
Do not improvise architecture that contradicts `SPEC.md`.

---

## Objective

Implement the minimum viable end-to-end atomic swap flow using:

- Symbol SDK (TypeScript)
- Bitcoin Core regtest RPC
- Symbol `SecretLockTransaction`
- Symbol `SecretProofTransaction`
- Bitcoin P2WSH HTLC using `OP_HASH256`

The implementation target is correctness, not production hardening.

---

## Mandatory rules

### 1. Follow the spec
`SPEC.md` is the source of truth for architecture, flow, and file structure.
Do not invent alternate abstractions unless clearly necessary.

### 2. Use strict TypeScript
- enable `strict`
- no `any`
- no silent type coercion
- prefer explicit types and narrow validation

### 3. Keep domain pure
Do not place Symbol SDK or Bitcoin RPC details in the domain layer.

Allowed:
- `src/domain/*` contains pure logic, types, state machine
- `src/symbol/*` contains Symbol-specific implementation
- `src/bitcoin/*` contains Bitcoin-specific implementation

### 4. Hash algorithm is fixed
The shared hash algorithm MUST be `HASH256`.

- Symbol: `LockHashAlgorithm.Op_Hash_256`
- Bitcoin: `OP_HASH256`

Do not add support for SHA256-only, HASH160, or SHA3 variants in MVP.

### 5. Use P2WSH for Bitcoin HTLC
The Bitcoin HTLC must be implemented as P2WSH.

### 6. Refund path is not optional
Do not stop after happy path.
Refund path must exist and be testable.

### 7. Use file-based persistence
Use JSON files under `data/swaps/`.
Do not add a database in MVP.

### 8. CLI first
The entrypoint is CLI commands.
Do not start with web server, GraphQL, REST API, or UI.

### 9. Structured logging
Use structured JSON logs.
Never log:
- raw secret
- private keys
- WIFs

### 10. Fail fast on config
Environment validation must happen at startup.
Invalid config must abort immediately.

---

## Implementation order

Implement in this exact order.

### Phase P0
1. `src/config/env.ts`
2. `src/domain/types.ts`
3. `src/domain/state-machine.ts`
4. fixed test vectors in `src/test/fixtures/vectors.ts`
5. hash256 utility
6. Symbol client bootstrap
7. Symbol secret lock builder/announcer
8. Bitcoin HTLC redeem script builder
9. Bitcoin P2WSH derivation
10. Bitcoin funding
11. Bitcoin redeem
12. secret extraction from redeem tx
13. Symbol secret proof builder/announcer

### Phase P1
14. file store
15. application layer use cases
16. polling watchers
17. BTC refund flow

### Phase P2
18. CLI polish
19. integration tests
20. docs alignment

Do not begin with optimization.

---

## File responsibilities

### `src/config/env.ts`
- parse env
- validate required fields
- export typed config object

### `src/domain/types.ts`
- swap status
- swap record
- shared types only

### `src/domain/state-machine.ts`
- allowed transitions only
- pure functions
- no I/O

### `src/infra/fs-store.ts`
- atomic JSON write
- typed read
- update helpers

### `src/symbol/symbol-client.ts`
- isolate Symbol SDK initialization

### `src/symbol/symbol-secret-lock.ts`
- build and announce `SecretLockTransaction`

### `src/symbol/symbol-secret-proof.ts`
- build and announce `SecretProofTransaction`

### `src/symbol/symbol-watcher.ts`
- poll Symbol node
- detect confirmations and expiration

### `src/bitcoin/btc-rpc.ts`
- JSON-RPC transport only

### `src/bitcoin/btc-htlc.ts`
- build redeem script
- derive P2WSH address

### `src/bitcoin/btc-funding.ts`
- fund HTLC address

### `src/bitcoin/btc-redeem.ts`
- spend via secret branch

### `src/bitcoin/btc-refund.ts`
- spend via refund branch after locktime

### `src/bitcoin/btc-watcher.ts`
- observe funding
- observe redeem
- decode transaction
- extract secret
- observe refund

### `src/app/*`
- orchestrate use cases
- update persistence via store
- enforce state transitions

### `src/cli/*`
- argument parsing
- call app use cases
- display compact output

---

## Bitcoin HTLC contract rules

Implement the HTLC logic as:

```text
OP_IF
  OP_HASH256 <secretHash> OP_EQUALVERIFY
  <AlicePubKey> OP_CHECKSIG
OP_ELSE
  <locktime> OP_CHECKLOCKTIMEVERIFY OP_DROP
  <BobPubKey> OP_CHECKSIG
OP_ENDIF
```

Requirements:
- P2WSH wrapper
- redeem path uses secret + Alice signature
- refund path uses locktime + Bob signature
- code must be deterministic
- test vector must verify script correctness

Do not add unnecessary complexity such as multisig branches in MVP.

---

## Symbol contract rules

Use:
- `SecretLockTransaction`
- `SecretProofTransaction`
- algorithm fixed to `Op_Hash_256`

Symbol lock recipient must be Bob’s Symbol address.

Do not introduce aggregate transactions in MVP unless absolutely required.
Keep it minimal.

---

## Testing rules

### Unit tests are mandatory before integration tests
At minimum create:

- `hash256.spec.ts`
- `htlc-script.spec.ts`
- `secret-encoding.spec.ts`
- `state-machine.spec.ts`

### Integration tests
At minimum create:

- `symbol-btc-happy-path.spec.ts`
- `btc-refund.spec.ts`
- `symbol-timeout.spec.ts`

### Fixed vectors
Create explicit vectors for:
- 32-byte secret
- expected HASH256
- expected redeem script hex structure
- secret encoding normalization

If vectors fail, stop and fix that first.

---

## Coding style

- prefer small modules
- prefer explicit names
- avoid over-abstraction
- avoid generic repository/service factories
- avoid speculative interfaces
- no dead code for future features
- no placeholder methods without implementation unless marked clearly and isolated

Bad:
- giant service class mixing Symbol, Bitcoin, and persistence
- flexible plugin system for one MVP flow
- unused abstractions

Good:
- narrowly-scoped modules with clear inputs/outputs

---

## Error handling

- throw explicit errors with context
- never swallow RPC failures
- never ignore malformed tx decode results
- persist failure state where appropriate
- include `swapId` in error context whenever possible

---

## Security hygiene for MVP

Even though this is test/regtest-only, keep these rules:

- never log secrets or private keys
- never hardcode real credentials
- validate hex lengths
- validate secret size is exactly 32 bytes
- validate locktime type before building refund path

---

## Output expectations

Produce code that is:

- executable
- testable
- narrow in scope
- consistent with `SPEC.md`

Do not pad the repository with aspirational files that contain no working logic.

If forced to choose, prefer:
1. correctness
2. explicitness
3. testability
4. minimalism

Reject the temptation to build infrastructure that the MVP does not need.
