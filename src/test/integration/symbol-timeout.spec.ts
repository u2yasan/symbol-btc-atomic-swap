import test from 'node:test';
import assert from 'node:assert/strict';

import { createSwap } from '../../app/create-swap.js';
import { lockSymbolSwap } from '../../app/lock-symbol.js';
import { runWatchers } from '../../app/run-watchers.js';
import {
  createTempStore,
  createTestEnv,
  FakeBitcoinRpcClient,
  FakeSymbolWatcherClient,
  FixedClock,
} from './helpers.js';

test('timeout path reaches SYMBOL_EXPIRED', async () => {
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
        symbolDurationBlocks: 5,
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

    symbolClient.chainHeight = symbolClient.lockHeight + 5;
    const expired = await runWatchers(
      { swapId: created.swapId, btcMinConfirmations: 1, symbolMinConfirmations: 1 },
      store,
      btcClient,
      symbolClient,
      clock,
    );
    assert.equal(expired.status, 'SYMBOL_EXPIRED');
    assert.equal(expired.secretHex, undefined);
  } finally {
    await cleanup();
  }
});
