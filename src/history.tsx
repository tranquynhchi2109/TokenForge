import {useEffect,useRef,useState} from 'react';
import {Interface,id,zeroPadValue,type Log} from 'ethers';
import {configs,networks,readProvider,fmt,short,errorMessage} from './chain';

const tokenEvents=new Interface(['event Transfer(address indexed from,address indexed to,uint256 value)','event Approval(address indexed owner,address indexed spender,uint256 value)']);
const saleEvents=new Interface(['event TokensPurchased(address indexed buyer,uint256 ethAmount,uint256 tokenAmount)','event RateUpdated(uint256 oldRate,uint256 newRate)','event ETHWithdrawn(address indexed recipient,uint256 amount)','event InventoryAdded(address indexed sender,uint256 amount)','event UnsoldTokensWithdrawn(address indexed recipient,uint256 amount)','event SaleClosed()','event Paused(address account)','event Unpaused(address account)','event OwnershipTransferStarted(address indexed previousOwner,address indexed newOwner)','event OwnershipTransferred(address indexed previousOwner,address indexed newOwner)']);
const purchaseTopic=id('TokensPurchased(address,uint256,uint256)');
const transferTopic=id('Transfer(address,address,uint256)');
const approvalTopic=id('Approval(address,address,uint256)');
const adminTopics=['RateUpdated(uint256,uint256)','ETHWithdrawn(address,uint256)','InventoryAdded(address,uint256)','UnsoldTokensWithdrawn(address,uint256)','SaleClosed()','Paused(address)','Unpaused(address)','OwnershipTransferStarted(address,address)','OwnershipTransferred(address,address)'].map(x=>id(x));
type Entry={key:string;hash:string;block:number;index:number;kind:string;detail:string;party:string};
function describe(log:Log,isToken:boolean):Entry|null{
 const parsed=(isToken?tokenEvents:saleEvents).parseLog(log);
 if(!parsed)return null;
 const a=parsed.args;const amount=(v:bigint,unit:string)=>fmt(v)+' '+unit;
 let kind='',detail='',party='—';
 switch(parsed.name){
 case 'Transfer':kind='Chuyển token';party=short(a[0])+' → '+short(a[1]);detail=amount(a[2],'ISL');break;
 case 'Approval':kind='Cập nhật ủy quyền';party=short(a[0])+' → '+short(a[1]);detail=amount(a[2],'ISL');break;
 case 'TokensPurchased':kind='Mua token';party=short(a[0]);detail=amount(a[1],'ETH')+' → '+amount(a[2],'ISL');break;
 case 'RateUpdated':kind='Đổi tỷ giá';detail=String(a[0])+' → '+String(a[1])+' ISL/ETH';break;
 case 'ETHWithdrawn':kind='Rút ETH';party=short(a[0]);detail=amount(a[1],'ETH');break;
 case 'InventoryAdded':kind='Nạp kho';party=short(a[0]);detail=amount(a[1],'ISL');break;
 case 'UnsoldTokensWithdrawn':kind='Thu hồi tồn kho';party=short(a[0]);detail=amount(a[1],'ISL');break;
 case 'SaleClosed':kind='Đóng mở bán';detail='Vĩnh viễn';break;
 case 'Paused':kind='Tạm dừng';party=short(a[0]);break;
 case 'Unpaused':kind='Tiếp tục mở bán';party=short(a[0]);break;
 case 'OwnershipTransferStarted':kind='Đề xuất chủ sở hữu';party=short(a[0])+' → '+short(a[1]);break;
 case 'OwnershipTransferred':kind='Chuyển quyền sở hữu';party=short(a[0])+' → '+short(a[1]);break;
 default:return null;
 }
 return {key:log.transactionHash+':'+log.index,hash:log.transactionHash,block:log.blockNumber,index:log.index,kind,detail,party};
}
export function ChainHistory({network,wallet,admin=false}:{network:string;wallet:string;admin?:boolean}){
 const [mode,setMode]=useState<'personal'|'public'>(wallet?'personal':'public');
 const [rows,setRows]=useState<Entry[]>([]),[range,setRange]=useState(''),[filter,setFilter]=useState(''),[busy,setBusy]=useState(false),[error,setError]=useState(''),[next,setNext]=useState<number|null>(null),[jump,setJump]=useState('');
 const request=useRef(0),lock=useRef(false),deployment=configs[network];
 useEffect(()=>()=>{request.current++;lock.current=false;},[]);
 async function load(older=false,target?:number){
  if(!deployment||lock.current)return;
  if(!admin&&mode==='personal'&&!wallet){setError('Kết nối ví để đọc lịch sử cá nhân.');return;}
  const ticket=++request.current;lock.current=true;setBusy(true);setError('');
  const p=readProvider(network);
  try{
   const latest=await p.getBlockNumber();
   // Sale deployment block is a reliable lower bound for sale logs only.
   const floor=admin||mode==='public'?deployment.startBlock:0;
   const to=Math.min(latest,target??(older?(next??latest):latest));
   if(to<floor)throw Error('Khối nằm trước thời điểm triển khai hợp đồng mở bán.');
   const from=Math.max(floor,to-999);
   const logs:Log[]=[];
   // Small windows keep requests compatible with public RPC log limits.
   for(let start=from;start<=to;start+=250){
    if(ticket!==request.current)return;
    const bounds={fromBlock:start,toBlock:Math.min(to,start+249)};
    if(admin){logs.push(...await p.getLogs({...bounds,address:deployment.sale,topics:[adminTopics]}));}
    else if(mode==='public'){logs.push(...await p.getLogs({...bounds,address:deployment.sale,topics:[purchaseTopic]}));}
    else{
     const topic=zeroPadValue(wallet,32);
     const results=await Promise.all([
      p.getLogs({...bounds,address:deployment.token,topics:[[transferTopic,approvalTopic],topic]}),
      p.getLogs({...bounds,address:deployment.token,topics:[[transferTopic,approvalTopic],null,topic]}),
      p.getLogs({...bounds,address:deployment.sale,topics:[purchaseTopic,topic]})
     ]);logs.push(...results.flat());
    }
   }
   if(ticket!==request.current)return;
   const mapped=logs.flatMap(l=>{const e=describe(l,l.address.toLowerCase()===deployment.token.toLowerCase());return e?[e]:[];});
   setRows(old=>Array.from(new Map((older?[...old,...mapped]:mapped).map(e=>[e.key,e])).values()).sort((a,b)=>b.block-a.block||b.index-a.index));
   setRange(old=>older?old.split(' – ')[0]+' – '+String(from):String(to)+' – '+String(from));setNext(from>floor?from-1:null);
  }catch(e){if(ticket===request.current)setError(errorMessage(e));}
  finally{p.destroy();if(ticket===request.current){lock.current=false;setBusy(false);}}
 }
 function changeMode(value:'personal'|'public'){request.current++;lock.current=false;setBusy(false);setMode(value);setRows([]);setNext(null);setRange('');setFilter('');setError('');}
 const kinds=Array.from(new Set(rows.map(e=>e.kind)));
 const visible=rows.filter(e=>!filter||e.kind===filter);
 const explorer=networks[network].explorer;
 return <section id={admin?'admin-history':'chain-history'} className="panel history-panel">
  <div className="admin-heading"><div><h2>{admin?'Nhật ký quản trị trên Blockchain':'Lịch sử giao dịch trên Blockchain'}</h2><p className="muted">Đọc sự kiện trực tiếp từ hợp đồng, không phụ thuộc phiên trình duyệt.</p></div></div>
  {!admin&&<div className="quick"><button aria-pressed={mode==='personal'} disabled={!wallet||busy} onClick={()=>changeMode('personal')}>Ví của tôi</button><button aria-pressed={mode==='public'} disabled={busy} onClick={()=>changeMode('public')}>Mua token công khai</button></div>}
  <div className="history-toolbar"><button className="primary" disabled={busy||!deployment} onClick={()=>void load()}>{busy?'Đang đọc…':'Tải khối mới nhất'}</button><label>Đến khối<input inputMode="numeric" value={jump} onChange={e=>setJump(e.target.value)} placeholder="Số khối"/></label><button disabled={busy||!deployment||!/^\d+$/.test(jump)||!Number.isSafeInteger(Number(jump))} onClick={()=>void load(false,Number(jump))}>Tra cứu</button><label>Loại sự kiện<select value={filter} onChange={e=>setFilter(e.target.value)}><option value="">Tất cả</option>{kinds.map(k=><option key={k}>{k}</option>)}</select></label></div>
  {error&&<p className="warning" role="alert">{error} Hãy thử lại hoặc chọn khối khác.</p>}
  <p className="muted" aria-live="polite">{range?'Đã đọc từ khối (mới → cũ): '+range+' · '+rows.length+' sự kiện.':'Mỗi lần đọc tối đa 1.000 khối, chia thành các truy vấn nhỏ.'}</p>
  <div className="tablewrap"><table><thead><tr><th>Hoạt động</th><th>Địa chỉ liên quan</th><th>Chi tiết</th><th>Khối</th><th>Mã giao dịch</th></tr></thead><tbody>{visible.map(e=><tr key={e.key}><td>{e.kind}</td><td>{e.party}</td><td>{e.detail||'—'}</td><td>{e.block}</td><td>{explorer?<a href={explorer+'/tx/'+e.hash} target="_blank" rel="noreferrer">{short(e.hash)} ↗</a>:<code title={e.hash}>{short(e.hash)}</code>}</td></tr>)}</tbody></table></div>
  {!visible.length&&<p className="muted">{range?'Không tìm thấy sự kiện phù hợp trong phạm vi đã đọc.':'Chưa tải dữ liệu.'}</p>}
  <div className="quick"><button disabled={busy||next===null} onClick={()=>void load(true)}>Tải thêm khối cũ</button>{deployment&&<button disabled={busy} onClick={()=>{setJump(String(deployment.startBlock));void load(false,Math.max(deployment.startBlock,0)+999);}}>Đọc từ vùng triển khai mở bán</button>}</div>
  <p className="muted">{admin?'Một số sự kiện không ghi địa chỉ người thực hiện; xem giao dịch để đối chiếu. Nhật ký không bao gồm giao dịch thất bại.':'Một giao dịch mua có thể sinh cả sự kiện mua và chuyển token. Transfer không tự xác định người gửi giao dịch ủy quyền. Chỉ hiển thị các sự kiện trong phạm vi đã đọc, không phải toàn bộ giao dịch ETH của ví.'}</p>
 </section>;
}
