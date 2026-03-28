import assert from 'node:assert/strict';
import test from 'node:test';

import { RetryableSwapError, ValidationError } from '../../domain/errors.js';
import { CliUsageError, formatCliError } from '../../cli/error.js';

test('formatCliError preserves SwapError code and name', () => {
  const formatted = formatCliError(new ValidationError('bad input'));

  assert.deepEqual(formatted, {
    error: true,
    retryable: false,
    code: 'VALIDATION_ERROR',
    name: 'ValidationError',
    message: 'bad input',
  });
});

test('formatCliError marks retryable swap errors explicitly', () => {
  const formatted = formatCliError(new RetryableSwapError('RETRY_ME', 'wait and retry'));

  assert.deepEqual(formatted, {
    error: true,
    retryable: true,
    code: 'RETRY_ME',
    name: 'RetryableSwapError',
    message: 'wait and retry',
  });
});

test('formatCliError wraps generic Error as CLI_ERROR', () => {
  const formatted = formatCliError(new TypeError('boom'));

  assert.deepEqual(formatted, {
    error: true,
    retryable: false,
    code: 'CLI_ERROR',
    name: 'TypeError',
    message: 'boom',
  });
});

test('formatCliError preserves CLI usage error codes', () => {
  const formatted = formatCliError(new CliUsageError('UNSUPPORTED_COMMAND', 'bad command'));

  assert.deepEqual(formatted, {
    error: true,
    retryable: false,
    code: 'UNSUPPORTED_COMMAND',
    name: 'CliUsageError',
    message: 'bad command',
  });
});

test('formatCliError stringifies non-Error values', () => {
  const formatted = formatCliError(1234);

  assert.deepEqual(formatted, {
    error: true,
    retryable: false,
    code: 'CLI_ERROR',
    name: 'Error',
    message: '1234',
  });
});
