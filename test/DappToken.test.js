const Token = artifacts.require("DappToken");
const assert = require("assert");
const u = n => web3.utils.toWei(String(n));
const expectRevert = async p => { try { await p; } catch(e) { assert(/revert|invalid opcode/i.test(e.message), e.message); return; } assert.fail("Expected revert"); };
contract("DappToken", ([admin,a,b,c]) => {
  let t;
  beforeEach(async()=>{t=await Token.new();});
  it("metadata and fixed initial supply",async()=>{
    assert.equal(await t.name(),"InSecLab Token");assert.equal(await t.symbol(),"ISL");
    assert.equal(String(await t.decimals()),"18");assert.equal(String(await t.totalSupply()),u(1000000));
    assert.equal(String(await t.balanceOf(admin)),u(1000000));
  });
  it("transfers and emits correct event",async()=>{
    const r=await t.transfer(a,u(250000));
    assert.equal(String(await t.balanceOf(a)),u(250000)); assert.equal(String(await t.balanceOf(admin)),u(750000));
    assert.equal(r.logs[0].event,"Transfer");assert.equal(String(r.logs[0].args.value),u(250000));
  });
  it("rejects overdraw and zero recipient",async()=>{
    await expectRevert(t.transfer(b,u(1),{from:a}));
    await expectRevert(t.transfer("0x0000000000000000000000000000000000000000",u(1)));
  });
  it("supports zero and self transfers",async()=>{
    const r=await t.transfer(a,0);assert.equal(r.logs[0].event,"Transfer");
    await t.transfer(admin,u(10));assert.equal(String(await t.balanceOf(admin)),u(1000000));
  });
  it("approves, checks, consumes and revokes delegated allowance",async()=>{
    await t.transfer(a,u(100));const approval=await t.approve(b,u(10),{from:a});
    assert.equal(approval.logs[0].event,"Approval");assert.equal(String(await t.allowance(a,b)),u(10));
    await expectRevert(t.transferFrom(a,c,u(20),{from:b}));
    await expectRevert(t.transferFrom(a,c,u(1),{from:c}));
    await t.transferFrom(a,c,u(10),{from:b});
    assert.equal(String(await t.balanceOf(c)),u(10));assert.equal(String(await t.balanceOf(a)),u(90));
    assert.equal(String(await t.allowance(a,b)),"0");
    await t.approve(b,u(5),{from:a});await t.approve(b,0,{from:a});
    assert.equal(String(await t.allowance(a,b)),"0");
  });
  it("failed transferFrom preserves allowance",async()=>{
    await t.approve(b,u(100),{from:a}); await expectRevert(t.transferFrom(a,c,u(100),{from:b}));
    assert.equal(String(await t.allowance(a,b)),u(100));
  });
  it("rejects zero spender and keeps total supply after transfers",async()=>{
    await expectRevert(t.approve("0x0000000000000000000000000000000000000000",u(1)));
    await t.transfer(a,u(100));await t.transfer(b,u(70),{from:a});
    assert.equal(String(await t.totalSupply()),u(1000000));
    assert.equal(String(await t.balanceOf(a)),u(30));assert.equal(String(await t.balanceOf(b)),u(70));
  });
  it("replaces allowance and rejects revoked spender",async()=>{
    await t.transfer(a,u(20));await t.approve(b,u(10),{from:a});await t.approve(b,u(4),{from:a});
    assert.equal(String(await t.allowance(a,b)),u(4));
    await t.approve(b,0,{from:a});await expectRevert(t.transferFrom(a,c,u(1),{from:b}));
  });
});
