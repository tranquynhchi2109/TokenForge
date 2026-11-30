# Thực hành Truffle Console / Ganache

Chạy trên máy cục bộ, không dùng ETH thật. Kết quả dưới đây là kỳ vọng, chưa phải nhật ký thực thi.

Terminal 1: npm install; npm run chain.
Terminal 2: npm run compile; npm run migrate; npm test; npm run console.

Trong Truffle Console:

```javascript
const t = await DappToken.deployed()
const s = await TokenSale.deployed()
const accounts = await web3.eth.getAccounts()
const u = n => web3.utils.toWei(String(n))
await t.name()
await t.symbol()
(await t.totalSupply()).toString()
(await t.balanceOf(accounts[0])).toString()
(await s.availableTokens()).toString()
await t.transfer(accounts[1], u(100), {from: accounts[0]})
await t.approve(accounts[2], u(10), {from: accounts[1]})
(await t.allowance(accounts[1], accounts[2])).toString()
await t.transferFrom(accounts[1], accounts[2], u(10), {from: accounts[2]})
(await t.allowance(accounts[1], accounts[2])).toString()
await s.buyTokens({from: accounts[1], value: u("0.01")})
(await s.weiRaised()).toString()
```

Kỳ vọng: tổng cung 1.000.000 ISL (18 decimals); hạn mức sau transferFrom là 0; mua 0,01 ETH nhận 10 ISL nếu tỷ giá 1000.
Chụp kết quả thực tế, không dựng ảnh terminal. Dùng chain mới nếu cần tái lập.
