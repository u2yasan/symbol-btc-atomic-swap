import { dirname, join, resolve } from 'node:path';
import { randomUUID } from 'node:crypto';
import { promises as fs } from 'node:fs';

import { StoreCorruptionError } from '../domain/errors.js';
import { validateSwapRecord } from '../domain/swap.js';
import type { SwapRecord } from '../domain/types.js';
import type { SwapStore } from './swap-store.js';

export class FileSwapStore implements SwapStore {
  private readonly rootDir: string;

  public constructor(dataDir: string) {
    this.rootDir = resolve(dataDir, 'swaps');
  }

  public async save(record: SwapRecord): Promise<void> {
    const filePath = this.getPath(record.swapId);
    const tempPath = `${filePath}.${randomUUID()}.tmp`;
    const payload = `${JSON.stringify(record, null, 2)}\n`;

    await fs.mkdir(dirname(filePath), { recursive: true });
    const handle = await fs.open(tempPath, 'w');

    try {
      await handle.writeFile(payload, 'utf8');
      await handle.sync();
    } finally {
      await handle.close();
    }

    await fs.rename(tempPath, filePath);
  }

  public async load(swapId: string): Promise<SwapRecord> {
    const filePath = this.getPath(swapId);
    const raw = await fs.readFile(filePath, 'utf8');

    try {
      return validateSwapRecord(JSON.parse(raw));
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Unknown parse error';
      throw new StoreCorruptionError(filePath, message);
    }
  }

  public getPath(swapId: string): string {
    return join(this.rootDir, `${swapId}.json`);
  }
}
