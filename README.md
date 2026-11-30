<div align="center">

<a href="https://tokenforge-lac.vercel.app/"><img src="docs/assets/tokenforge-banner.svg" width="100%" alt="TokenForge — Forge the future of Web3" /></a>

<br />

**A decentralized ERC-20 launchpad built for learning.**

*Phát hành, phân phối và quản lý tài sản số trên Ethereum.*

[![Live demo](https://img.shields.io/badge/LIVE_DEMO-TokenForge-20564C?style=for-the-badge&logo=vercel&logoColor=white)](https://tokenforge-lac.vercel.app/)
[![Launch app](https://img.shields.io/badge/OPEN-dApp-E1EBCB?style=for-the-badge&logo=ethereum&logoColor=20564C)](https://tokenforge-lac.vercel.app/app/)
[![Sepolia](https://img.shields.io/badge/NETWORK-Sepolia-514BC5?style=for-the-badge&logo=ethereum&logoColor=white)](https://sepolia.etherscan.io/)

[![CI](https://github.com/tranquynhchi2109/TokenForge/actions/workflows/ci.yml/badge.svg?branch=main)](https://github.com/tranquynhchi2109/TokenForge/actions)
![Tests](https://img.shields.io/badge/Unit_tests-19_defined-20564C)
![Network](https://img.shields.io/badge/Environment-Testnet_only-F2BC76)

[Overview](#overview) · [Features](#features) · [Architecture](#architecture) · [Contracts](#smart-contracts) · [Quick start](#quick-start) · [Testing](#testing) · [Deployment](#deployment)

</div>

---

## Overview

**TokenForge** là dApp phát hành và phân phối token ERC-20, cho phép người dùng mua ISL bằng ETH thử nghiệm, chuyển token, cấp quyền và tra cứu dữ liệu on-chain bằng MetaMask.

Dự án cá nhân thuộc học phần **Blockchain và Ứng dụng — Trường Đại học Quy Nhơn**, vận dụng Solidity, Truffle, Ganache, Crowdsale và Web3 frontend.

| TOKEN | FIXED SUPPLY | DECIMALS | INITIAL RATE |
| :---: | :---: | :---: | :---: |
| **ISL** | **1,000,000** | **18** | **1,000 ISL / ETH** |

> [!IMPORTANT]
> Đây là dự án học tập trên testnet, không phải nền tảng đầu tư thực tế. ISL không có giá trị tài chính được cam kết. Không gửi tài sản mainnet.

## Live demo

| Interface | Link | Purpose |
| :--- | :--- | :--- |
| Landing page | [Visit website ↗](https://tokenforge-lac.vercel.app/) | Giới thiệu TokenForge |
| Web3 application | [Launch dApp ↗](https://tokenforge-lac.vercel.app/app/) | Mua, chuyển, ủy quyền và theo dõi tài sản |
| Admin console | [Open admin ↗](https://tokenforge-lac.vercel.app/admin/) | Quản lý đợt mở bán |

Quyền Admin được xác định từ `owner()` của hợp đồng TokenSale, không thông qua tài khoản mật khẩu.

## Features

| User experience | Administration |
| :--- | :--- |
| 🔗 Kết nối MetaMask, kiểm tra mạng | 📊 Thống kê bán token và ETH |
| 💰 Mua ISL bằng ETH thử nghiệm | 📦 Nạp kho qua approve + addInventory |
| 👛 Theo dõi số dư ETH và ISL | ⚙️ Điều chỉnh tỷ giá |
| ↔️ Chuyển token trực tiếp | ⏸ Tạm dừng / tiếp tục mở bán |
| 🔑 Cấp quyền, thu hồi, transferFrom | 🔒 Đóng bán vĩnh viễn |
| 📜 Lịch sử Transfer, Approval, Purchase | 🏦 Rút ETH và thu hồi tồn kho |
| 🔎 Tra cứu, lọc, phân trang theo khối | 👥 Chuyển quyền sở hữu hai bước |
| 🖥 Giao diện responsive, thông báo tiếng Việt | 🧾 Nhật ký sự kiện quản trị |

### Role-based access

| Capability | Guest | User | Admin |
| :--- | :---: | :---: | :---: |
| Read public data | ✓ | ✓ | ✓ |
| Buy / transfer / approve | — | ✓ | ✓ |
| Personal on-chain history | — | ✓ | ✓ |
| Sale management | — | — | ✓ |
| Withdraw / ownership management | — | — | ✓ |

## Tech stack

<div align="center">

![Solidity](https://img.shields.io/badge/Solidity-0.8.24-363636?style=for-the-badge&logo=solidity)
![OpenZeppelin](https://img.shields.io/badge/OpenZeppelin-5.0.2-4E5EE4?style=for-the-badge&logo=openzeppelin&logoColor=white)
![Ethereum](https://img.shields.io/badge/Ethereum-Sepolia-627EEA?style=for-the-badge&logo=ethereum&logoColor=white)
![Ethers](https://img.shields.io/badge/Ethers.js-6.13.5-2535A0?style=for-the-badge)

![React](https://img.shields.io/badge/React-18-20232A?style=for-the-badge&logo=react)
![TypeScript](https://img.shields.io/badge/TypeScript-5.7-3178C6?style=for-the-badge&logo=typescript&logoColor=white)
![Vite](https://img.shields.io/badge/Vite-6.4-646CFF?style=for-the-badge&logo=vite&logoColor=white)
![Node](https://img.shields.io/badge/Node.js-22-339933?style=for-the-badge&logo=node.js&logoColor=white)

![Truffle](https://img.shields.io/badge/Truffle-5.11.5-5E464D?style=for-the-badge)
![Ganache](https://img.shields.io/badge/Ganache-7.9.2-E4A663?style=for-the-badge)
![MetaMask](https://img.shields.io/badge/MetaMask-Web3-F6851B?style=for-the-badge)
![Vercel](https://img.shields.io/badge/Vercel-Hosting-000000?style=for-the-badge&logo=vercel)

</div>

## Architecture

```mermaid
flowchart TB
    U["Guest / User / Admin"] --> F["TokenForge · React + Vite"]
    F --> E["Ethers.js v6"]
    E -->|Read state and logs| R["JSON-RPC provider"]
    E -->|Sign transaction| W["MetaMask"]
    R --> S
    R --> T
    W --> S
    W --> T
    subgraph B["Ethereum Sepolia / Ganache"]
        S["TokenSale.sol"] -->|SafeERC20| T["DappToken.sol"]
        S --> L["Event logs"]
        T --> L
    end
    L -.->|Query events| R
```

Vercel phục vụ frontend tĩnh; MetaMask ký giao dịch; RPC đọc trạng thái; Smart Contract thực thi nghiệp vụ. Không cần SQL, backend lưu tài sản hoặc khóa cá nhân trên Vercel.

<details>
<summary><strong>Token purchase — sequence diagram</strong></summary>

```mermaid
sequenceDiagram
    actor U as User
    participant F as TokenForge
    participant W as MetaMask
    participant S as TokenSale
    participant T as DappToken
    U->>F: Enter ETH amount
    F->>S: Read rate and inventory
    F->>W: Request purchase signature
    W->>S: buyTokensWithMinimum + ETH
    S->>S: Validate sale, quote, inventory
    S->>T: Transfer ISL
    S-->>F: Receipt / TokensPurchased
    F->>S: Refresh state
```

</details>

See [technical diagrams](docs/ARCHITECTURE.md).

## Smart contracts

### DappToken.sol

Educational fixed-supply ERC-20. Constructor allocates all 1,000,000 ISL to the deployer.

| Function | Responsibility |
| :--- | :--- |
| `totalSupply()` | Fixed total supply |
| `balanceOf(address)` | Token balance |
| `transfer(to, value)` | Direct transfer |
| `approve(spender, value)` | Set allowance |
| `allowance(owner, spender)` | Read allowance |
| `transferFrom(from, to, value)` | Delegated transfer |

Events: `Transfer`, `Approval`. No mint or burn function.

### TokenSale.sol

| Operation | Functions |
| :--- | :--- |
| Purchase | `buyTokens()`, `buyTokensWithMinimum()` |
| Quote / inventory | `quote()`, `availableTokens()` |
| Fund inventory | `addInventory()` |
| Sale control | `setRate()`, `pause()`, `unpause()`, `closeSale()` |
| Asset management | `withdrawETH()`, `withdrawUnsoldTokens()` |
| Ownership | `transferOwnership()`, `acceptOwnership()` |

Proposed initial allocation: 500,000 ISL for the sale and 500,000 ISL retained by the deployer. Read the current balances and exchange rate on-chain.

### Sepolia contracts

| Contract | Explorer |
| :--- | :--- |
| [DappToken.sol](contracts/DappToken.sol) | [0x4a6fe820…612b51 ↗](https://sepolia.etherscan.io/address/0x4a6fe82022b8fd61d1402b27479e61cebb612b51) |
| [TokenSale.sol](contracts/TokenSale.sol) | [0x0952e586…739907 ↗](https://sepolia.etherscan.io/address/0x0952e586e4bf31a974c33591cb6fb07bc9739907) |

```text
Network    : Ethereum Sepolia
Chain ID   : 11155111
DappToken  : 0x4a6fe82022b8fd61d1402b27479e61cebb612b51
TokenSale  : 0x0952e586e4bf31a974c33591cb6fb07bc9739907
Sale block : 12243754
```

## Security model

| Mechanism | Implementation |
| :--- | :--- |
| Access control | `onlyOwner` |
| Ownership | OpenZeppelin `Ownable2Step` |
| Reentrancy | `ReentrancyGuard` on asset-moving sale functions |
| Token transfers | `SafeERC20` |
| Sale lifecycle | Pause, permanent closure, rate bounds and inventory checks |
| Purchase protection | Minimum token amount checked on-chain |
| Frontend | Wallet, chain ID, address and contract validation |

These are implemented controls, not a completed security audit. TokenSale only supports Ganache (1337) and Sepolia (11155111).

## Quick start

**Requirements:** Node.js 22, npm, MetaMask.

```bash
git clone https://github.com/tranquynhchi2109/TokenForge.git
cd TokenForge
npm install
```

Terminal 1:

```bash
npm run chain
```

Terminal 2:

```bash
npm run compile
npm run migrate
npm run export:local
npm test
npm run dev
```

Open **http://127.0.0.1:5173/**.

| MetaMask setting | Value |
| :--- | :--- |
| Network | Ganache local |
| RPC URL | http://127.0.0.1:7545 |
| Chain ID | 1337 |
| Currency | ETH |

Use disposable Ganache accounts only. If the chain resets, run `npx truffle migrate --reset --network development` and `npm run export:local` again.

## Testing

| ERC-20 | Crowdsale | Total |
| :---: | :---: | :---: |
| **8 cases** | **11 cases** | **19 defined tests** |

The suite covers fixed supply, transfers, allowance, purchasing, accounting, inventory, invalid transactions, authorization, pause, closure, withdrawals and two-step ownership.

```bash
npm test
npm run console
npm run build
```

GitHub Actions compiles and migrates contracts, runs tests against Ganache, stores test logs and builds the frontend.

- [Actual CI results](https://github.com/tranquynhchi2109/TokenForge/actions)
- [Truffle Console walkthrough](docs/CONSOLE.md)
- [Evidence checklist](docs/VERIFICATION.md)

**19 defined tests is not a claim of 19 passing tests.** Consult actual logs.

## Deployment

<details>
<summary><strong>Deploy contracts with Remix</strong></summary>

1. Open [Remix IDE](https://remix.ethereum.org/) and connect a disposable Sepolia wallet.
2. Compile Solidity 0.8.24; deploy DappToken and then TokenSale with the token address and rate `1000`. Pin OpenZeppelin imports to 5.0.2 when compiling directly in Remix.
3. To fund 500,000 ISL, call `approve(saleAddress, 500000000000000000000000)` followed by `addInventory(500000000000000000000000)`.
4. Record contract addresses and the sale deployment block.

For Etherscan verification, use the exact compiler and dependency settings used during deployment. Repository Truffle settings use Shanghai EVM and optimizer 200 runs.

</details>

<details>
<summary><strong>Alternative — local deployment script</strong></summary>

Copy `.env.example` to `.env` and configure a funded disposable Sepolia wallet and RPC. Keep the private key local.

```bash
npm run compile
npm run deploy:sepolia
npm run build
```

The script writes public addresses to `src/deployments.json`.

</details>

### Vercel configuration

Framework: **Vite** | Build: `npm run build` | Output: `dist`

```dotenv
VITE_TOKEN_ADDRESS=0x4a6fe82022b8fd61d1402b27479e61cebb612b51
VITE_SALE_ADDRESS=0x0952e586e4bf31a974c33591cb6fb07bc9739907
VITE_SEPOLIA_RPC_URL=https://ethereum-sepolia-rpc.publicnode.com
VITE_DEPLOYMENT_BLOCK=12243754
```

Supply both addresses together, replace addresses and block for any new deployment, and redeploy after changes. Without overrides, the app uses `src/deployments.json`.

> [!WARNING]
> Every VITE_ variable is public. Never expose private keys, seed phrases or secret credentials.

### Demo walkthrough

1. Connect MetaMask and choose Sepolia.
2. Check rate and inventory; at rate 1000, 0.01 test ETH buys 10 ISL if stock is sufficient.
3. Transfer ISL to another disposable wallet.
4. Approve, demonstrate transferFrom and revoke remaining allowance.
5. Load events and inspect the transaction on Etherscan.
6. Demonstrate irreversible admin operations on a separate local deployment.

Do not permanently close or transfer ownership of the live demo solely for testing.

## Project structure

```text
TokenForge/
├── contracts/              # ERC-20 & crowdsale contracts
│   ├── DappToken.sol
│   ├── TokenSale.sol
│   └── Migrations.sol
├── migrations/             # Truffle deployment
├── test/                   # Contract unit tests
├── scripts/                # Deployment / address export
├── src/
│   ├── main.tsx            # User & admin interfaces
│   ├── chain.ts            # ABI, networks, provider
│   ├── history.tsx         # On-chain event queries
│   ├── deployments.json
│   └── style.css
├── app/                    # User application
├── admin/                  # Admin console
├── public/                 # Brand assets
├── docs/                   # Technical documentation
├── .github/workflows/      # CI
├── truffle-config.js
├── vite.config.ts
└── package.json
```

## Documentation

| Resource | Description |
| :--- | :--- |
| [ARCHITECTURE.md](docs/ARCHITECTURE.md) | Use case, data model and sequence diagrams |
| [CONSOLE.md](docs/CONSOLE.md) | Local Blockchain practice |
| [VERIFICATION.md](docs/VERIFICATION.md) | Test scenarios and evidence |
| [EIP-20](https://eips.ethereum.org/EIPS/eip-20) | Token standard |
| [Solidity](https://docs.soliditylang.org/en/v0.8.24/) | Language reference |
| [OpenZeppelin](https://docs.openzeppelin.com/contracts/5.x/) | Contract utilities |
| [Ethers.js](https://docs.ethers.org/v6/) | Web3 integration |
| [Truffle archive](https://archive.trufflesuite.com/docs/truffle/) | Legacy coursework tooling |

## Scope and limitations

- Educational testnet prototype, not audited for production.
- Event history reads 1,000-block pages with manual navigation, not an exhaustive indexer.
- Session transaction submissions are not persistent account history.
- Truffle/Ganache are legacy tools retained to match the course.
- Contract source verification and test results require independent confirmation.

---

<div align="center">

<img src="public/logo.svg" width="56" alt="TokenForge logo" />

### Built to learn. Built on Ethereum.

**Trần Quỳnh Chi** · Quy Nhon University

Blockchain and Applications — Individual coursework

[GitHub](https://github.com/tranquynhchi2109) · [TokenForge](https://tokenforge-lac.vercel.app/)

*Thank you for exploring TokenForge.*

</div>
