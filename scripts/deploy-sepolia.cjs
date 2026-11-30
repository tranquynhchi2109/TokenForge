require("dotenv").config();
const {JsonRpcProvider,Wallet,ContractFactory,parseUnits}=require("ethers");
const fs=require("fs");
async function main(){
 if(!process.env.SEPOLIA_RPC_URL||!process.env.DEPLOYER_PRIVATE_KEY)throw Error("Set testnet credentials in .env");
 const p=new JsonRpcProvider(process.env.SEPOLIA_RPC_URL);
 if((await p.getNetwork()).chainId!==11155111n)throw Error("Sepolia required");
 const w=new Wallet(process.env.DEPLOYER_PRIVATE_KEY,p);
 const t=require("../build/contracts/DappToken.json"),s=require("../build/contracts/TokenSale.json");
 const startBlock=await p.getBlockNumber();
 const token=await new ContractFactory(t.abi,t.bytecode,w).deploy();await token.waitForDeployment();
 const sale=await new ContractFactory(s.abi,s.bytecode,w).deploy(await token.getAddress(),1000);await sale.waitForDeployment();
 const amount=parseUnits("500000",18);await (await token.approve(await sale.getAddress(),amount)).wait();
 await (await sale.addInventory(amount)).wait();
 const path="src/deployments.json";const data=JSON.parse(fs.readFileSync(path,"utf8"));
 data["11155111"]={token:await token.getAddress(),sale:await sale.getAddress(),startBlock};
 fs.writeFileSync(path,JSON.stringify(data,null,2)+"\n");console.log(data["11155111"]);
}
main().catch(e=>{console.error(e.shortMessage||e.message);process.exitCode=1;});