import assert from 'node:assert/strict';
import test from 'node:test';
import { ZodError } from 'zod';

import { formatEnvValidationError, runCheckEnvCommand } from '../../cli/commands/check-env.js';

test('check-env rejects unsupported targets', async () => {
  await assert.rejects(
    () => runCheckEnvCommand(['--for', 'nope']),
    /testnet-manual/,
  );
});

test('formatEnvValidationError groups missing and invalid fields', () => {
  const error = new ZodError([
    {
      code: 'invalid_type',
      expected: 'string',
      received: 'undefined',
      path: ['BTC_RPC_USER'],
      message: 'Required',
    },
    {
      code: 'invalid_string',
      validation: 'url',
      path: ['BTC_RPC_URL'],
      message: 'Invalid url',
    },
  ]);

  assert.equal(
    formatEnvValidationError('real-e2e', error),
    'Invalid environment for target: real-e2e; missing: BTC_RPC_USER; invalid: BTC_RPC_URL',
  );
});
