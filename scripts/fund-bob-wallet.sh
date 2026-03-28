#!/usr/bin/env bash
set -euo pipefail
ADDR="${1:-}"
AMOUNT="${2:-1}"
if [ -z "$ADDR" ]; then
  echo "Usage: $0 <address> [amount_btc]"
  exit 1
fi
docker exec symbol-btc-regtest bitcoin-cli -regtest -rpcuser=bitcoin -rpcpassword=bitcoin -rpcwallet=swapbob sendtoaddress "$ADDR" "$AMOUNT"
