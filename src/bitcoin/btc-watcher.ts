import { ValidationError } from '../domain/errors.js';
import { validateSecretHex } from '../symbol/symbol-encoder.js';
import type { BitcoinRawTransaction, BitcoinRpcClient } from './btc-rpc.js';

export async function isTransactionConfirmed(
  rpcClient: BitcoinRpcClient,
  txid: string,
  minConfirmations: number,
): Promise<boolean> {
  const tx = await rpcClient.getTransaction(txid);
  return (tx.confirmations ?? 0) >= minConfirmations;
}

export async function isRefundEligible(
  rpcClient: BitcoinRpcClient,
  refundLocktime: number,
): Promise<boolean> {
  const currentHeight = await rpcClient.call<number>('getblockcount');
  return currentHeight >= refundLocktime;
}

export async function extractSecretFromTransaction(
  rpcClient: BitcoinRpcClient,
  txid: string,
): Promise<string> {
  const transaction = await rpcClient.getRawTransaction(txid);
  return extractSecretFromWitness(transaction);
}

export function extractSecretFromWitness(transaction: BitcoinRawTransaction): string {
  for (const input of transaction.vin) {
    const witness = input.txinwitness ?? [];
    for (const item of witness) {
      if (typeof item === 'string' && item.length === 64) {
        try {
          return validateSecretHex(item);
        } catch {
          continue;
        }
      }
    }
  }

  throw new ValidationError(`No 32-byte secret found in witness for tx ${transaction.txid}`);
}
