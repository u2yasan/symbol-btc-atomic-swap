import assert from 'node:assert/strict';
import test from 'node:test';

import { markSwapFailed } from '../../app/fail-swap.js';
import { RetryableSwapError } from '../../domain/errors.js';
import type { SwapRecord } from '../../domain/types.js';
import type { Clock } from '../../infra/clock.js';
import type { SwapStore } from '../../infra/swap-store.js';

class FixedClock implements Clock {
  public now(): Date {
    return new Date('2026-03-28T01:00:00.000Z');
  }
}

test('markSwapFailed ignores retryable swap errors', async () => {
  let saved = false;
  const record: SwapRecord = {
    swapId: 'swap-1',
    status: 'BTC_HTLC_CONFIRMED',
    secretHex: 'aa'.repeat(32),
    secretHashHex: 'bb'.repeat(32),
    symbolNodeUrl: 'http://localhost:3000',
    symbolNetworkType: 152,
    symbolGenerationHash: 'cc'.repeat(32),
    symbolEpochAdjustment: 1615853185,
    symbolSenderPrivateKey: '11'.repeat(32),
    symbolRecipientAddress: 'TCWYXKVYBMO4NBCUF3AXKJMXCGVSYQOS7ZG2TLI',
    symbolMosaicIdHex: '72c0212e67a08bce',
    symbolAmountRelative: '10',
    symbolDurationBlocks: 100,
    btcRpcUrl: 'http://127.0.0.1:18443',
    btcNetwork: 'regtest',
    btcWalletName: 'swapbob',
    btcAmountSats: 50000,
    btcRefundLocktime: 20,
    btcAlicePubKeyHex: '02'.padEnd(66, '1'),
    btcBobPubKeyHex: '03'.padEnd(66, '2'),
    createdAt: '2026-03-28T00:00:00.000Z',
    updatedAt: '2026-03-28T00:30:00.000Z',
  };

  const store: SwapStore = {
    async save() {
      saved = true;
    },
    async load() {
      throw new Error('not used');
    },
  };

  const result = await markSwapFailed(
    record,
    new RetryableSwapError('BTC_REFUND_NOT_YET_ELIGIBLE', 'wait more blocks'),
    store,
    new FixedClock(),
  );

  assert.equal(result, record);
  assert.equal(saved, false);
});
