#!/usr/bin/env bash
set -euo pipefail
COUNT="${1:-1}"
ADDR=$(docker exec symbol-btc-regtest bitcoin-cli -regtest -rpcuser=bitcoin -rpcpassword=bitcoin -rpcwallet=swapbob getnewaddress)
docker exec symbol-btc-regtest bitcoin-cli -regtest -rpcuser=bitcoin -rpcpassword=bitcoin generatetoaddress "$COUNT" "$ADDR"
