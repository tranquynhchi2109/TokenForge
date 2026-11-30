import {Contract, BrowserProvider, JsonRpcProvider, formatUnits, parseUnits, isAddress, ZeroAddress} from 'ethers';
import deployments from './deployments.json';
export type Deployment = {token:string;sale:string;startBlock:number};
const env = import.meta.env;
const tokenAddress = (env.VITE_TOKEN_ADDRESS || '').trim();
const saleAddress = (env.VITE_SALE_ADDRESS || '').trim();
const rpcOverride = (env.VITE_SEPOLIA_RPC_URL || '').trim();
const blockOverride = (env.VITE_DEPLOYMENT_BLOCK || '').trim();
const defaultRpc = 'https://ethereum-sepolia-rpc.publicnode.com';
const validAddress = (value:string) => isAddress(value) && value.toLowerCase() !== ZeroAddress;
function validRpc(value:string) {
  try { const url = new URL(value); return url.protocol === 'https:' && !!url.hostname && !url.username && !url.password; } catch { return false; }
}
const saved = deployments as Record<string,Deployment>;
export const configs:Record<string,Deployment> = {...saved};
export let sepoliaConfigError = '';
const hasAddressOverride = !!(tokenAddress || saleAddress);
if (hasAddressOverride) {
  // A partial override must not silently connect to a different saved contract.
  delete configs['11155111'];
  if (!validAddress(tokenAddress) || !validAddress(saleAddress) || tokenAddress.toLowerCase() === saleAddress.toLowerCase()) {
    sepoliaConfigError = 'Cần điền hai địa chỉ hợp đồng khác nhau và hợp lệ vào VITE_TOKEN_ADDRESS và VITE_SALE_ADDRESS.';
  } else {
    configs['11155111'] = {token:tokenAddress,sale:saleAddress,startBlock:0};
  }
}
if (blockOverride) {
  const block = Number(blockOverride);
  if (!/^\d+$/.test(blockOverride) || !Number.isSafeInteger(block) || block < 0) {
    sepoliaConfigError ||= 'VITE_DEPLOYMENT_BLOCK phải là số nguyên không âm.';
  } else if (configs['11155111']) {
    configs['11155111'] = {...configs['11155111'],startBlock:block};
  }
}
if (rpcOverride && !validRpc(rpcOverride)) sepoliaConfigError ||= 'VITE_SEPOLIA_RPC_URL phải là URL HTTPS hợp lệ.';
if (sepoliaConfigError) delete configs['11155111'];
export const networks:Record<string,{name:string;rpc:string;explorer:string}> = {
 '1337':{name:'Ganache cục bộ',rpc:'http://127.0.0.1:7545',explorer:''},
 '11155111':{name:'Sepolia',rpc:rpcOverride && validRpc(rpcOverride) ? rpcOverride : defaultRpc,explorer:'https://sepolia.etherscan.io'}
};
export const tokenAbi=[
 'function totalSupply() view returns(uint256)','function balanceOf(address) view returns(uint256)','function allowance(address,address) view returns(uint256)',
 'function transfer(address,uint256) returns(bool)','function approve(address,uint256) returns(bool)','function transferFrom(address,address,uint256) returns(bool)',
 'event Transfer(address indexed from,address indexed to,uint256 value)','event Approval(address indexed owner,address indexed spender,uint256 value)'
];
export const saleAbi=[
 'function token() view returns(address)','function rate() view returns(uint256)','function weiRaised() view returns(uint256)','function tokensSold() view returns(uint256)',
 'function availableTokens() view returns(uint256)','function paused() view returns(bool)','function saleClosed() view returns(bool)','function owner() view returns(address)','function pendingOwner() view returns(address)',
 'function purchasedTokens(address) view returns(uint256)','function buyTokensWithMinimum(uint256) payable','function setRate(uint256)','function pause()','function unpause()','function closeSale()',
 'function withdrawETH()','function withdrawUnsoldTokens()','function addInventory(uint256)','function transferOwnership(address)','function acceptOwnership()',
 'event TokensPurchased(address indexed buyer,uint256 ethAmount,uint256 tokenAmount)'
];
export type Injected = ConstructorParameters<typeof BrowserProvider>[0] & {on?:(event:string,fn:()=>void)=>void;removeListener?:(event:string,fn:()=>void)=>void};
export const injected=()=> (window as Window & {ethereum?:Injected}).ethereum;
export function readProvider(id:string){return new JsonRpcProvider(networks[id].rpc,Number(id));}
export function contracts(id:string,p:JsonRpcProvider|BrowserProvider|Awaited<ReturnType<BrowserProvider['getSigner']>>){
 const d=configs[id];if(!d)throw Error('Chưa triển khai hợp đồng cho mạng này.');
 return {token:new Contract(d.token,tokenAbi,p),sale:new Contract(d.sale,saleAbi,p)};
}
export function amount(v:string,zero=false){if(!/^\d+(\.\d{1,18})?$/.test(v))throw Error('Nhập số hợp lệ, tối đa 18 chữ số thập phân.');const n=parseUnits(v,18);if(n<0n||(!zero&&n===0n))throw Error('Số lượng phải lớn hơn 0.');return n;}
export function address(v:string){if(!isAddress(v)||v.toLowerCase()===ZeroAddress)throw Error('Địa chỉ ví không hợp lệ.');return v;}
export const fmt=(v:bigint)=>formatUnits(v,18).replace(/\.0$/,'');
export const short=(s:string)=>s? s.slice(0,6)+'…'+s.slice(-4):'—';
export function errorMessage(e:unknown){const x=e as {code?:string|number;shortMessage?:string;reason?:string;message?:string;info?:{error?:{code?:number}}};if(x.code===4001||x.code==='ACTION_REJECTED'||x.info?.error?.code===4001)return 'Bạn đã từ chối giao dịch.';if(x.code==='INSUFFICIENT_FUNDS')return 'Không đủ ETH để thanh toán và trả phí mạng.';const raw=x.reason||x.shortMessage||x.message||'';const translations:Record<string,string>={'Insufficient balance':'Số dư token không đủ.','Insufficient allowance':'Hạn mức ủy quyền không đủ.','Insufficient inventory':'Kho token không đủ.','Rate changed':'Tỷ giá đã thay đổi, vui lòng thử lại.','Sale closed':'Đợt mở bán đã kết thúc.','Zero ETH':'Số ETH phải lớn hơn 0.'};for(const [key,value] of Object.entries(translations))if(raw.includes(key))return value;return raw||'Lỗi không xác định.';}
