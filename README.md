# ◈ TokenForge

**Forge the future of Web3.** — Educational ERC-20 token launchpad.

A coursework project based on the ERC-20 / Truffle / Ganache / Crowdsale lecture. ISL is a fictional test token. Never send mainnet funds or use a real wallet.

## Stack

Solidity 0.8.24 · Truffle 5.11.5 · Ganache 7 · OpenZeppelin 5 · React 18 · TypeScript · Vite · ethers v6 · MetaMask.

## Quick start

Use Node.js 20 (legacy Truffle compatibility). In terminal 1:

```sh
npm install
npm run chain
```

In terminal 2:

```sh
npm run compile
npm run migrate
npm run export:local
npm test
npm run dev
```

Open http://127.0.0.1:5173. Add Ganache network to MetaMask (RPC http://127.0.0.1:7545, chain ID 1337, ETH). Import **only a disposable Ganache account** printed by the local process. Never reuse real keys. Ganache must remain running; if reset, migrate with `npx truffle migrate --reset --network development` and export again.

## Contracts

- DappToken: explicit ERC-20 implementation for learning, 1,000,000 ISL, 18 decimals, fixed supply, transfer, approve, allowance, transferFrom.
- TokenSale: prefunded inventory, initially 500,000 ISL, 1 ETH = 1,000 ISL, two-step ownership, pause, permanent closure, protected withdrawals, minimum token quote.
- The remaining 500,000 ISL stay in deployer wallet. No additional reserve allocation is automated.
- Only Ganache chain ID 1337 and Sepolia chain ID 11155111 are supported by the sale constructor.

## Sepolia

Copy .env.example to .env, configure a test-only RPC endpoint and private key for a disposable funded Sepolia wallet. Do not expose private keys to Vite or GitHub.

```sh
npm run compile
npm run deploy:sepolia
npm run build
```

The deployment script writes public addresses into src/deployments.json. Commit that public file after checking deployment. On Vercel use Vite preset, build command npm run build, output dist. No server required. Contract source verification on Etherscan is a separate manual step using compiler 0.8.24, optimizer 200, Shanghai EVM.

## Demo sequence

1. Connect MetaMask, select network, confirm contract status.
2. Buy 0.01 test ETH at rate 1000: receive 10 ISL.
3. Transfer ISL to another test wallet.
4. Approve and demonstrate delegated transfer; revoke allowance afterward.
5. View purchase events and explorer transaction hashes.
6. Admin pauses/resumes sale, changes rate, checks authorization and withdraws test ETH.

## Testing

Run npm test with Ganache active. The suite covers initialization, transfer, allowance, purchase accounting, rejected transactions, pause/close, withdrawal, ownership and access control. Actual pass/fail must be recorded after running; no results are fabricated.

## Scope and limitations

Educational prototype, not audited. The UI uses real RPC data, no fake statistics. The transaction table stores current-session submissions; on-chain purchase history is bounded to the last 1,000 blocks. No off-chain indexer, no SQL, no mainnet deployment. Truffle/Ganache are legacy tools retained to match the course. No real investment offering.

## References

- https://eips.ethereum.org/EIPS/eip-20
- https://docs.openzeppelin.com/contracts/5.x/
- https://archive.trufflesuite.com/docs/truffle/
- https://docs.ethers.org/v6/
