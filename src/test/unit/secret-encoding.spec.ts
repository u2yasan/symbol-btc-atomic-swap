import test from 'node:test';
import assert from 'node:assert/strict';

import {
  normalizeHex,
  validateSecretHashHex,
  validateSecretHex,
} from '../../symbol/symbol-encoder.js';

test('normalizeHex trims and lowercases', () => {
  assert.equal(normalizeHex(' AABBcc '), 'aabbcc');
});

test('validateSecretHex rejects invalid byte length', () => {
  assert.throws(() => validateSecretHex('aa'), /32 bytes/);
});

test('validateSecretHashHex rejects invalid byte length', () => {
  assert.throws(() => validateSecretHashHex('aa'), /32 bytes/);
});
