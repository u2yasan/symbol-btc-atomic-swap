#!/usr/bin/env bash
set -euo pipefail

echo "Regtest init scripts are environment-specific."
echo "Recommended manual bootstrap after container start:"
echo "  bitcoin-cli -regtest -rpcuser=bitcoin -rpcpassword=bitcoin createwallet swapbob"
echo "  ADDR=$(bitcoin-cli -regtest -rpcuser=bitcoin -rpcpassword=bitcoin -rpcwallet=swapbob getnewaddress)"
echo "  bitcoin-cli -regtest -rpcuser=bitcoin -rpcpassword=bitcoin generatetoaddress 101 \"$ADDR\""
