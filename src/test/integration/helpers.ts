import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import { ECPairFactory } from 'ecpair';
import * as ecc from 'tiny-secp256k1';
import { payments, networks } from 'bitcoinjs-lib';

import type { Env } from '../../config/env.js';
import { getBitcoinJsNetwork } from '../../bitcoin/btc-network.js';
import { FileSwapStore } from '../../infra/fs-store.js';
import type { Clock } from '../../infra/clock.js';
import type {
  BitcoinRawTransaction,
  BitcoinRpcClient,
} from '../../bitcoin/btc-rpc.js';
import type { SymbolWatcherClient } from '../../symbol/symbol-watcher.js';

const ECPair = ECPairFactory(ecc);

export class FixedClock implements Clock {
  private current = new Date('2026-03-28T00:00:00.000Z');

  public now(): Date {
    const value = this.current;
    this.current = new Date(this.current.getTime() + 1_000);
    return value;
  }
}

export async function createTempStore(): Promise<{ dir: string; store: FileSwapStore; cleanup: () => Promise<void> }> {
  const dir = await mkdtemp(join(tmpdir(), 'swap-integration-'));
  return {
    dir,
    store: new FileSwapStore(dir),
    cleanup: () => rm(dir, { recursive: true, force: true }),
  };
}

export function createTestEnv(dataDir: string): Env {
  const aliceKeyPair = ECPair.fromPrivateKey(Buffer.from('11'.repeat(32), 'hex'), { network: networks.regtest });
  const bobKeyPair = ECPair.fromPrivateKey(Buffer.from('22'.repeat(32), 'hex'), { network: networks.regtest });

  return {
    SYMBOL_NODE_URL: 'http://localhost:3000',
    SYMBOL_GENERATION_HASH: '49D6E1CE276A85B70EAFE52349AACCA389302E7A9754BCF1221E79494FC665A4',
    SYMBOL_EPOCH_ADJUSTMENT: 1615853185,
    SYMBOL_NETWORK_TYPE: 152,
    ALICE_SYMBOL_PRIVATE_KEY: '1'.repeat(64),
    BOB_SYMBOL_ADDRESS: 'TCWYXKVYBMO4NBCUF3AXKJMXCGVSYQOS7ZG2TLI',
    BTC_NETWORK: 'regtest',
    BTC_RPC_URL: 'http://127.0.0.1:18443',
    BTC_RPC_USER: 'bitcoin',
    BTC_RPC_PASSWORD: 'bitcoin',
    BTC_WALLET_NAME: 'swapbob',
    BTC_ALICE_WIF: aliceKeyPair.toWIF(),
    BTC_BOB_WIF: bobKeyPair.toWIF(),
    BTC_ALICE_PUBKEY_HEX: Buffer.from(aliceKeyPair.publicKey).toString('hex'),
    BTC_BOB_PUBKEY_HEX: Buffer.from(bobKeyPair.publicKey).toString('hex'),
    BTC_MIN_CONFIRMATIONS: 1,
    SYMBOL_MIN_CONFIRMATIONS: 1,
    SWAP_DATA_DIR: dataDir,
    LOG_LEVEL: 'debug',
  };
}

export class FakeBitcoinRpcClient implements BitcoinRpcClient {
  public fundingTxId = 'aa'.repeat(32);
  public redeemTxId = 'bb'.repeat(32);
  public refundTxId = 'cc'.repeat(32);
  public fundingConfirmed = false;
  public redeemConfirmed = false;
  public refundConfirmed = false;
  public bitcoinNetwork = 'regtest' as const;
  public fundingAddress = '';
  public fundingScriptHex = '';
  public lastSentRawTransaction = '';
  public secretHex = '';

  public async call<T>(method: string): Promise<T> {
    if (method === 'getblockcount') {
      return 20 as T;
    }

    throw new Error('not used');
  }

  public async sendToAddress(address: string): Promise<string> {
    this.fundingAddress = address;
    return this.fundingTxId;
  }

  public async getTransaction(txid: string): Promise<{ confirmations?: number }> {
    if (txid === this.fundingTxId) {
      return { confirmations: this.fundingConfirmed ? 1 : 0 };
    }

    if (txid === this.redeemTxId) {
      return { confirmations: this.redeemConfirmed ? 1 : 0 };
    }

    if (txid === this.refundTxId) {
      return { confirmations: this.refundConfirmed ? 1 : 0 };
    }

    return { confirmations: 0 };
  }

  public async getRawTransaction(txid: string): Promise<BitcoinRawTransaction> {
    if (txid === this.fundingTxId) {
      const network = getBitcoinJsNetwork(this.bitcoinNetwork);
      const outputScript = payments.p2wsh({
        redeem: { output: Buffer.from(this.fundingScriptHex, 'hex'), network },
        network,
      }).output;

      return {
        txid,
        vin: [],
        vout: [
          {
            n: 0,
            value: 0.0005,
            scriptPubKey: {
              hex: outputScript!.toString('hex'),
              address: this.fundingAddress,
            },
          },
        ],
      };
    }

    if (txid === this.redeemTxId) {
      return {
        txid,
        vin: [
          {
            txinwitness: ['3044', this.secretHex, '01', this.fundingScriptHex],
          },
        ],
        vout: [],
      };
    }

    if (txid === this.refundTxId) {
      return {
        txid,
        vin: [],
        vout: [],
      };
    }

    throw new Error(`Unknown txid ${txid}`);
  }

  public async sendRawTransaction(hex: string): Promise<string> {
    this.lastSentRawTransaction = hex;
    if (hex.length === 0) {
      throw new Error('expected transaction hex');
    }

    return this.redeemConfirmed || this.secretHex ? this.redeemTxId : this.refundTxId;
  }
}

export class FakeSymbolWatcherClient implements SymbolWatcherClient {
  public lockConfirmed = false;
  public proofConfirmed = false;
  public lockHeight = 100;
  public proofHeight = 110;
  public chainHeight = 0;
  public lockTxHash = '';
  public proofTxHash = '';

  public async getConfirmedTransaction(hash: string): Promise<{ confirmed: boolean; height?: number }> {
    if (hash === this.lockTxHash && this.lockConfirmed) {
      return { confirmed: true, height: this.lockHeight };
    }

    if (hash === this.proofTxHash && this.proofConfirmed) {
      return { confirmed: true, height: this.proofHeight };
    }

    return { confirmed: false };
  }

  public async getChainHeight(): Promise<number> {
    return this.chainHeight;
  }
}
