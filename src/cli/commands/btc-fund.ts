import { fundBtcSwap } from '../../app/fund-btc.js';
import { loadBitcoinRpcEnv } from '../../config/env.js';
import { parseFlagArgs, requireStringArg } from '../args.js';
import { createCliBitcoinRpcClient } from '../bitcoin-rpc.js';
import { createCliClock } from '../clock.js';
import { writeCommandResult } from '../output.js';
import { presentBtcFundResult } from '../presenters.js';
import { createCliStore } from '../store.js';

export async function runBtcFundCommand(args: string[]): Promise<void> {
  const swapId = requireStringArg(parseFlagArgs(args), 'swap-id');
  const env = loadBitcoinRpcEnv();
  const store = createCliStore(env.SWAP_DATA_DIR);
  const existing = await store.load(swapId);
  const rpcClient = createCliBitcoinRpcClient(env, existing.btcRpcUrl, existing.btcWalletName);

  const record = await fundBtcSwap(swapId, store, rpcClient, createCliClock());

  writeCommandResult('btc-fund', presentBtcFundResult(record));
}
