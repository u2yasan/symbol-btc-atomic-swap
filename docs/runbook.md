# Runbook

## Manual bootstrap: regtest
1. Start Docker: `docker compose up -d`
2. Create wallet if needed:
   `bitcoin-cli -regtest -rpcuser=bitcoin -rpcpassword=bitcoin createwallet swapbob`
3. Get address:
   `bitcoin-cli -regtest -rpcuser=bitcoin -rpcpassword=bitcoin -rpcwallet=swapbob getnewaddress`
4. Mine 101 blocks to that address.

## Manual bootstrap: testnet
1. Set `BTC_NETWORK=testnet`.
   Validate first: `npm run cli -- check-env --for testnet-manual`
2. Point `BTC_RPC_URL` at your Bitcoin Core testnet RPC endpoint.
3. Ensure the configured wallet already exists and has spendable testnet coins.
4. Do not use `scripts/mine-blocks.sh` or regtest Docker helpers. They are regtest-only.
5. Drive the flow manually:
   `create -> symbol-lock -> watch -> btc-fund -> watch -> btc-redeem -> watch -> symbol-proof -> watch`
6. Wait for real confirmations. You do not control block production on testnet.

Minimal testnet `.env` example:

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
```

## Notes
- Verify Symbol node connectivity before starting.
- Do not proceed to BTC funding until Symbol lock is confirmed.
- `create` only needs persisted swap configuration inputs. It does not need RPC auth or signing keys.
- `status` only needs `SWAP_DATA_DIR`; signing credentials are not required for read-only inspection.
- `watch` only needs `BTC_RPC_USER`, `BTC_RPC_PASSWORD`, confirmation settings, and `SWAP_DATA_DIR`.
- `btc-fund` only needs Bitcoin RPC auth and `SWAP_DATA_DIR`.
- `btc-redeem` needs Bitcoin RPC auth, `BTC_ALICE_WIF`, and `SWAP_DATA_DIR`.
- `btc-refund` needs Bitcoin RPC auth, `BTC_BOB_WIF`, and `SWAP_DATA_DIR`.
- `symbol-lock` and `symbol-proof` only need `ALICE_SYMBOL_PRIVATE_KEY` and `SWAP_DATA_DIR`.
- `BTC_NETWORK` must match the wallet and address family you actually use.
- The automated `test:real` path is regtest-only even though the runtime supports testnet.
- Terminal swap records are expected to have secret material scrubbed.
- Persisted `error` is intentionally bounded and may be truncated.
- Do not attempt production use with this repository as-is.
