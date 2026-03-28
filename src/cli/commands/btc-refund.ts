import { refundBtcSwap } from '../../app/refund-btc.js';
import { loadBitcoinRefundEnv } from '../../config/env.js';
import { parseFlagArgs, requireStringArg } from '../args.js';
import { createCliBitcoinRpcClient } from '../bitcoin-rpc.js';
import { createCliClock } from '../clock.js';
import { writeCommandResult } from '../output.js';
import { presentBtcRefundResult } from '../presenters.js';
import { createCliStore } from '../store.js';

export async function runBtcRefundCommand(args: string[]): Promise<void> {
  const swapId = requireStringArg(parseFlagArgs(args), 'swap-id');
  const env = loadBitcoinRefundEnv();
  const store = createCliStore(env.SWAP_DATA_DIR);
  const existing = await store.load(swapId);
  const rpcClient = createCliBitcoinRpcClient(env, existing.btcRpcUrl, existing.btcWalletName);

  const record = await refundBtcSwap(swapId, store, rpcClient, createCliClock(), env.BTC_BOB_WIF);
  writeCommandResult('btc-refund', presentBtcRefundResult(record));
}
