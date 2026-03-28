import test from 'node:test';
import assert from 'node:assert/strict';

import { buildSecretLockTransaction } from '../../symbol/symbol-secret-lock.js';

test('buildSecretLockTransaction returns a signed payload and hash', () => {
  const built = buildSecretLockTransaction({
    nodeUrl: 'http://localhost:3000',
    networkType: 152,
    generationHash: '49D6E1CE276A85B70EAFE52349AACCA389302E7A9754BCF1221E79494FC665A4',
    epochAdjustment: 1615853185,
    privateKey: '1'.repeat(64),
    recipientAddress: 'TCWYXKVYBMO4NBCUF3AXKJMXCGVSYQOS7ZG2TLI',
    mosaicIdHex: '6bed913fa20223f8',
    amountRelative: '10',
    durationBlocks: 576,
    secretHashHex: '2f287b4d3d4910f6cada9e1bd1b4648099e8c52c81aa4a6aebfa6fc86f19834e',
  });

  assert.match(built.payload, /^[0-9A-F]+$/);
  assert.match(built.hash, /^[0-9A-F]{64}$/);
});
