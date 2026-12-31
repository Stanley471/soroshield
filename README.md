<div align="center">

# 🛡️ SoroShield

**Soroban Contract Upgrade & Breaking-Change Linter for Stellar**

[![CI](https://github.com/Stanley471/soroshield/actions/workflows/ci.yml/badge.svg)](https://github.com/Stanley471/soroshield/actions/workflows/ci.yml)
[![npm version](https://img.shields.io/npm/v/soroshield.svg)](https://www.npmjs.com/package/soroshield)
[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](LICENSE)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.6-3178c6.svg)](https://www.typescriptlang.org/)
[![Stellar Soroban](https://img.shields.io/badge/Stellar-Soroban-7d00ff.svg)](https://soroban.stellar.org/)

</div>

---

## The Problem & Solution

Soroban smart contracts support in-place upgrades via `env.deployer().update_current_contract_wasm(new_wasm_hash)`. However, if an upgrade removes a public function, changes a parameter type (e.g., `u32` → `u64`), reorders a `Struct` field, or renumbers an `Error` enum variant, **existing frontends, wallets, and SDKs silently break**.

**SoroShield** prevents this by extracting the embedded `contractspecv0` binary metadata from either two local `.wasm` builds or a live on-chain Contract ID (`C...`), diffing their ASTs, and failing CI/CD pipelines before a breaking upgrade is deployed.

---

## Architecture

```mermaid
flowchart LR
    A["Local .wasm"] --> C["contractspecv0 Parser"]
    B["On-Chain Contract ID (RPC)"] --> C
    C --> D["Normalized ContractSpecMap"]
    D --> E["Diff Engine (Functions, Structs, Enums, Errors)"]
    E --> F["Terminal Report"]
    E --> G["JSON (--json)"]
    E --> H["Markdown PR Comment (--markdown)"]
```

---

## Screenshots & Live Output

### Terminal Diff Output
![SoroShield CLI Diff](assets/cli-diff-demo.svg)

### GitHub PR Comment (`--markdown`)
![SoroShield PR Comment](assets/pr-comment-demo.svg)

---

## Quickstart & Installation

### Zero-Install (`npx`)
```bash
npx soroshield diff --old ./v1.wasm --new ./v2.wasm
```

### Global Install
```bash
npm install -g soroshield
soroshield verify --contract C123... --new ./v2.wasm --network testnet
```

### Project DevDependency
```bash
npm install -D soroshield
```

---

## CLI Reference

### `soroshield diff`
Compare two local Soroban `.wasm` contract builds:
```bash
soroshield diff --old ./v1.wasm --new ./v2.wasm
```

### `soroshield verify`
Verify a new `.wasm` build against a live on-chain Soroban contract:
```bash
soroshield verify --contract C123... --new ./v2.wasm --network testnet
```

### `soroshield inspect`
Preview a contract's functions, structs, enums, and error enums:
```bash
soroshield inspect --wasm ./v1.wasm
```

### Flags
| Flag | Description |
| --- | --- |
| `--strict` | Treat `WARNING` findings as `BREAKING` (exits with code `1`) |
| `--json` | Output machine-readable JSON |
| `--markdown` | Output a GitHub-flavored Markdown summary table |
| `--rpc-url <url>` | Override the default Soroban RPC endpoint |
| `--config <path>` | Path to `.soroshieldrc.json` config file |

### Exit Codes
- `0`: Compatible (no breaking changes, and no warnings when `--strict` is set)
- `1`: Incompatible (breaking changes detected, or warnings in `--strict` mode)
- `2`: Operational or CLI error (invalid arguments, missing `.wasm`, RPC failure)

---

## GitHub Action Integration

Create `.github/workflows/soroshield.yml`:

```yaml
name: Soroban Upgrade Check

on:
  pull_request:
    branches: [main]

jobs:
  soroshield:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - name: Check Soroban Contract Compatibility
        uses: Stanley471/soroshield@v1
        with:
          contract: ${{ vars.SOROBAN_CONTRACT_ID }}
          new: ./target/wasm32-unknown-unknown/release/my_contract.wasm
          network: testnet
          strict: 'true'
```

---

## Diff Rules Matrix

| Category | `BREAKING` | `WARNING` | `NON_BREAKING` |
| --- | --- | --- | --- |
| **Functions** | Removed, param count/type changed, return type changed | Parameter renamed | New function added |
| **Structs** | Removed, field removed, field type changed, field reordered | Field appended | New struct added |
| **Enums & Unions** | Removed, variant removed, value/index or payload changed | Variant appended | New enum/union added |
| **Error Enums** | Removed, error code removed or renumbered | Error name changed for same code | New error code appended |

---

## Development, Testing & Contributing

```bash
npm install
npm run typecheck
npm run build
npm test
```

Licensed under the [MIT License](LICENSE).
