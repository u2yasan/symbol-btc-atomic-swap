import test from 'node:test';
import assert from 'node:assert/strict';

import { createSwap } from '../../app/create-swap.js';
import { fundBtcSwap } from '../../app/fund-btc.js';
import { lockSymbolSwap } from '../../app/lock-symbol.js';
import { proveSymbolSwap } from '../../app/prove-symbol.js';
import { redeemBtcSwap } from '../../app/redeem-btc.js';
import { runWatchers } from '../../app/run-watchers.js';
import {
  createTempStore,
  createTestEnv,
  FakeBitcoinRpcClient,
  FakeSymbolWatcherClient,
  FixedClock,
} from './helpers.js';

test('happy path reaches COMPLETED', async () => {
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
    assert.ok(created.secretHex);
    btcClient.secretHex = created.secretHex;

    const locked = await lockSymbolSwap(
      created.swapId,
      store,
      clock,
      async () => {
        symbolClient.lockTxHash = '11'.repeat(32);
        return { payload: 'AA', hash: symbolClient.lockTxHash };
      },
      env.ALICE_SYMBOL_PRIVATE_KEY,
    );
    assert.equal(locked.status, 'SYMBOL_LOCK_ANNOUNCED');

    symbolClient.lockConfirmed = true;
    const lockConfirmed = await runWatchers(
      { swapId: created.swapId, btcMinConfirmations: 1, symbolMinConfirmations: 1 },
      store,
      btcClient,
      symbolClient,
      clock,
    );
    assert.equal(lockConfirmed.status, 'SYMBOL_LOCK_CONFIRMED');

    const funded = await fundBtcSwap(created.swapId, store, btcClient, clock);
    assert.equal(funded.status, 'BTC_HTLC_FUNDED');
    btcClient.fundingScriptHex = funded.btcRedeemScriptHex!;

    btcClient.fundingConfirmed = true;
    const btcConfirmed = await runWatchers(
      { swapId: created.swapId, btcMinConfirmations: 1, symbolMinConfirmations: 1 },
      store,
      btcClient,
      symbolClient,
      clock,
    );
    assert.equal(btcConfirmed.status, 'BTC_HTLC_CONFIRMED');

    const redeemed = await redeemBtcSwap(created.swapId, store, btcClient, clock, env.BTC_ALICE_WIF);
    assert.equal(redeemed.status, 'BTC_REDEEM_BROADCAST');

    btcClient.redeemConfirmed = true;
    const redeemConfirmed = await runWatchers(
      { swapId: created.swapId, btcMinConfirmations: 1, symbolMinConfirmations: 1 },
      store,
      btcClient,
      symbolClient,
      clock,
    );
    assert.equal(redeemConfirmed.status, 'BTC_REDEEM_CONFIRMED');

    const proofAnnounced = await proveSymbolSwap(
      created.swapId,
      store,
      clock,
      async () => {
        symbolClient.proofTxHash = '22'.repeat(32);
        return { payload: 'BB', hash: symbolClient.proofTxHash };
      },
      env.ALICE_SYMBOL_PRIVATE_KEY,
    );
    assert.equal(proofAnnounced.status, 'SYMBOL_PROOF_ANNOUNCED');

    symbolClient.proofConfirmed = true;
    const completed = await runWatchers(
      { swapId: created.swapId, btcMinConfirmations: 1, symbolMinConfirmations: 1 },
      store,
      btcClient,
      symbolClient,
      clock,
    );
    assert.equal(completed.status, 'COMPLETED');
    assert.equal(completed.secretHex, undefined);
  } finally {
    await cleanup();
  }
});
