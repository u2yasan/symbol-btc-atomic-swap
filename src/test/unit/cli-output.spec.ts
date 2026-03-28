import assert from 'node:assert/strict';
import test from 'node:test';

import { writeCommandResult } from '../../cli/output.js';

test('writeCommandResult emits stable success JSON envelope', () => {
  let output = '';
  const originalWrite = process.stdout.write.bind(process.stdout);

  process.stdout.write = ((chunk: string | Uint8Array) => {
    output += typeof chunk === 'string' ? chunk : Buffer.from(chunk).toString('utf8');
    return true;
  }) as typeof process.stdout.write;

  try {
    writeCommandResult('status', { swapId: 'swap-1', status: 'COMPLETED' });
  } finally {
    process.stdout.write = originalWrite;
  }

  assert.deepEqual(JSON.parse(output), {
    ok: true,
    command: 'status',
    data: {
      swapId: 'swap-1',
      status: 'COMPLETED',
    },
  });
});
