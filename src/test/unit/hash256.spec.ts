import test from 'node:test';
import assert from 'node:assert/strict';

import { fixedVector } from '../fixtures/vectors.js';
import { hash256Hex } from '../../symbol/symbol-encoder.js';

test('hash256 matches fixed vector', () => {
  assert.equal(hash256Hex(fixedVector.secretHex), fixedVector.secretHashHex);
});
