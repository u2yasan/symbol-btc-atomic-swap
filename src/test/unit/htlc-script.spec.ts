import test from 'node:test';
import assert from 'node:assert/strict';

import { buildHtlc } from '../../bitcoin/btc-htlc.js';
import { fixedVector } from '../fixtures/vectors.js';

test('buildHtlc matches fixed script and address', () => {
  const built = buildHtlc({
    bitcoinNetwork: 'regtest',
    secretHashHex: fixedVector.secretHashHex,
    alicePubKeyHex: fixedVector.alicePubKeyHex,
    bobPubKeyHex: fixedVector.bobPubKeyHex,
    refundLocktime: fixedVector.refundLocktime,
  });

  assert.equal(built.redeemScriptHex, fixedVector.redeemScriptHex);
  assert.equal(built.p2wshAddress, fixedVector.p2wshAddress);
});

test('buildHtlc derives a testnet bech32 address when requested', () => {
  const built = buildHtlc({
    bitcoinNetwork: 'testnet',
    secretHashHex: fixedVector.secretHashHex,
    alicePubKeyHex: fixedVector.alicePubKeyHex,
    bobPubKeyHex: fixedVector.bobPubKeyHex,
    refundLocktime: fixedVector.refundLocktime,
  });

  assert.equal(built.redeemScriptHex, fixedVector.redeemScriptHex);
  assert.equal(built.p2wshAddress.startsWith('tb1'), true);
});
