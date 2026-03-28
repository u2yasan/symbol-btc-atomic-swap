import assert from 'node:assert/strict';
import test from 'node:test';

import {
  optionalCompressedPubKeyHexArg,
  optionalNumberArg,
  optionalSymbolAddressArg,
  parseFlagArgs,
  requireNumberArg,
  requirePositiveIntegerArg,
  requirePositiveIntegerStringArg,
  requireStringArg,
  wantsSummaryOutput,
} from '../../cli/args.js';
import { CliUsageError } from '../../cli/error.js';

test('wantsSummaryOutput returns true only when --summary is present as a flag', () => {
  assert.equal(wantsSummaryOutput(parseFlagArgs(['--swap-id', 'swap-1', '--summary'])), true);
  assert.equal(wantsSummaryOutput(parseFlagArgs(['--swap-id', 'swap-1'])), false);
});

test('parseFlagArgs rejects non-flag tokens as INVALID_ARGUMENT', () => {
  assert.throws(
    () => parseFlagArgs(['swap-1']),
    (error: unknown) => error instanceof CliUsageError
      && error.code === 'INVALID_ARGUMENT'
      && error.message === 'Invalid argument near: swap-1',
  );
});

test('requireStringArg rejects missing required args as MISSING_ARGUMENT', () => {
  assert.throws(
    () => requireStringArg({}, 'swap-id'),
    (error: unknown) => error instanceof CliUsageError
      && error.code === 'MISSING_ARGUMENT'
      && error.message === 'Missing required argument --swap-id',
  );
});

test('optionalNumberArg rejects invalid numerics as INVALID_ARGUMENT', () => {
  assert.throws(
    () => optionalNumberArg({ 'interval-ms': 'abc' }, 'interval-ms'),
    (error: unknown) => error instanceof CliUsageError
      && error.code === 'INVALID_ARGUMENT'
      && error.message === 'Invalid numeric value for --interval-ms',
  );
});

test('requireNumberArg parses valid numbers and rejects invalid numerics', () => {
  assert.equal(requireNumberArg({ 'btc-amount-sats': '50000' }, 'btc-amount-sats'), 50_000);

  assert.throws(
    () => requireNumberArg({ 'btc-amount-sats': 'abc' }, 'btc-amount-sats'),
    (error: unknown) => error instanceof CliUsageError
      && error.code === 'INVALID_ARGUMENT'
      && error.message === 'Invalid numeric value for --btc-amount-sats',
  );
});

test('requirePositiveIntegerArg accepts only positive integers', () => {
  assert.equal(requirePositiveIntegerArg({ 'btc-amount-sats': '50000' }, 'btc-amount-sats'), 50_000);

  for (const value of ['0', '-1', '1.5']) {
    assert.throws(
      () => requirePositiveIntegerArg({ 'btc-amount-sats': value }, 'btc-amount-sats'),
      (error: unknown) => error instanceof CliUsageError
        && error.code === 'INVALID_ARGUMENT'
        && error.message === '--btc-amount-sats must be a positive integer',
      );
  }
});

test('requirePositiveIntegerStringArg accepts only positive integer strings', () => {
  assert.equal(requirePositiveIntegerStringArg({ 'symbol-amount': '10' }, 'symbol-amount'), '10');

  for (const value of ['0', '-1', '1.5', 'abc']) {
    assert.throws(
      () => requirePositiveIntegerStringArg({ 'symbol-amount': value }, 'symbol-amount'),
      (error: unknown) => error instanceof CliUsageError
        && error.code === 'INVALID_ARGUMENT'
        && error.message === '--symbol-amount must be a positive integer string',
    );
  }
});

test('optionalCompressedPubKeyHexArg accepts only compressed public keys', () => {
  assert.equal(
    optionalCompressedPubKeyHexArg(
      { 'btc-alice-pubkey': '02AABBCCDDEEFF00112233445566778899AABBCCDDEEFF00112233445566778899' },
      'btc-alice-pubkey',
    ),
    '02aabbccddeeff00112233445566778899aabbccddeeff00112233445566778899',
  );

  for (const value of ['04' + 'aa'.repeat(64), '02' + 'aa'.repeat(31), 'zz', 'true']) {
    const parsedArgs = value === 'true' ? { 'btc-alice-pubkey': 'true' } : { 'btc-alice-pubkey': value };
    if (value === 'true') {
      assert.equal(optionalCompressedPubKeyHexArg(parsedArgs, 'btc-alice-pubkey'), undefined);
      continue;
    }

    assert.throws(
      () => optionalCompressedPubKeyHexArg(parsedArgs, 'btc-alice-pubkey'),
      (error: unknown) => error instanceof CliUsageError
        && error.code === 'INVALID_ARGUMENT'
        && error.message === '--btc-alice-pubkey must be a compressed public key hex string',
    );
  }
});

test('optionalSymbolAddressArg accepts only Symbol-style addresses', () => {
  assert.equal(
    optionalSymbolAddressArg({ 'symbol-recipient': 'tcwyxkvybmo4nbcuf3axkjmxcgvsyqos7zg2tli' }, 'symbol-recipient'),
    'TCWYXKVYBMO4NBCUF3AXKJMXCGVSYQOS7ZG2TLI',
  );

  for (const value of ['abc', 'T' + 'A'.repeat(37), 'TB6M4Y5FL5I7L6JQ7J6A2V7QVJ6NBY5Q7Q5V7T!', 'true']) {
    const parsedArgs = value === 'true' ? { 'symbol-recipient': 'true' } : { 'symbol-recipient': value };
    if (value === 'true') {
      assert.equal(optionalSymbolAddressArg(parsedArgs, 'symbol-recipient'), undefined);
      continue;
    }

    assert.throws(
      () => optionalSymbolAddressArg(parsedArgs, 'symbol-recipient'),
      (error: unknown) => error instanceof CliUsageError
        && error.code === 'INVALID_ARGUMENT'
        && error.message === '--symbol-recipient must be a Symbol address string',
    );
  }
});
