import { buildHtlc } from '../bitcoin/btc-htlc.js';
import { fundHtlcAddress } from '../bitcoin/btc-funding.js';
import type { BitcoinRpcClient } from '../bitcoin/btc-rpc.js';
import { transitionSwapRecord } from '../domain/swap.js';
import type { SwapRecord } from '../domain/types.js';
import type { Clock } from '../infra/clock.js';
import { createModuleLogger } from '../infra/logger.js';
import type { SwapStore } from '../infra/swap-store.js';
import { markSwapFailed } from './fail-swap.js';

export async function fundBtcSwap(
  swapId: string,
  store: SwapStore,
  rpcClient: BitcoinRpcClient,
  clock: Clock,
): Promise<SwapRecord> {
  let current = await store.load(swapId);
  const logger = createModuleLogger('app.fund-btc', swapId);

  try {
    logger.info({ event: 'btc_htlc_build_started' });
    const built = buildHtlc({
      bitcoinNetwork: current.btcNetwork,
      secretHashHex: current.secretHashHex,
      alicePubKeyHex: current.btcAlicePubKeyHex,
      bobPubKeyHex: current.btcBobPubKeyHex,
      refundLocktime: current.btcRefundLocktime,
    });

    current = transitionSwapRecord(
      current,
      'BTC_HTLC_BUILT',
      {
        btcRedeemScriptHex: built.redeemScriptHex,
        btcP2wshAddress: built.p2wshAddress,
      },
      clock.now().toISOString(),
    );
    await store.save(current);
    logger.info({ event: 'btc_htlc_built', status: current.status, btcP2wshAddress: current.btcP2wshAddress });

    const fundingTxId = await fundHtlcAddress(rpcClient, built.p2wshAddress, current.btcAmountSats);
    current = transitionSwapRecord(
      current,
      'BTC_HTLC_FUNDED',
      {
        btcFundingTxId: fundingTxId,
        error: undefined,
      },
      clock.now().toISOString(),
    );
    await store.save(current);
    logger.info({ event: 'btc_htlc_funded', status: current.status, btcFundingTxId: current.btcFundingTxId });

    return current;
  } catch (error) {
    logger.error({ event: 'btc_funding_failed', error: error instanceof Error ? error.message : String(error) });
    await markSwapFailed(current, error, store, clock);
    throw error;
  }
}
