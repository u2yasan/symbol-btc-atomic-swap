import test from 'node:test';
import assert from 'node:assert/strict';

import { assertTransition, canTransition, isTerminalSwapStatus } from '../../domain/state-machine.js';

test('allows valid transition', () => {
  assert.equal(canTransition('INIT', 'SYMBOL_LOCK_BUILT'), true);
  assert.doesNotThrow(() => assertTransition('BTC_HTLC_CONFIRMED', 'BTC_REFUND_BROADCAST'));
});

test('rejects invalid transition', () => {
  assert.equal(canTransition('INIT', 'BTC_HTLC_CONFIRMED'), false);
  assert.throws(() => assertTransition('COMPLETED', 'FAILED'), /Invalid swap transition/);
});

test('identifies terminal swap statuses', () => {
  assert.equal(isTerminalSwapStatus('COMPLETED'), true);
  assert.equal(isTerminalSwapStatus('BTC_REFUND_CONFIRMED'), true);
  assert.equal(isTerminalSwapStatus('SYMBOL_EXPIRED'), true);
  assert.equal(isTerminalSwapStatus('FAILED'), true);
  assert.equal(isTerminalSwapStatus('BTC_REFUND_BROADCAST'), false);
});
