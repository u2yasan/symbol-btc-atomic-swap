import type { BitcoinRpcClient } from './btc-rpc.js';

export async function fundHtlcAddress(
  rpcClient: BitcoinRpcClient,
  address: string,
  amountSats: number,
): Promise<string> {
  return rpcClient.sendToAddress(address, satsToBtc(amountSats));
}

function satsToBtc(amountSats: number): number {
  return amountSats / 100_000_000;
}
