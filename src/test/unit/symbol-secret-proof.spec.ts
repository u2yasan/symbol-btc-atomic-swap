import test from 'node:test';
import assert from 'node:assert/strict';

import { buildSecretProofTransaction } from '../../symbol/symbol-secret-proof.js';

test('buildSecretProofTransaction returns a signed payload and hash', () => {
  const built = buildSecretProofTransaction({
    nodeUrl: 'http://localhost:3000',
    networkType: 152,
    generationHash: '49D6E1CE276A85B70EAFE52349AACCA389302E7A9754BCF1221E79494FC665A4',
    epochAdjustment: 1615853185,
    privateKey: '1'.repeat(64),
    recipientAddress: 'TCWYXKVYBMO4NBCUF3AXKJMXCGVSYQOS7ZG2TLI',
    secretHashHex: '2f287b4d3d4910f6cada9e1bd1b4648099e8c52c81aa4a6aebfa6fc86f19834e',
    secretHex: '000102030405060708090a0b0c0d0e0f101112131415161718191a1b1c1d1e1f',
  });

  assert.match(built.payload, /^[0-9A-F]+$/);
  assert.match(built.hash, /^[0-9A-F]{64}$/);
  assert.match(
    built.payload,
    /200002000102030405060708090A0B0C0D0E0F101112131415161718191A1B1C1D1E1F$/,
  );
  assert.doesNotMatch(built.payload, /4000023030/);
});
