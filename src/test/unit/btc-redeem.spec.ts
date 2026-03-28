import test from 'node:test';
import assert from 'node:assert/strict';

import { findOutputByAddress } from '../../bitcoin/btc-spend.js';
import type { BitcoinRawTransaction } from '../../bitcoin/btc-rpc.js';

test('findOutputByAddress returns the matching vout', () => {
  const tx: BitcoinRawTransaction = {
    txid: 'fundingtx',
    vin: [],
    vout: [
      {
        n: 0,
        value: 0.0005,
        scriptPubKey: {
          hex: '0014aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa',
          address: 'bcrt1change',
        },
      },
      {
        n: 1,
        value: 0.001,
        scriptPubKey: {
          hex: '0020bbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbb',
          address: 'bcrt1htlc',
        },
      },
    ],
  };

  const output = findOutputByAddress(tx, 'bcrt1htlc');
  assert.equal(output.n, 1);
});

test('findOutputByAddress fails when address is missing', () => {
  const tx: BitcoinRawTransaction = {
    txid: 'fundingtx',
    vin: [],
    vout: [],
  };

  assert.throws(() => findOutputByAddress(tx, 'bcrt1missing'), /does not pay/);
});
