# Bitcoin regtest notes

This document is regtest-specific.
For Bitcoin testnet operation, use [docs/runbook.md](/Users/utsu/local-repository/symbol-btc-cross-chain-swap/docs/runbook.md).

For regtest, this project assumes a local Bitcoin Core node exposed at:
- RPC: `127.0.0.1:18443`

Recommended bootstrap:
1. `createwallet swapbob`
2. `getnewaddress`
3. `generatetoaddress 101 <address>`

The repository does not guarantee automatic wallet bootstrap because container images differ.
The automated real E2E flow depends on this regtest capability. It does not run the same way on public testnet.
