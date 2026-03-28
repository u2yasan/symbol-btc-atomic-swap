import type { BitcoinRpcClient } from '../bitcoin/btc-rpc.js';
import { redeemHtlc } from '../bitcoin/btc-redeem.js';
import { transitionSwapRecord } from '../domain/swap.js';
import type { SwapRecord } from '../domain/types.js';
import type { Clock } from '../infra/clock.js';
import { createModuleLogger } from '../infra/logger.js';
import type { SwapStore } from '../infra/swap-store.js';
import { markSwapFailed } from './fail-swap.js';

export async function redeemBtcSwap(
  swapId: string,
  store: SwapStore,
  rpcClient: BitcoinRpcClient,
  clock: Clock,
  runtimeAliceWif?: string,
): Promise<SwapRecord> {
  let current = await store.load(swapId);
  const logger = createModuleLogger('app.redeem-btc', swapId);

  try {
    const aliceWif = runtimeAliceWif ?? current.btcAliceWif;
    const secretHex = current.secretHex;
    if (!current.btcFundingTxId || !current.btcP2wshAddress || !current.btcRedeemScriptHex || !aliceWif || !secretHex) {
      throw new Error('Swap record is missing BTC redeem prerequisites');
    }

    const txid = await redeemHtlc(rpcClient, {
      bitcoinNetwork: current.btcNetwork,
      fundingTxId: current.btcFundingTxId,
      fundingAddress: current.btcP2wshAddress,
      redeemScriptHex: current.btcRedeemScriptHex,
      aliceWif,
      alicePubKeyHex: current.btcAlicePubKeyHex,
      secretHex,
    });

    current = transitionSwapRecord(
      current,
      'BTC_REDEEM_BROADCAST',
      {
        btcRedeemTxId: txid,
        error: undefined,
      },
      clock.now().toISOString(),
    );
    await store.save(current);
    logger.info({ event: 'btc_redeem_broadcast', status: current.status, btcRedeemTxId: current.btcRedeemTxId });

    return current;
  } catch (error) {
    logger.error({ event: 'btc_redeem_failed', error: error instanceof Error ? error.message : String(error) });
    await markSwapFailed(current, error, store, clock);
    throw error;
  }
}
