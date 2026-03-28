import assert from 'node:assert/strict';
import test from 'node:test';

import {
  presentBtcFundResult,
  presentBtcRedeemResult,
  presentBtcRefundResult,
  presentCreateResult,
  presentSwapRecord,
  presentSymbolLockResult,
  presentSymbolProofResult,
} from '../../cli/presenters.js';
import type { SwapRecord } from '../../domain/types.js';

function createRecord(status: SwapRecord['status']): SwapRecord {
  return {
    swapId: 'swap-1',
    status,
    secretHex: 'aa'.repeat(32),
    secretHashHex: 'bb'.repeat(32),
    symbolNodeUrl: 'http://localhost:3000',
    symbolNetworkType: 152,
    symbolGenerationHash: 'cc'.repeat(32),
    symbolEpochAdjustment: 1615853185,
    symbolSenderPrivateKey: '11'.repeat(32),
    symbolRecipientAddress: 'TCWYXKVYBMO4NBCUF3AXKJMXCGVSYQOS7ZG2TLI',
    symbolMosaicIdHex: '72c0212e67a08bce',
    symbolAmountRelative: '123456',
    symbolDurationBlocks: 100,
    symbolLockTxHash: '11'.repeat(32),
    symbolProofTxHash: '22'.repeat(32),
    btcRpcUrl: 'http://127.0.0.1:18443',
    btcNetwork: 'regtest',
    btcWalletName: 'swapbob',
    btcAmountSats: 50000,
    btcRefundLocktime: 500,
    btcAlicePubKeyHex: '02'.padEnd(66, '1'),
    btcBobPubKeyHex: '03'.padEnd(66, '2'),
    btcAliceWif: 'alice-wif',
    btcBobWif: 'bob-wif',
    btcP2wshAddress: 'bcrt1qtestaddress',
    btcFundingTxId: '33'.repeat(32),
    btcRedeemTxId: '44'.repeat(32),
    btcRefundTxId: '55'.repeat(32),
    createdAt: '2026-03-28T00:00:00.000Z',
    updatedAt: '2026-03-28T01:00:00.000Z',
  };
}

test('presentCreateResult returns the stable create payload', () => {
  const result = presentCreateResult(createRecord('INIT'), '/tmp/swap-1.json');

  assert.deepEqual(result, {
    swapId: 'swap-1',
    status: 'INIT',
    secretHashHex: 'bb'.repeat(32),
    path: '/tmp/swap-1.json',
  });
});

test('presentSwapRecord excludes secret and private key material', () => {
  const result = presentSwapRecord(createRecord('BTC_HTLC_CONFIRMED'));

  assert.equal(result.secretHex, undefined);
  assert.equal(result.symbolSenderPrivateKey, undefined);
  assert.equal(result.btcAliceWif, undefined);
  assert.equal(result.btcBobWif, undefined);
  assert.equal(result.secretHashHex, 'bb'.repeat(32));
  assert.equal(result.btcFundingTxId, '33'.repeat(32));
});

test('action presenters return the expected tx-oriented payloads', () => {
  assert.deepEqual(presentSymbolLockResult(createRecord('SYMBOL_LOCK_ANNOUNCED')), {
    swapId: 'swap-1',
    status: 'SYMBOL_LOCK_ANNOUNCED',
    symbolLockTxHash: '11'.repeat(32),
  });

  assert.deepEqual(presentBtcFundResult(createRecord('BTC_HTLC_FUNDED')), {
    swapId: 'swap-1',
    status: 'BTC_HTLC_FUNDED',
    btcFundingTxId: '33'.repeat(32),
    btcP2wshAddress: 'bcrt1qtestaddress',
  });

  assert.deepEqual(presentBtcRedeemResult(createRecord('BTC_REDEEM_BROADCAST')), {
    swapId: 'swap-1',
    status: 'BTC_REDEEM_BROADCAST',
    btcRedeemTxId: '44'.repeat(32),
  });

  assert.deepEqual(presentBtcRefundResult(createRecord('BTC_REFUND_BROADCAST')), {
    swapId: 'swap-1',
    status: 'BTC_REFUND_BROADCAST',
    btcRefundTxId: '55'.repeat(32),
  });

  assert.deepEqual(presentSymbolProofResult(createRecord('SYMBOL_PROOF_ANNOUNCED')), {
    swapId: 'swap-1',
    status: 'SYMBOL_PROOF_ANNOUNCED',
    symbolProofTxHash: '22'.repeat(32),
  });
});
