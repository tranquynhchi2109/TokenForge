# Kiến trúc TokenForge — bài tập cá nhân

## Kiến trúc triển khai

```mermaid
flowchart LR
 G[Khách truy cập] --> H[Trang HTML công khai]
 U[Người dùng] --> A[/app/]
 O[Chủ sở hữu] --> M[/admin/]
 A --> E[Ethers.js v6]
 M --> E
 E --> R[RPC đọc Sepolia]
 E --> W[MetaMask ký giao dịch]
 W --> S[TokenSale]
 W --> T[DappToken]
 R --> S
 R --> T
 S --> T
 S --> L[Event logs]
 T --> L
 L --> E
```

Vercel phục vụ frontend tĩnh, không giữ private key. RPC đọc dữ liệu, MetaMask ký giao dịch. Admin phải trùng owner() trên TokenSale. Không có cơ sở dữ liệu SQL.

## Use case

```mermaid
flowchart LR
 G[Khách] --> V[Xem dữ liệu công khai]
 U[Người dùng] --> V
 U --> B[Mua ISL]
 U --> T[Chuyển ISL]
 U --> P[Cấp và thu hồi quyền]
 U --> D[Chuyển theo ủy quyền]
 U --> H[Tra cứu sự kiện]
 A[Admin] --> U
 A --> I[Nạp kho]
 A --> R[Đổi tỷ giá]
 A --> S[Tạm dừng hoặc đóng bán]
 A --> W[Rút ETH và thu hồi tồn]
 A --> O[Chuyển quyền hai bước]
```

## Dữ liệu

```mermaid
classDiagram
 class DappToken {
  +totalSupply uint256
  +balanceOf mapping
  +allowance mapping
  +transfer()
  +approve()
  +transferFrom()
 }
 class TokenSale {
  +token IERC20
  +rate uint256
  +weiRaised uint256
  +tokensSold uint256
  +purchasedTokens mapping
  +saleClosed bool
  +owner()
  +pendingOwner()
 }
 TokenSale --> DappToken : sử dụng token
```

## Mua token

```mermaid
sequenceDiagram
 actor U as Người dùng
 participant F as Frontend
 participant W as MetaMask
 participant S as TokenSale
 participant T as DappToken
 U->>F: Nhập ETH
 F->>S: Đọc tỷ giá và tồn kho
 F->>W: Yêu cầu ký buyTokensWithMinimum
 W->>S: Gửi ETH và số ISL tối thiểu
 S->>S: Kiểm tra trạng thái, tỷ giá, tồn kho
 S->>T: transfer token đến người mua
 S-->>F: Receipt và TokensPurchased
 F->>S: Đọc lại số liệu
```

## Nạp kho và ủy quyền

```mermaid
sequenceDiagram
 actor O as Admin
 participant T as DappToken
 participant S as TokenSale
 O->>T: approve(Sale, amount)
 O->>S: addInventory(amount)
 S->>T: transferFrom(Admin, Sale, amount)
 T-->>S: Transfer
 S-->>O: InventoryAdded
```

```mermaid
sequenceDiagram
 actor A as Chủ token
 actor B as Ví được ủy quyền
 participant T as DappToken
 A->>T: approve(B, amount)
 B->>T: allowance(A, B)
 B->>T: transferFrom(A, recipient, value)
 T->>T: Kiểm tra số dư và hạn mức
 T-->>B: Transfer và Approval
```

## Xác định và chuyển quyền

```mermaid
sequenceDiagram
 participant F as Frontend
 participant W as MetaMask
 participant S as TokenSale
 F->>W: Đọc ví và chainId
 F->>S: owner() và pendingOwner()
 F->>F: So sánh địa chỉ trên đúng mạng
 Note over F,S: onlyOwner là lớp bảo vệ thực sự
 W->>S: transferOwnership(newOwner)
 Note over S: Chủ cũ vẫn có quyền
 W->>S: acceptOwnership() do ví mới ký
 Note over S: Chủ mới có quyền
```

## Vòng đời giao dịch

```mermaid
stateDiagram-v2
 [*] --> Validation
 Validation --> Signature
 Signature --> Submitted
 Signature --> Rejected
 Submitted --> Confirmed
 Submitted --> FailedOrUnknown
 Confirmed --> Refresh
```
