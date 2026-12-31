# 🛡️ SoroShield

**Soroban Contract Upgrade & Breaking-Change Linter for Stellar**

SoroShield extracts the embedded `contractspecv0` binary metadata from Soroban smart contracts (either two local `.wasm` files or a live on-chain Contract ID compared against a new `.wasm` build), diffs their ASTs, and outputs a clear compatibility report with CI/CD exit codes.

## Installation

```bash
npm install -g soroshield
```

Or run directly without installing:

```bash
npx soroshield diff --old ./v1.wasm --new ./v2.wasm
```

## GitHub Action

Add SoroShield to your CI workflow to catch breaking contract upgrades on every pull request:

```yaml
- name: Check Soroban Contract Compatibility
  uses: Stanley471/soroshield@v1
  with:
    contract: ${{ vars.SOROBAN_CONTRACT_ID }}
    new: ./target/wasm32-unknown-unknown/release/my_contract.wasm
    network: testnet
    strict: 'true'
```

## Usage

### Compare two local `.wasm` builds
```bash
soroshield diff --old ./v1.wasm --new ./v2.wasm
```

### Verify a new `.wasm` build against a live on-chain contract
```bash
soroshield verify --contract C123... --new ./v2.wasm --network testnet
```

### Flags
- `--strict`: Treat `WARNING` findings as `BREAKING` (exits with code `1`).
- `--json`: Output machine-readable JSON.
- `--markdown`: Output a GitHub-flavored Markdown summary table.
- `--rpc-url <url>`: Override the default Soroban RPC endpoint.

## Exit Codes
- `0`: Compatible
- `1`: Incompatible (breaking changes detected, or warnings in `--strict` mode)
- `2`: Operational/CLI error
