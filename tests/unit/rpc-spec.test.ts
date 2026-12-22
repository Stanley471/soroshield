import { describe, it, expect, vi, beforeEach } from 'vitest';
import { xdr, rpc } from '@stellar/stellar-sdk';
import { readFile } from 'node:fs/promises';
import { fetchSpecFromRpc } from '../../src/parser/rpc-spec.js';

vi.mock('@stellar/stellar-sdk', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@stellar/stellar-sdk')>();
  return {
    ...actual,
    rpc: {
      ...actual.rpc,
      Server: vi.fn(),
    },
  };
});

const VALID_CONTRACT_ID = 'CAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAD2KM';

describe('fetchSpecFromRpc', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('throws on invalid Contract ID', async () => {
    await expect(fetchSpecFromRpc({ contractId: 'INVALID_ID' })).rejects.toThrow(
      /Invalid Soroban Contract ID/
    );
  });

  it('fetches ContractData -> wasmHash -> ContractCode and parses spec', async () => {
    const wasmBytes = await readFile('tests/fixtures/v1.wasm');
    const wasmHash = Buffer.alloc(32, 0xab);

    const mockGetLedgerEntries = vi
      .fn()
      .mockResolvedValueOnce({
        entries: [
          {
            val: xdr.LedgerEntryData.contractData(
              new xdr.ContractDataEntry({
                ext: xdr.ExtensionPoint.fromXDR(Buffer.alloc(4)),
                contract: xdr.ScAddress.scAddressTypeContract(Buffer.alloc(32)),
                key: xdr.ScVal.scvLedgerKeyContractInstance(),
                durability: xdr.ContractDataDurability.persistent(),
                val: xdr.ScVal.scvContractInstance(
                  new xdr.ScContractInstance({
                    executable: xdr.ContractExecutable.contractExecutableWasm(wasmHash),
                    storage: [],
                  })
                ),
              })
            ),
          },
        ],
      })
      .mockResolvedValueOnce({
        entries: [
          {
            val: xdr.LedgerEntryData.contractCode(
              new xdr.ContractCodeEntry({
                ext: xdr.ContractCodeEntryExt.fromXDR(Buffer.alloc(4)),
                hash: wasmHash,
                code: wasmBytes,
              })
            ),
          },
        ],
      });

    vi.mocked(rpc.Server).mockImplementation(
      () => ({ getLedgerEntries: mockGetLedgerEntries }) as unknown as rpc.Server
    );

    const entries = await fetchSpecFromRpc({
      contractId: VALID_CONTRACT_ID,
      network: 'testnet',
    });

    expect(mockGetLedgerEntries).toHaveBeenCalledTimes(2);
    expect(entries.length).toBeGreaterThan(0);
    expect(entries[0].functionV0().name().toString()).toBe('transfer');
  });

  it('throws when contract is not found on-chain', async () => {
    const mockGetLedgerEntries = vi.fn().mockResolvedValueOnce({ entries: [] });
    vi.mocked(rpc.Server).mockImplementation(
      () => ({ getLedgerEntries: mockGetLedgerEntries }) as unknown as rpc.Server
    );

    await expect(
      fetchSpecFromRpc({ contractId: VALID_CONTRACT_ID, network: 'mainnet' })
    ).rejects.toThrow(/not found on mainnet/);
  });
});
