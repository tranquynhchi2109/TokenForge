const Token=artifacts.require("DappToken");
const Sale=artifacts.require("TokenSale");
const assert=require("assert");
const u=n=>web3.utils.toWei(String(n));
async function revert(p){try{await p;}catch(e){assert(/revert|invalid opcode/i.test(e.message),e.message);return;}assert.fail("Expected revert");}
contract("TokenSale",([admin,a,b])=>{
 let t,s;
 beforeEach(async()=>{t=await Token.new();s=await Sale.new(t.address,1000);await t.approve(s.address,u(500));await s.addInventory(u(500));});
 it("buys with ETH and records exact accounting",async()=>{
  const r=await s.buyTokensWithMinimum(u(10),{from:a,value:u("0.01")});
  assert.equal(String(await t.balanceOf(a)),u(10));assert.equal(String(await s.weiRaised()),u("0.01"));
  assert.equal(String(await s.tokensSold()),u(10));assert.equal(String(await s.purchasedTokens(a)),u(10));
  assert.equal(String(await s.availableTokens()),u(490));assert(r.logs.some(l=>l.event==="TokensPurchased"));
 });
 it("rejects zero ETH, overselling and stale quote",async()=>{
  await revert(s.buyTokens({from:a,value:0}));await revert(s.buyTokens({from:a,value:u(1)}));
  await revert(s.buyTokensWithMinimum(u(11),{from:a,value:u("0.01")}));
  assert.equal(String(await s.tokensSold()),"0");
 });
 it("enforces admin access",async()=>{
  await revert(s.setRate(2000,{from:a}));await revert(s.pause({from:a}));await revert(s.closeSale({from:a}));
  await revert(s.withdrawETH({from:a}));await revert(s.withdrawUnsoldTokens({from:a}));
  await revert(s.addInventory(1,{from:a}));
 });
 it("pauses and resumes, validates rates",async()=>{
  await s.pause();await revert(s.buyTokens({from:a,value:u("0.01")}));await s.unpause();
  await revert(s.setRate(0));await s.setRate(2000);await s.buyTokens({from:a,value:u("0.01")});
  assert.equal(String(await t.balanceOf(a)),u(20));
 });
 it("withdraws ETH without changing historical raised total",async()=>{
  await s.buyTokens({from:a,value:u("0.01")});await s.withdrawETH();
  assert.equal(await web3.eth.getBalance(s.address),"0");assert.equal(String(await s.weiRaised()),u("0.01"));
 });
 it("closes permanently and recovers unsold inventory",async()=>{
  await revert(s.withdrawUnsoldTokens());await s.closeSale();await revert(s.buyTokens({from:a,value:u("0.01")}));
  await revert(s.unpause());await s.withdrawUnsoldTokens();assert.equal(String(await s.availableTokens()),"0");
 });
 it("transfers ownership only after acceptance",async()=>{
  await s.transferOwnership(a);assert.equal(await s.owner(),admin);await revert(s.acceptOwnership({from:b}));
  await s.acceptOwnership({from:a});assert.equal(await s.owner(),a);await revert(s.setRate(5,{from:admin}));
  await revert(s.renounceOwnership({from:a}));
 });
 it("requires allowance and valid inventory amount",async()=>{
  await revert(s.addInventory(u(1)));await revert(s.addInventory(0));
  await t.approve(s.address,u(25));const r=await s.addInventory(u(25));
  assert.equal(String(await s.availableTokens()),u(525));assert(r.logs.some(l=>l.event==="InventoryAdded"));
 });
 it("rejects zero minimum and rate above maximum",async()=>{
  await revert(s.buyTokensWithMinimum(0,{from:a,value:u("0.01")}));await revert(s.setRate(1000001));
  assert.equal(String(await s.rate()),"1000");
 });
 it("accepts exact remaining inventory and rejects subsequent purchase",async()=>{
  await s.buyTokens({from:a,value:u("0.5")});assert.equal(String(await s.availableTokens()),"0");
  await revert(s.buyTokens({from:b,value:u("0.001")}));assert.equal(String(await s.tokensSold()),u(500));
 });
 it("rejects withdrawal before funding and prevents changes after closure",async()=>{
  await revert(s.withdrawETH());await s.closeSale();await revert(s.setRate(2000));await revert(s.addInventory(u(1)));await revert(s.closeSale());
 });
});
