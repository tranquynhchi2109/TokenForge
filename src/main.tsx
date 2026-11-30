import React,{useCallback,useEffect,useRef,useState} from 'react';
import {createRoot} from 'react-dom/client';
import {BrowserProvider, type ContractTransactionResponse} from 'ethers';
import {configs,sepoliaConfigError,networks,contracts,injected,readProvider,fmt,amount,address,short,errorMessage} from './chain';
import './style.css';

type Page='Tổng quan'|'Mua token'|'Ví của tôi'|'Chuyển token'|'Ủy quyền'|'Giao dịch'|'Quản trị';
type Snapshot={supply:bigint;rate:bigint;raised:bigint;sold:bigint;inventory:bigint;balance:bigint;eth:bigint;owner:string;pending:string;paused:boolean;closed:boolean;cash:bigint};
type Tx={hash:string;action:string;status:string;account:string;network:string};
const pages:Page[]=['Tổng quan','Mua token','Ví của tôi','Chuyển token','Ủy quyền','Giao dịch'];
const adminArea=/^\/admin(?:\/|$)/.test(window.location.pathname);
const blank:Snapshot={supply:0n,rate:0n,raised:0n,sold:0n,inventory:0n,balance:0n,eth:0n,owner:'',pending:'',paused:false,closed:false,cash:0n};
function NavIcon({index}:{index:number}){
 const paths=['M3 3h7v7H3z M14 3h7v7h-7z M3 14h7v7H3z M14 14h7v7h-7z','M12 3v18 M17 7l-5-4-5 4 M4 15v5h16v-5','M3 5h16a2 2 0 0 1 2 2v12H3z M16 12h5 M3 5l13-3','M4 7h16l-4-4 M20 17H4l4 4','M12 3l8 4v5c0 5-8 9-8 9s-8-4-8-9V7z M9 12l2 2 4-4','M4 6h16 M4 12h16 M4 18h16 M7 6v0','M12 3l2 3 4 1 1 4 2 1-2 2-1 4-4 1-2 3-2-3-4-1-1-4-2-2 2-1 1-4 4-1z M12 9a3 3 0 1 0 0 6 3 3 0 0 0 0-6'];
 return <svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.65" strokeLinecap="round" strokeLinejoin="round"><path d={paths[index]}/></svg>;
}
function walletDisconnected(){try{return sessionStorage.getItem('tokenforge:disconnected')==='1';}catch{return false;}}
function rememberDisconnect(value:boolean){try{if(value)sessionStorage.setItem('tokenforge:disconnected','1');else sessionStorage.removeItem('tokenforge:disconnected');}catch{/* storage unavailable */}}
function App(){
 const [page,setPage]=useState<Page>(adminArea?'Quản trị':'Tổng quan'),[net,setNet]=useState(configs['11155111']||sepoliaConfigError||!configs['1337']?'11155111':'1337'),[wallet,setWallet]=useState(''),[snap,setSnap]=useState(blank),[ready,setReady]=useState(false);
 const [notice,setNotice]=useState(''),[status,setStatus]=useState(''),[busy,setBusy]=useState(false),[hash,setHash]=useState(''),[txs,setTxs]=useState<Tx[]>([]);
 const [eth,setEth]=useState('0.01'),[to,setTo]=useState(''),[qty,setQty]=useState(''),[spender,setSpender]=useState(''),[owner,setOwner]=useState(''),[allow,setAllow]=useState(''),[rate,setRate]=useState('1000'),[inventory,setInventory]=useState(''),[newOwner,setNewOwner]=useState('');
 const [events,setEvents]=useState<{hash:string;buyer:string;eth:string;tokens:string;block:number}[]>([]),[eventsNotice,setEventsNotice]=useState('');
 useEffect(()=>{document.title=page+" | TokenForge";},[page]);
 const [walletChain,setWalletChain]=useState(''),[walletChecked,setWalletChecked]=useState(false),[verifiedContext,setVerifiedContext]=useState(''),[epoch,setEpoch]=useState(0);
 const generation=useRef(0),walletRequest=useRef(0),hadAdmin=useRef(false),disconnected=useRef(walletDisconnected()),txLock=useRef(false);
 const deployment=configs[net],network=networks[net],context=net+':'+wallet.toLowerCase();
 const verified=ready&&verifiedContext===context;
 const sameNetwork=walletChain===net;
 const isAdmin=walletChecked&&verified&&sameNetwork&&!!wallet&&wallet.toLowerCase()===snap.owner.toLowerCase();
 const isPending=walletChecked&&verified&&sameNetwork&&!!wallet&&wallet.toLowerCase()===snap.pending.toLowerCase();
 const role=!wallet?'Khách truy cập':isAdmin?'Quản trị viên':!walletChecked||!verified||!sameNetwork?'Ví đã kết nối':'Người dùng';
 const invalidate=()=>{generation.current++;setReady(false);setVerifiedContext('');setEpoch(n=>n+1);};
 useEffect(()=>{
  if(!adminArea)return;
  if(isAdmin){hadAdmin.current=true;return;}
  if(hadAdmin.current&&walletChecked&&(!wallet||!sameNetwork||(verified&&!isAdmin)))window.location.replace('/app/');
 },[isAdmin,walletChecked,wallet,sameNetwork,verified]);
 const refresh=useCallback(async()=>{
  const ticket=++generation.current;
  if(!configs[net]){setReady(false);setSnap(blank);setVerifiedContext('');return;}
  const p=readProvider(net);
  try{
   const d=configs[net];const {token,sale}=contracts(net,p);
   const [tokenCode,saleCode]=await Promise.all([p.getCode(d.token),p.getCode(d.sale)]);
   if(tokenCode==='0x'||saleCode==='0x')throw Error('Hợp đồng không tồn tại trên mạng này.');
   if(String(await sale.token()).toLowerCase()!==d.token.toLowerCase())throw Error('Địa chỉ hợp đồng token không khớp.');
   const [supply,rate,raised,sold,inventory,owner,pending,paused,closed,cash,balance,eth]=await Promise.all([token.totalSupply(),sale.rate(),sale.weiRaised(),sale.tokensSold(),sale.availableTokens(),sale.owner(),sale.pendingOwner(),sale.paused(),sale.saleClosed(),p.getBalance(d.sale),wallet?token.balanceOf(wallet):0n,wallet?p.getBalance(wallet):0n]);
   if(ticket!==generation.current)return;
   setSnap({supply,rate,raised,sold,inventory,owner,pending,paused,closed,cash,balance,eth});setVerifiedContext(context);setReady(true);
  }catch(e){if(ticket===generation.current){setReady(false);setVerifiedContext('');setNotice(errorMessage(e));}}finally{p.destroy();}
 },[net,wallet,context]);
 useEffect(()=>{setReady(false);setVerifiedContext('');setSnap(blank);void refresh();const id=setInterval(()=>void refresh(),15000);return()=>{generation.current++;clearInterval(id);};},[refresh,epoch]);
 const syncWallet=useCallback(async(requestAccess=false)=>{
  const ticket=++walletRequest.current;
  generation.current++;setReady(false);setVerifiedContext('');setWalletChecked(false);setWalletChain('');
  const p=injected();
  if(!p){setWallet('');setWalletChecked(true);if(requestAccess)setNotice('Cài đặt MetaMask trước khi kết nối.');return;}
  try{
   const accounts=await p.request({method:requestAccess?'eth_requestAccounts':'eth_accounts'}) as string[];
   const id=String(BigInt(await p.request({method:'eth_chainId'}) as string));
   if(ticket!==walletRequest.current)return;
   const account=disconnected.current?'':accounts[0]||'';
   setWallet(account);setWalletChain(id);
   if(networks[id])setNet(id);else if(account)setNotice('Mạng ví không được hỗ trợ. Chọn Ganache hoặc Sepolia.');
  }catch(e){if(ticket===walletRequest.current){setWallet('');setNotice(errorMessage(e));}}
  finally{if(ticket===walletRequest.current){setWalletChecked(true);setEpoch(n=>n+1);}}
 },[]);
 useEffect(()=>{
  const p=injected();const update=()=>{void syncWallet();};
  void syncWallet();
  p?.on?.('accountsChanged',update);p?.on?.('chainChanged',update);p?.on?.('disconnect',update);
  return()=>{walletRequest.current++;p?.removeListener?.('accountsChanged',update);p?.removeListener?.('chainChanged',update);p?.removeListener?.('disconnect',update);};
 },[syncWallet]);
 async function connect(){disconnected.current=false;rememberDisconnect(false);await syncWallet(true);}
 function disconnect(){disconnected.current=true;rememberDisconnect(true);walletRequest.current++;invalidate();setWallet('');setWalletChain('');setWalletChecked(true);setAllow('');}
 async function switchNetwork(){try{const p=injected();if(!p)throw Error('Chưa cài MetaMask.');const provider=new BrowserProvider(p);const chainId='0x'+Number(net).toString(16);try{await provider.send('wallet_switchEthereumChain',[{chainId}]);}catch(e){const x=e as {code?:number;info?:{error?:{code?:number}}};if(x.code!==4902&&x.info?.error?.code!==4902)throw e;await provider.send('wallet_addEthereumChain',[{chainId,chainName:network.name,rpcUrls:[network.rpc],nativeCurrency:{name:'Test Ether',symbol:'ETH',decimals:18},...(network.explorer?{blockExplorerUrls:[network.explorer]}:{})}]);}}catch(e){setNotice(errorMessage(e));}}
 async function run(action:string,call:(c:ReturnType<typeof contracts>)=>Promise<ContractTransactionResponse>){
  if(txLock.current)return;txLock.current=true;setBusy(true);setNotice('');setHash('');setStatus('Kiểm tra giao dịch');
  let txHash='';
  const account=wallet,chain=net;
  try{
   const p=injected();if(!p||!account)throw Error('Kết nối ví trước khi giao dịch.');
   if(!verified||!walletChecked||!sameNetwork)throw Error('Chưa xác minh được ví và hợp đồng trên đúng mạng.');
   if(adminArea&&!isAdmin)throw Error('Bạn không có quyền quản trị.');
   const provider=new BrowserProvider(p);if(String((await provider.getNetwork()).chainId)!==chain)throw Error('Sai mạng. Chuyển mạng MetaMask trước.');
   const signer=await provider.getSigner();if((await signer.getAddress()).toLowerCase()!==account.toLowerCase())throw Error('Ví đã thay đổi, kết nối lại.');
   const connected=contracts(chain,signer);
   if(adminArea&&String(await connected.sale.owner()).toLowerCase()!==account.toLowerCase())throw Error('Quyền quản trị đã thay đổi.');
   setStatus('Chờ xác nhận MetaMask');const tx=await call(connected);txHash=tx.hash;setHash(txHash);setStatus('Đang chờ Blockchain xác nhận');
   const receipt=await tx.wait();if(receipt?.status!==1)throw Error('Giao dịch thất bại.');
   setStatus('Đã xác nhận');setTxs(old=>[{hash:txHash,action,status:'Thành công',account,network:chain},...old]);await refresh();
  }catch(e){setStatus('Không hoàn tất');setNotice(errorMessage(e));if(txHash)setTxs(old=>[{hash:txHash,action,status:'Cần kiểm tra trên trình khám phá',account,network:chain},...old]);}finally{txLock.current=false;setBusy(false);}
 }
 async function lookup(){try{if(!wallet)throw Error('Kết nối ví trước.');const p=readProvider(net);try{const {token}=contracts(net,p);const value=await token.allowance(address(owner||wallet),address(spender));setAllow(fmt(value)+' ISL');}finally{p.destroy();}}catch(e){setNotice(errorMessage(e));}}
 async function loadEvents(){if(!deployment)return;setEventsNotice('Đang đọc Blockchain…');const p=readProvider(net);try{const {sale}=contracts(net,p);const latest=await p.getBlockNumber();const start=Math.max(deployment.startBlock,latest-999);const logs=await sale.queryFilter(sale.filters.TokensPurchased(),start,latest);setEvents(logs.reverse().flatMap(l=>'args'in l?[{hash:l.transactionHash,buyer:String(l.args[0]),eth:fmt(l.args[1]),tokens:fmt(l.args[2]),block:l.blockNumber}]:[]));setEventsNotice('Hiển thị giao dịch mua trong tối đa 1.000 block gần nhất.');}catch(e){setEventsNotice(errorMessage(e));}finally{p.destroy();}}
 let quote='—';try{if(ready)quote=fmt(amount(eth)*snap.rate);}catch{/* invalid input */}
 const disabled=busy||!verified||!wallet||!walletChecked||!sameNetwork||(adminArea&&!isAdmin);
 const txLink=(h:string,n=net)=>networks[n]?.explorer?<a href={networks[n].explorer+'/tx/'+h} target="_blank" rel="noreferrer">{short(h)} ↗</a>:<code title={h}>{short(h)}</code>;
 const field=(label:string,value:string,set:(s:string)=>void,placeholder='')=><label>{label}<input value={value} onChange={e=>set(e.target.value)} placeholder={placeholder} autoComplete="off"/></label>;
 const button=(label:string,fn:()=>void,off=disabled)=><button className="primary" disabled={off} onClick={fn}>{label}</button>;
 const stat=(label:string,value:string,unit='')=><div className="stat"><span>{label}</span><strong>{verified?value:'—'} <small>{verified?unit:''}</small></strong></div>;
 return <div className={adminArea?"layout admin-layout":"layout"}><a className="skip" href="#main-content">Đến nội dung chính</a><aside><a className="brand" href="/"><img src="/logo.svg" width="38" height="38" alt=""/><div>TokenForge<small>{adminArea?"Trung tâm quản trị":"Không gian giao dịch"}</small></div></a><div className="navlabel">{adminArea?"ĐIỀU HÀNH HỆ THỐNG":"QUẢN LÝ TÀI SẢN"}</div><nav aria-label="Chức năng">{adminArea?<>{isAdmin&&<><a className="nav active" href="#admin-overview"><NavIcon index={0}/>Tổng quan quản trị</a><a className="nav" href="#admin-sale"><NavIcon index={6}/>Điều hành mở bán</a><a className="nav" href="#admin-assets"><NavIcon index={2}/>Quản lý tài sản</a><a className="nav" href="#admin-owner"><NavIcon index={4}/>Quyền quản trị</a></>}<a className="nav" href="/app/">← Về ứng dụng</a></>:<>{pages.map((p,i)=><button key={p} onClick={()=>{setPage(p);setNotice('');}} aria-current={page===p?"page":undefined} className={page===p?'nav active':'nav'}><NavIcon index={i}/>{p}</button>)}{isAdmin&&<a className="nav admin-entry" href="/admin/"><NavIcon index={6}/>Khu vực quản trị <span aria-hidden="true">↗</span></a>}</>}</nav><div className="asidefoot"><a href="/">← Về trang giới thiệu</a><small>TokenForge · Đồ án học tập</small></div></aside>
 <main id="main-content"><header><div><span className="eyebrow">{adminArea?"QUẢN TRỊ / TOKENFORGE":"ỨNG DỤNG / TOKENFORGE"}</span><h1>{page}</h1></div><div className="header-actions"><span className={isAdmin?"role-label elevated":"role-label"}>{role}</span><select aria-label="Mạng Blockchain" value={net} disabled={busy} onChange={e=>{invalidate();setNet(e.target.value);setEvents([]);setNotice('');setAllow('');}}>{Object.entries(networks).map(([id,n])=><option key={id} value={id}>{n.name}</option>)}</select><button onClick={switchNetwork} disabled={busy}>Đổi mạng ví</button><button className="primary" disabled={busy} onClick={wallet?disconnect:connect}>{wallet?short(wallet)+' · Ngắt':'Kết nối ví'}</button></div></header>
 <div className="banner"><span className="dot"/> Mạng thử nghiệm {network.name} <span className="banner-note">Không sử dụng tiền thật</span></div>
 {!deployment&&<div className="warning" role="alert">{net==='11155111'&&sepoliaConfigError?sepoliaConfigError:<>Chưa triển khai hợp đồng trên {network.name}. Các chức năng giao dịch sẽ khả dụng khi kết nối hợp đồng.</>}</div>}
 {notice&&<div role="alert" className="warning">{notice}<button aria-label="Đóng thông báo" onClick={()=>setNotice('')}>×</button></div>}
 {wallet&&walletChecked&&!sameNetwork&&<div className="warning" role="alert">Ví đang ở mạng khác. Chuyển sang {network.name} trước khi giao dịch.</div>}
 {status&&<div role="status" className="notice">{status} {hash&&txLink(hash)}</div>}
 {!adminArea&&isPending&&<section className="panel ownership-invite"><h2>Lời mời nhận quyền quản trị</h2><p>Ví hiện tại được chủ sở hữu đề xuất làm quản trị viên mới. Sau khi xác nhận giao dịch, bạn sẽ có quyền điều hành đợt mở bán.</p>{button('Chấp nhận quyền quản trị',()=>void run('Nhận quyền quản trị',async({sale})=>{if(String(await sale.pendingOwner()).toLowerCase()!==wallet.toLowerCase())throw Error('Lời mời đã thay đổi.');return sale.acceptOwnership();}))}</section>}
 {adminArea&&!isAdmin&&<section className="panel access-gate" aria-live="polite"><div className="gate-symbol"><NavIcon index={4}/></div><h2>{!walletChecked?'Đang kiểm tra ví':!wallet?'Kết nối ví quản trị':!sameNetwork?'Ví đang ở sai mạng':!deployment?'Chưa triển khai hợp đồng':!verified?'Chưa xác minh được quyền':'Bạn không có quyền quản trị'}</h2><p>{!walletChecked?'Hệ thống đang kiểm tra trạng thái MetaMask.':!wallet?'Kết nối ví chủ sở hữu hợp đồng mở bán để tiếp tục.':!sameNetwork?'Hãy chuyển MetaMask về mạng đang chọn.':!deployment?'Cần triển khai hợp đồng TokenSale trước khi sử dụng khu vực quản trị.':!verified?'Không thể xác nhận quyền từ Blockchain. Các chức năng quản trị đang bị khóa.':'Chỉ chủ sở hữu hợp đồng mở bán mới được phép điều hành hệ thống.'}</p><div className="quick">{walletChecked&&!wallet&&<button className="primary" onClick={connect}>Kết nối MetaMask</button>}{wallet&&!sameNetwork&&<button className="primary" onClick={switchNetwork}>Chuyển mạng ví</button>}<a className="link-button" href="/app/">Về ứng dụng giao dịch</a></div></section>}
 {page==='Tổng quan'&&<><section className="hero"><div className="hero-copy"><div className="eyebrow">TÀI SẢN SỐ / ISL</div><h2>Quản lý tài sản<br/>trên Ethereum.</h2><p>Theo dõi đợt phát hành, mua và chuyển token từ ví của bạn.</p><button className="primary" onClick={()=>setPage('Mua token')}>Mua token <span aria-hidden="true">→</span></button></div><div className="hero-wallet"><img src="/token.svg" alt="" width="76" height="76"/><div><span>Số dư của bạn</span><strong>{ready&&wallet?fmt(snap.balance):"—"} <small>ISL</small></strong><span>{wallet?short(wallet):"Kết nối ví để xem số dư"}</span></div></div></section><div className="stats">{stat('Tổng cung',fmt(snap.supply),'ISL')}{stat('Token còn mở bán',fmt(snap.inventory),'ISL')}{stat('ETH đã thu',fmt(snap.raised),'ETH')}{stat('Tỷ giá',snap.rate.toString(),'ISL/ETH')}</div><section className="panel"><h2>Tiến độ mở bán</h2><div className="progress"><div style={{width:ready&&snap.sold+snap.inventory>0n?Number(snap.sold*10000n/(snap.sold+snap.inventory))/100+'%':'0%'}}/></div><p>{ready?fmt(snap.sold)+' ISL đã bán':'Chưa có dữ liệu'} · {ready?(snap.closed?'Đã đóng':snap.paused?'Tạm dừng':'Đang mở'):'Chưa kết nối'}</p><p className="muted">Tổng cung cố định · 18 chữ số thập phân · ERC-20</p></section><section className="panel"><h2>Hợp đồng thông minh</h2><p>Hợp đồng token: <code>{deployment?.token||'Chưa triển khai'}</code></p><p>Hợp đồng mở bán: <code>{deployment?.sale||'Chưa triển khai'}</code></p></section></>}
 {page==='Mua token'&&<div className="columns"><section className="panel"><h2>Mua ISL</h2>{field('Bạn trả (ETH)',eth,setEth,'0.01')}<div className="quick">{['0.001','0.01','0.05','0.1'].map(v=><button key={v} onClick={()=>setEth(v)}>{v}</button>)}</div><div className="quote"><span>Bạn nhận dự kiến</span><strong>{quote} ISL</strong></div><p className="muted">Chưa bao gồm gas. Tỷ giá được kiểm tra lại tại hợp đồng.</p>{button('Mua token',()=>void run('Mua ISL',async({sale})=>{const value=amount(eth);const min=value*snap.rate;if(min>snap.inventory)throw Error('Không đủ token mở bán.');return sale.buyTokensWithMinimum(min,{value});}),disabled||snap.paused||snap.closed)}</section><section className="panel"><h2>Thông tin mở bán</h2>{stat('Tỷ giá',snap.rate.toString(),'ISL/ETH')}{stat('Tồn kho',fmt(snap.inventory),'ISL')}{stat('Số dư ETH của bạn',fmt(snap.eth),'ETH')}</section></div>}
 {page==='Ví của tôi'&&<section className="panel"><h2>Ví Web3</h2><p><code>{wallet||'Chưa kết nối'}</code></p><div className="stats">{stat('Số dư ISL',wallet?fmt(snap.balance):'—','ISL')}{stat('Số dư ETH',wallet?fmt(snap.eth):'—','ETH')}</div><div className="quick"><button disabled={!wallet} onClick={()=>void navigator.clipboard.writeText(wallet).catch(e=>setNotice(errorMessage(e)))}>Sao chép địa chỉ</button><button disabled={!deployment||!wallet} onClick={async()=>{try{const p=injected();if(!p||!deployment)throw Error('Chưa có ví hoặc hợp đồng');const provider=new BrowserProvider(p);if(String((await provider.getNetwork()).chainId)!==net)throw Error('Sai mạng');await p.request({method:'wallet_watchAsset',params:{type:'ERC20',options:{address:deployment.token,symbol:'ISL',decimals:18}}});}catch(e){setNotice(errorMessage(e));}}}>Thêm ISL vào MetaMask</button></div></section>}
 {page==='Chuyển token'&&<section className="panel narrow"><h2>Chuyển ISL trực tiếp</h2>{field('Địa chỉ nhận',to,setTo,'0x…')}{field('Số lượng ISL',qty,setQty)}<button onClick={()=>setQty(fmt(snap.balance))}>Sử dụng toàn bộ số dư</button>{button('Chuyển token',()=>void run('Chuyển ISL',({token})=>token.transfer(address(to),amount(qty,true))))}</section>}
 {page==='Ủy quyền'&&<div className="columns"><section className="panel"><h2>Quản lý hạn mức</h2>{field('Ví được ủy quyền',spender,setSpender,'0x…')}{field('Hạn mức ISL',qty,setQty)}<p className="muted">Khi thay đổi hạn mức đang tồn tại, nên thu hồi về 0 trước.</p>{button('Cấp quyền',()=>void run('Cấp quyền',async({token})=>{const s=address(spender),v=amount(qty,true);if(v>0n&&await token.allowance(wallet,s)>0n)throw Error('Thu hồi hạn mức cũ trước khi cấp mới.');return token.approve(s,v);} ))}{button('Thu hồi quyền',()=>void run('Thu hồi quyền',({token})=>token.approve(address(spender),0)))}{field('Chủ sở hữu (trống = ví của bạn)',owner,setOwner,'0x…')}<button onClick={lookup} disabled={disabled}>Kiểm tra hạn mức</button><p>{allow}</p></section><section className="panel"><h2>Chuyển theo ủy quyền</h2>{field('Ví chủ sở hữu',owner,setOwner,'0x…')}{field('Ví nhận',to,setTo,'0x…')}{field('Số lượng ISL',qty,setQty)}{button('Chuyển theo ủy quyền',()=>void run('Chuyển theo ủy quyền',({token})=>token.transferFrom(address(owner),address(to),amount(qty,true))))}</section></div>}
 {page==='Giao dịch'&&<><section className="panel"><h2>Giao dịch phiên hiện tại</h2><div className="tablewrap"><table><thead><tr><th>Thao tác</th><th>Ví</th><th>Mạng</th><th>Trạng thái</th><th>Mã giao dịch</th></tr></thead><tbody>{txs.filter(t=>wallet&&t.account.toLowerCase()===wallet.toLowerCase()&&t.network===net).map((t,i)=><tr key={i}><td>{t.action}</td><td>{short(t.account)}</td><td>{networks[t.network].name}</td><td>{t.status}</td><td>{txLink(t.hash,t.network)}</td></tr>)}</tbody></table></div>{!txs.some(t=>wallet&&t.account.toLowerCase()===wallet.toLowerCase()&&t.network===net)&&<p className="muted">Chưa có giao dịch trong phiên này.</p>}</section><section className="panel"><h2>Lịch sử mua trên Blockchain</h2><button disabled={!ready} onClick={loadEvents}>Tải sự kiện mua</button><p>{eventsNotice}</p><div className="tablewrap"><table><thead><tr><th>Ví</th><th>ETH</th><th>ISL</th><th>Khối</th><th>Mã giao dịch</th></tr></thead><tbody>{events.map((e,i)=><tr key={i}><td>{short(e.buyer)}</td><td>{e.eth}</td><td>{e.tokens}</td><td>{e.block}</td><td>{txLink(e.hash)}</td></tr>)}</tbody></table></div></section></>}
 {adminArea&&isAdmin&&<><section id="admin-overview" className="panel"><div className="admin-heading"><div><h2>Tổng quan điều hành</h2><p className="muted">Dữ liệu xác minh trực tiếp từ hợp đồng mở bán.</p></div><span className="role-label elevated">{snap.closed?'Đã đóng':snap.paused?'Tạm dừng':'Đang mở bán'}</span></div><p>Chủ sở hữu: <code>{snap.owner}</code></p><p>Ví chờ nhận quyền: <code>{snap.pending==='0x0000000000000000000000000000000000000000'?'Chưa có':snap.pending}</code></p></section><div className="stats">{stat('Token đã bán',fmt(snap.sold),'ISL')}{stat('Token còn lại',fmt(snap.inventory),'ISL')}{stat('ETH đã thu',fmt(snap.raised),'ETH')}{stat('ETH trong hợp đồng',fmt(snap.cash),'ETH')}</div><div className="columns"><section id="admin-sale" className="panel"><h2>Cấu hình mở bán</h2>{field('Tỷ giá mới (ISL / ETH)',rate,setRate)}{button('Cập nhật tỷ giá',()=>void run('Cập nhật tỷ giá',({sale})=>{if(!/^\d+$/.test(rate))throw Error('Tỷ giá phải là số nguyên');return sale.setRate(BigInt(rate));}),disabled||snap.closed)}{button(snap.paused?'Tiếp tục mở bán':'Tạm dừng',()=>void run('Thay đổi trạng thái mở bán',({sale})=>snap.paused?sale.unpause():sale.pause()),disabled||snap.closed)}<button className="danger" disabled={disabled||snap.closed} onClick={()=>{if(window.confirm('Đóng đợt mở bán vĩnh viễn?'))void run('Đóng mở bán',({sale})=>sale.closeSale());}}>Đóng mở bán vĩnh viễn</button></section><section id="admin-assets" className="panel"><h2>Quản lý tài sản</h2>{stat('ETH trong hợp đồng',fmt(snap.cash),'ETH')}{field('Số ISL bổ sung',inventory,setInventory)}{button('1. Cấp quyền nạp',()=>void run('Cấp quyền nạp',({token})=>token.approve(deployment!.sale,amount(inventory))),disabled||snap.closed)}{button('2. Nạp Token',()=>void run('Nạp token',({sale})=>sale.addInventory(amount(inventory))),disabled||snap.closed)}{button('Rút ETH',()=>{if(window.confirm('Rút toàn bộ ETH về ví chủ sở hữu?'))void run('Rút ETH',({sale})=>sale.withdrawETH());})}{button('Thu hồi token chưa bán',()=>void run('Thu hồi token tồn',({sale})=>sale.withdrawUnsoldTokens()),disabled||!snap.closed)}</section><section id="admin-owner" className="panel"><h2>Chuyển quyền quản trị</h2><p className="muted">Quyền chỉ chuyển sau khi ví mới chấp nhận lời mời từ ứng dụng giao dịch.</p>{field('Địa chỉ chủ sở hữu mới',newOwner,setNewOwner)}{button('Đề xuất chủ sở hữu mới',()=>void run('Chuyển quyền quản trị',({sale})=>sale.transferOwnership(address(newOwner))))}</section></div></>}
 <footer>TokenForge · Ứng dụng học tập ERC-20 · <a href="https://github.com/tranquynhchi2109/TokenForge">GitHub ↗</a></footer></main></div>
}
createRoot(document.getElementById('root')!).render(<React.StrictMode><App/></React.StrictMode>);
