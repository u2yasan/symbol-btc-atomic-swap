import assert from 'node:assert/strict';
import test from 'node:test';

import { isTerminalSwapStatus } from '../../domain/state-machine.js';

test('isTerminalSwapStatus returns false for non-terminal active states', () => {
  assert.equal(isTerminalSwapStatus('INIT'), false);
  assert.equal(isTerminalSwapStatus('SYMBOL_LOCK_CONFIRMED'), false);
  assert.equal(isTerminalSwapStatus('BTC_HTLC_CONFIRMED'), false);
  assert.equal(isTerminalSwapStatus('SYMBOL_PROOF_ANNOUNCED'), false);
});
