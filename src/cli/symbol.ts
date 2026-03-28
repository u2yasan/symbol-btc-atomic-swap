import { SymbolHttpWatcherClient } from '../symbol/symbol-watcher.js';

export function createCliSymbolWatcherClient(nodeUrl: string): SymbolHttpWatcherClient {
  return new SymbolHttpWatcherClient(nodeUrl);
}
