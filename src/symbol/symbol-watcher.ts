import axios, { type AxiosInstance } from 'axios';

export interface SymbolWatcherClient {
  getConfirmedTransaction(hash: string): Promise<{ confirmed: boolean; height?: number }>;
  getChainHeight(): Promise<number>;
}

export class SymbolHttpWatcherClient implements SymbolWatcherClient {
  private readonly http: AxiosInstance;

  public constructor(
    private readonly nodeUrl: string,
    httpClient: AxiosInstance = axios.create(),
  ) {
    this.http = httpClient;
  }

  public async getConfirmedTransaction(hash: string): Promise<{ confirmed: boolean; height?: number }> {
    try {
      const response = await this.http.get<Record<string, unknown>>(
        joinNodeUrl(this.nodeUrl, `/transactions/confirmed/${hash}`),
      );
      const height = parseHeight(response.data);
      return {
        confirmed: true,
        height,
      };
    } catch (error) {
      if (axios.isAxiosError(error) && error.response?.status === 404) {
        return { confirmed: false };
      }

      throw error;
    }
  }

  public async getChainHeight(): Promise<number> {
    const response = await this.http.get<Record<string, unknown>>(joinNodeUrl(this.nodeUrl, '/chain/info'));
    return parseChainHeight(response.data);
  }
}

export async function isSymbolTransactionConfirmed(
  client: SymbolWatcherClient,
  hash: string,
  minConfirmations = 1,
): Promise<{ confirmed: boolean; height?: number }> {
  const confirmed = await client.getConfirmedTransaction(hash);
  if (!confirmed.confirmed) {
    return confirmed;
  }

  if (minConfirmations <= 1) {
    return confirmed;
  }

  if (confirmed.height === undefined) {
    return { confirmed: false };
  }

  const currentHeight = await client.getChainHeight();
  const confirmations = currentHeight - confirmed.height + 1;

  return confirmations >= minConfirmations
    ? confirmed
    : { confirmed: false, height: confirmed.height };
}

export async function isSymbolLockExpired(
  client: SymbolWatcherClient,
  lockConfirmedHeight: number,
  durationBlocks: number,
): Promise<boolean> {
  const currentHeight = await client.getChainHeight();
  return currentHeight >= lockConfirmedHeight + durationBlocks;
}

function parseHeight(payload: Record<string, unknown>): number | undefined {
  const meta = asRecord(payload.meta);
  const heightValue = meta?.height;
  if (typeof heightValue === 'string') {
    return Number(heightValue);
  }

  if (typeof heightValue === 'number') {
    return heightValue;
  }

  return undefined;
}

function parseChainHeight(payload: Record<string, unknown>): number {
  const heightValue = payload.height;
  if (typeof heightValue === 'string') {
    return Number(heightValue);
  }

  if (typeof heightValue === 'number') {
    return heightValue;
  }

  throw new Error('Symbol chain info response is missing height');
}

function asRecord(value: unknown): Record<string, unknown> | undefined {
  return value && typeof value === 'object' ? (value as Record<string, unknown>) : undefined;
}

function joinNodeUrl(baseUrl: string, path: string): string {
  const normalized = baseUrl.endsWith('/') ? baseUrl.slice(0, -1) : baseUrl;
  return `${normalized}${path}`;
}
