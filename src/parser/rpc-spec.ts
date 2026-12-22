import { Address, StrKey, rpc, xdr } from '@stellar/stellar-sdk';
import { extractSpecFromWasmBuffer } from './wasm-spec.js';

export type SorobanNetwork = 'testnet' | 'mainnet';

const DEFAULT_RPC_URLS: Record<SorobanNetwork, string> = {
  testnet: 'https://soroban-testnet.stellar.org',
  mainnet: 'https://mainnet.sorobanrpc.com',
};

export interface FetchRpcSpecOptions {
  contractId: string;
  network?: SorobanNetwork;
  rpcUrl?: string;
}

/**
 * Fetches a live Soroban contract's Wasm bytecode from RPC and extracts its `contractspecv0` entries.
 */
export async function fetchSpecFromRpc(options: FetchRpcSpecOptions): Promise<xdr.ScSpecEntry[]> {
  const { contractId, network = 'testnet', rpcUrl } = options;

  if (!StrKey.isValidContract(contractId)) {
    throw new Error(`Invalid Soroban Contract ID: "${contractId}". Expected a valid C... strkey.`);
  }

  const endpoint = rpcUrl ?? DEFAULT_RPC_URLS[network];
  const server = new rpc.Server(endpoint);

  // 1. Fetch ContractData (ContractInstance) to resolve wasmHash
  const instanceKey = xdr.LedgerKey.contractData(
    new xdr.LedgerKeyContractData({
      contract: Address.fromString(contractId).toScAddress(),
      key: xdr.ScVal.scvLedgerKeyContractInstance(),
      durability: xdr.ContractDataDurability.persistent(),
    })
  );

  const instanceResp = await server.getLedgerEntries(instanceKey);
  if (!instanceResp.entries || instanceResp.entries.length === 0) {
    throw new Error(`Contract "${contractId}" not found on ${network} (${endpoint}).`);
  }

  const contractData = instanceResp.entries[0].val.contractData();
  const instance = contractData.val().instance();
  const executable = instance.executable();

  if (executable.switch().name !== 'contractExecutableWasm') {
    throw new Error(
      `Contract "${contractId}" is a Stellar Asset Contract (SAC) without custom Wasm bytecode.`
    );
  }

  const wasmHash = executable.wasmHash();

  // 2. Fetch ContractCode using wasmHash
  const codeKey = xdr.LedgerKey.contractCode(
    new xdr.LedgerKeyContractCode({ hash: wasmHash })
  );

  const codeResp = await server.getLedgerEntries(codeKey);
  if (!codeResp.entries || codeResp.entries.length === 0) {
    throw new Error(
      `Wasm code for hash ${wasmHash.toString('hex')} not found on ${network}.`
    );
  }

  const wasmBytes = codeResp.entries[0].val.contractCode().code();
  return extractSpecFromWasmBuffer(wasmBytes);
}
