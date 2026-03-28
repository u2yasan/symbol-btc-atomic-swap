import test from 'node:test';
import assert from 'node:assert/strict';

import { buildRefundTransactionHex } from '../../bitcoin/btc-refund.js';

test('buildRefundTransactionHex rejects tiny outputs', () => {
  assert.throws(
    () =>
      buildRefundTransactionHex(
        {
          bitcoinNetwork: 'regtest',
          fundingTxId: '00'.repeat(32),
          fundingAddress: 'bcrt1htlc',
          redeemScriptHex: '51',
          bobWif: 'cRgnQe9MUANQzQ6n5xcr4NwK3p6bA6sR3xKhsR4H2UvepL9en5Za',
          bobPubKeyHex: '02f9308a019258c31049344f85f89d5229b531c845836f99b08601f113bce036f9',
          refundLocktime: 20,
        },
        {
          n: 0,
          value: 0.000001,
          scriptPubKey: {
            hex: '0014aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa',
            address: 'bcrt1htlc',
          },
        },
      ),
    /too small/,
  );
});
