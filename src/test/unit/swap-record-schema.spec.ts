import assert from 'node:assert/strict';
import test from 'node:test';

import { validateSwapRecord } from '../../domain/swap.js';

function createValidRecord() {
  return {
    swapId: 'swap-1',
    status: 'INIT' as const,
    secretHex: 'aa'.repeat(32),
    secretHashHex: 'bb'.repeat(32),
    symbolNodeUrl: 'http://localhost:3000',
    symbolNetworkType: 152,
    symbolGenerationHash: '49D6E1CE276A85B70EAFE52349AACCA389302E7A9754BCF1221E79494FC665A4',
    symbolEpochAdjustment: 1615853185,
    symbolRecipientAddress: 'TCWYXKVYBMO4NBCUF3AXKJMXCGVSYQOS7ZG2TLI',
    symbolMosaicIdHex: '72c0212e67a08bce',
    symbolAmountRelative: '10',
    symbolDurationBlocks: 100,
    btcRpcUrl: 'http://127.0.0.1:18443',
    btcNetwork: 'regtest',
    btcWalletName: 'swapbob',
    btcAmountSats: 50_000,
    btcRefundLocktime: 500,
    btcAlicePubKeyHex: '0279be667ef9dcbbac55a06295ce870b07029bfcdb2dce28d959f2815b16f81798',
    btcBobPubKeyHex: '02f9308a019258c31049344f85f89d5229b531c845836f99b08601f113bce036f9',
    createdAt: '2026-03-28T00:00:00.000Z',
    updatedAt: '2026-03-28T00:00:00.000Z',
  };
}

test('validateSwapRecord rejects malformed Symbol addresses', () => {
  assert.throws(() => validateSwapRecord({
    ...createValidRecord(),
    symbolRecipientAddress: 'bad-address',
  }));
});

test('validateSwapRecord rejects uncompressed or malformed Bitcoin pubkeys', () => {
  assert.throws(() => validateSwapRecord({
    ...createValidRecord(),
    btcAlicePubKeyHex: `04${'aa'.repeat(64)}`,
  }));

  assert.throws(() => validateSwapRecord({
    ...createValidRecord(),
    btcBobPubKeyHex: '02abcd',
  }));
});

test('validateSwapRecord rejects non-positive Symbol amounts', () => {
  for (const value of ['0', '-1', '1.5', 'abc']) {
    assert.throws(() => validateSwapRecord({
      ...createValidRecord(),
      symbolAmountRelative: value,
    }));
  }
});

test('validateSwapRecord rejects malformed secret, hash, and mosaic id lengths', () => {
  assert.throws(() => validateSwapRecord({
    ...createValidRecord(),
    secretHex: 'aa',
  }));

  assert.throws(() => validateSwapRecord({
    ...createValidRecord(),
    secretHashHex: 'bb',
  }));

  assert.throws(() => validateSwapRecord({
    ...createValidRecord(),
    symbolMosaicIdHex: '72c0212e67a08b',
  }));
});

test('validateSwapRecord rejects malformed tx hash and txid lengths', () => {
  assert.throws(() => validateSwapRecord({
    ...createValidRecord(),
    symbolLockTxHash: '11',
  }));

  assert.throws(() => validateSwapRecord({
    ...createValidRecord(),
    btcFundingTxId: '22',
  }));

  assert.throws(() => validateSwapRecord({
    ...createValidRecord(),
    btcRedeemTxId: '33',
  }));

  assert.throws(() => validateSwapRecord({
    ...createValidRecord(),
    btcRefundTxId: '44',
  }));
});

test('validateSwapRecord rejects malformed generation hash length', () => {
  assert.throws(() => validateSwapRecord({
    ...createValidRecord(),
    symbolGenerationHash: '49D6',
  }));
});

test('validateSwapRecord normalizes valid legacy private keys and rejects malformed ones', () => {
  const normalized = validateSwapRecord({
    ...createValidRecord(),
    symbolSenderPrivateKey: 'AA'.repeat(32),
  });
  assert.equal(normalized.symbolSenderPrivateKey, 'aa'.repeat(32));

  assert.throws(() => validateSwapRecord({
    ...createValidRecord(),
    symbolSenderPrivateKey: 'bad-key',
  }));
});

test('validateSwapRecord rejects malformed legacy WIF fields', () => {
  assert.throws(() => validateSwapRecord({
    ...createValidRecord(),
    btcAliceWif: 'alice',
  }));

  assert.throws(() => validateSwapRecord({
    ...createValidRecord(),
    btcBobWif: 'bob',
  }));
});

test('validateSwapRecord rejects malformed redeem script hex', () => {
  assert.throws(() => validateSwapRecord({
    ...createValidRecord(),
    btcRedeemScriptHex: 'abc',
  }));
});
