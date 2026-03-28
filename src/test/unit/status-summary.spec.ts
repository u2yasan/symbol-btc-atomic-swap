import assert from 'node:assert/strict';
import test from 'node:test';

import { summarizeSwapRecord } from '../../cli/summary.js';
import type { SwapRecord } from '../../domain/types.js';

test('summarizeSwapRecord returns stable operator-facing fields', () => {
  const record: SwapRecord = {
    swapId: 'swap-1',
    status: 'BTC_REDEEM_CONFIRMED',
    createdAt: '2026-03-28T00:00:00.000Z',
    updatedAt: '2026-03-28T01:00:00.000Z',
    symbolAmountRelative: '123456',
    btcAmountSats: 50000,
    secretHex: 'aa'.repeat(32),
    secretHashHex: 'bb'.repeat(32),
    symbolNodeUrl: 'http://localhost:3000',
    symbolNetworkType: 152,
    symbolGenerationHash: 'cc'.repeat(32),
    symbolEpochAdjustment: 1615853185,
    symbolRecipientAddress: 'TCWYXKVYBMO4NBCUF3AXKJMXCGVSYQOS7ZG2TLI',
    symbolSenderPrivateKey: '11'.repeat(32),
    symbolMosaicIdHex: '72c0212e67a08bce',
    symbolLockTxHash: '11'.repeat(32),
    symbolProofTxHash: '22'.repeat(32),
    btcRpcUrl: 'http://127.0.0.1:18443',
    btcNetwork: 'regtest',
    btcWalletName: 'swapbob',
    btcAlicePubKeyHex: '02'.padEnd(66, '1'),
    btcBobPubKeyHex: '03'.padEnd(66, '2'),
    btcP2wshAddress: 'bcrt1qtestaddress',
    btcFundingTxId: '33'.repeat(32),
    btcRedeemTxId: '44'.repeat(32),
    btcRefundTxId: '55'.repeat(32),
    error: 'failed once',
    symbolDurationBlocks: 100,
    btcRefundLocktime: 500,
  };

  assert.deepEqual(summarizeSwapRecord(record), {
    swapId: 'swap-1',
    status: 'BTC_REDEEM_CONFIRMED',
    symbolAmountRelative: '123456',
    btcAmountSats: 50000,
    secretHashHex: 'bb'.repeat(32),
    symbolLockTxHash: '11'.repeat(32),
    btcP2wshAddress: 'bcrt1qtestaddress',
    btcFundingTxId: '33'.repeat(32),
    btcRedeemTxId: '44'.repeat(32),
    btcRefundTxId: '55'.repeat(32),
    symbolProofTxHash: '22'.repeat(32),
    updatedAt: '2026-03-28T01:00:00.000Z',
    error: 'failed once',
  });
});
