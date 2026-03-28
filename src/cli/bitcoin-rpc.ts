import { BitcoinRpcHttpClient } from '../bitcoin/btc-rpc.js';
import type { Env } from '../config/env.js';

type BitcoinRpcCredentials = Pick<Env, 'BTC_RPC_USER' | 'BTC_RPC_PASSWORD'>;

export function createCliBitcoinRpcClient(
  credentials: BitcoinRpcCredentials,
  rpcUrl: string,
  walletName: string,
): BitcoinRpcHttpClient {
  return new BitcoinRpcHttpClient({
    rpcUrl,
    rpcUser: credentials.BTC_RPC_USER,
    rpcPassword: credentials.BTC_RPC_PASSWORD,
    walletName,
  });
}
