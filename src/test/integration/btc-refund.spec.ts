import test from 'node:test';
import assert from 'node:assert/strict';

import { createSwap } from '../../app/create-swap.js';
import { fundBtcSwap } from '../../app/fund-btc.js';
import { lockSymbolSwap } from '../../app/lock-symbol.js';
import { refundBtcSwap } from '../../app/refund-btc.js';
import { runWatchers } from '../../app/run-watchers.js';
import {
  createTempStore,
  createTestEnv,
  FakeBitcoinRpcClient,
  FakeSymbolWatcherClient,
  FixedClock,
} from './helpers.js';

test('refund path reaches BTC_REFUND_CONFIRMED', async () => {
  const { dir, store, cleanup } = await createTempStore();

  try {
    const env = createTestEnv(dir);
    const clock = new FixedClock();
    const btcClient = new FakeBitcoinRpcClient();
    const symbolClient = new FakeSymbolWatcherClient();

    const created = await createSwap(
      {
        symbolAmountRelative: '10',
        btcAmountSats: 50_000,
      },
      env,
      store,
      clock,
    );

    await lockSymbolSwap(
      created.swapId,
      store,
      clock,
      async () => {
        symbolClient.lockTxHash = '11'.repeat(32);
        return { payload: 'AA', hash: symbolClient.lockTxHash };
      },
      env.ALICE_SYMBOL_PRIVATE_KEY,
    );
    symbolClient.lockConfirmed = true;
    await runWatchers(
      { swapId: created.swapId, btcMinConfirmations: 1, symbolMinConfirmations: 1 },
      store,
      btcClient,
      symbolClient,
      clock,
    );

    const funded = await fundBtcSwap(created.swapId, store, btcClient, clock);
    btcClient.fundingScriptHex = funded.btcRedeemScriptHex!;
    btcClient.fundingConfirmed = true;
    await runWatchers(
      { swapId: created.swapId, btcMinConfirmations: 1, symbolMinConfirmations: 1 },
      store,
      btcClient,
      symbolClient,
      clock,
    );

    btcClient.sendRawTransaction = async (hex: string) => {
      btcClient.lastSentRawTransaction = hex;
      return btcClient.refundTxId;
    };
    const refunded = await refundBtcSwap(created.swapId, store, btcClient, clock, env.BTC_BOB_WIF);
    assert.equal(refunded.status, 'BTC_REFUND_BROADCAST');

    btcClient.refundConfirmed = true;

    const refundConfirmed = await runWatchers(
      { swapId: created.swapId, btcMinConfirmations: 1, symbolMinConfirmations: 1 },
      store,
      btcClient,
      symbolClient,
      clock,
    );
    assert.equal(refundConfirmed.status, 'BTC_REFUND_CONFIRMED');
    assert.equal(refundConfirmed.secretHex, undefined);
  } finally {
    await cleanup();
  }
});
