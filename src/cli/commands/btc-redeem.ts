import { redeemBtcSwap } from '../../app/redeem-btc.js';
import { loadBitcoinRedeemEnv } from '../../config/env.js';
import { parseFlagArgs, requireStringArg } from '../args.js';
import { createCliBitcoinRpcClient } from '../bitcoin-rpc.js';
import { createCliClock } from '../clock.js';
import { writeCommandResult } from '../output.js';
import { presentBtcRedeemResult } from '../presenters.js';
import { createCliStore } from '../store.js';

export async function runBtcRedeemCommand(args: string[]): Promise<void> {
  const swapId = requireStringArg(parseFlagArgs(args), 'swap-id');
  const env = loadBitcoinRedeemEnv();
  const store = createCliStore(env.SWAP_DATA_DIR);
  const existing = await store.load(swapId);
  const rpcClient = createCliBitcoinRpcClient(env, existing.btcRpcUrl, existing.btcWalletName);

  const record = await redeemBtcSwap(swapId, store, rpcClient, createCliClock(), env.BTC_ALICE_WIF);

  writeCommandResult('btc-redeem', presentBtcRedeemResult(record));
}
