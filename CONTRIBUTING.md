# Contributing to SoroShield

Thank you for your interest in contributing to **SoroShield**! We welcome bug reports, feature requests, documentation improvements, and pull requests—including contributions from the **Stellar Wave Program**.

## Getting Started

1. **Fork & Clone**
   ```bash
   git clone https://github.com/<your-username>/soroshield.git
   cd soroshield
   ```

2. **Install Dependencies**
   ```bash
   npm install
   ```

3. **Run Checks Locally**
   ```bash
   npm run typecheck
   npm run build
   npm test
   ```

## Making Changes

- Create a feature branch from `main` (e.g., `feat/sarif-formatter` or `fix/wasm-parser`).
- Follow [Conventional Commits](https://www.conventionalcommits.org/) for commit messages (`feat:`, `fix:`, `docs:`, `test:`, `ci:`, `chore:`).
- Add or update unit/integration tests in `tests/` for any new behavior or bug fixes.
- Keep changes focused and well-typed (`tsc --noEmit` must pass with zero errors).

## Submitting a Pull Request

1. Ensure `npm run typecheck`, `npm run build`, and `npm test` all pass locally.
2. Open a Pull Request against `main` and reference the related issue (e.g., `Closes #4`).
3. Wait for the CI workflow to pass and address any review feedback.

## Code of Conduct

Please note that this project is governed by our [Code of Conduct](CODE_OF_CONDUCT.md).
