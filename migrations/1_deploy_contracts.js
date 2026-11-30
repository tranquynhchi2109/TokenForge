const DappToken = artifacts.require("DappToken");
const TokenSale = artifacts.require("TokenSale");
module.exports = async function(deployer, network, accounts) {
  await deployer.deploy(DappToken);
  const token = await DappToken.deployed();
  await deployer.deploy(TokenSale, token.address, 1000);
  const sale = await TokenSale.deployed();
  const inventory = web3.utils.toWei("500000");
  await token.approve(sale.address, inventory, {from:accounts[0]});
  await sale.addInventory(inventory, {from:accounts[0]});
};
