import axios, { type AxiosInstance } from 'axios';

export interface BitcoinRpcConfig {
  rpcUrl: string;
  rpcUser: string;
  rpcPassword: string;
  walletName?: string;
}

export interface BitcoinRpcClient {
  call<T>(method: string, params?: unknown[]): Promise<T>;
  sendToAddress(address: string, amountBtc: number): Promise<string>;
  getTransaction(txid: string): Promise<{ confirmations?: number }>;
  getRawTransaction(txid: string): Promise<BitcoinRawTransaction>;
  sendRawTransaction(hex: string): Promise<string>;
}

export interface BitcoinRawTransactionInput {
  txinwitness?: string[];
}

export interface BitcoinRawTransactionOutput {
  n: number;
  value: number;
  scriptPubKey: {
    hex: string;
    address?: string;
    addresses?: string[];
  };
}

export interface BitcoinRawTransaction {
  txid: string;
  vin: BitcoinRawTransactionInput[];
  vout: BitcoinRawTransactionOutput[];
}

interface RpcResponse<T> {
  result: T;
  error: { code: number; message: string } | null;
  id: string;
}

export class BitcoinRpcHttpClient implements BitcoinRpcClient {
  private readonly http: AxiosInstance;

  public constructor(
    private readonly config: BitcoinRpcConfig,
    httpClient: AxiosInstance = axios.create(),
  ) {
    this.http = httpClient;
  }

  public async call<T>(method: string, params: unknown[] = []): Promise<T> {
    const response = await this.http.post<RpcResponse<T>>(
      this.buildRpcUrl(),
      {
        jsonrpc: '1.0',
        id: `${Date.now()}`,
        method,
        params,
      },
      {
        auth: {
          username: this.config.rpcUser,
          password: this.config.rpcPassword,
        },
      },
    );

    if (response.data.error) {
      throw new Error(`Bitcoin RPC ${method} failed: ${response.data.error.message}`);
    }

    return response.data.result;
  }

  public sendToAddress(address: string, amountBtc: number): Promise<string> {
    return this.call<string>('sendtoaddress', [address, amountBtc]);
  }

  public getTransaction(txid: string): Promise<{ confirmations?: number }> {
    return this.call<{ confirmations?: number }>('gettransaction', [txid]);
  }

  public getRawTransaction(txid: string): Promise<BitcoinRawTransaction> {
    return this.call<BitcoinRawTransaction>('getrawtransaction', [txid, true]);
  }

  public sendRawTransaction(hex: string): Promise<string> {
    return this.call<string>('sendrawtransaction', [hex]);
  }

  private buildRpcUrl(): string {
    if (!this.config.walletName) {
      return this.config.rpcUrl;
    }

    const base = this.config.rpcUrl.endsWith('/')
      ? this.config.rpcUrl.slice(0, -1)
      : this.config.rpcUrl;

    return `${base}/wallet/${encodeURIComponent(this.config.walletName)}`;
  }
}
