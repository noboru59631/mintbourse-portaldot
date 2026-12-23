import { Interface, concat, getAddress, formatUnits, parseUnits } from './assets/ethers.min.js';
import { CHAIN, isTestnet } from './core.mjs';
import { tr } from './dex-i18n.mjs';

const $=id=>document.getElementById(id);
const E=window.ethereum;
const ZERO='0x0000000000000000000000000000000000000000';
const HASH=/^0x[0-9a-fA-F]{64}$/;
let lang='en', account=null, chain=null, artifacts=null, pool=null, direction=0, mode='swap', quote=null, review=null, busy=false;
let seq=0, poolRequest=0, status={key:'ready',detail:'',type:''}, history=[], recent=[];
try{lang=localStorage.getItem('mintbourse-lang')==='ja'?'ja':'en';history=JSON.parse(localStorage.getItem('mintbourse-dex-tx-v1')||'[]');recent=JSON.parse(localStorage.getItem('mintbourse-dex-pools-v1')||'[]');if(!Array.isArray(history))history=[];if(!Array.isArray(recent))recent=[];history=history.filter(h=>h&&HASH.test(h.hash));recent=recent.filter(p=>typeof p.address==='string'&&typeof p.label==='string')}catch{history=[];recent=[]}
const t=k=>tr(k,lang);
const fmt=n=>formatUnits(BigInt(n),18).replace(/\.0$/,'').replace(/(\.\d*?[1-9])0+$/,'$1');
const compact=n=>{const s=fmt(n);const [a,b]=s.split('.');return b&&b.length>8?(a==='0'&&/^0{8}/.test(b)?s:a+'.'+b.slice(0,8)+'…'):s};
const short=a=>a.slice(0,6)+'…'+a.slice(-4);
function fail(key){throw new Error('@'+key)}
function errorText(e){const s=String(e?.shortMessage||e?.message||e||'');return s.slice(0,500)}
function setStatus(key,detail='',type=''){status={key,detail,type};renderStatus()}
function renderStatus(){$('dexStatus').textContent=t(status.key)+(status.detail?'\n'+(status.detail.startsWith('@')?t(status.detail.slice(1)):status.detail):'');$('dexStatus').className='notice '+status.type}
function persist(){try{localStorage.setItem('mintbourse-dex-tx-v1',JSON.stringify(history.slice(0,100)));localStorage.setItem('mintbourse-dex-pools-v1',JSON.stringify(recent.slice(0,40)))}catch{}}
function addr(s){try{const a=getAddress(s.trim());if(a===ZERO)fail('badAddress');return a}catch{fail('badAddress')}}
function amount(s){try{if(!/^\d+(?:\.\d{1,18})?$/.test(s.trim()))fail('badAmount');const n=parseUnits(s.trim(),18);if(n<=0n||n>10n**30n)fail('badAmount');return n}catch{fail('badAmount')}}
function slippage(){const s=$('slip').value;if(!/^\d+(?:\.\d{1,2})?$/.test(s))fail('badSlip');const n=Math.round(Number(s)*100);if(n<0||n>500)fail('badSlip');return BigInt(n)}
const minimum=(n,bps)=>{const m=n*(10000n-bps)/10000n;return m>0n?m:1n};
const deadline=()=>BigInt(Math.floor(Date.now()/1000)+300);
async function w(method,params=[]){if(!E)fail('noWallet');return E.request({method,params})}
async function publicRpc(method,params=[]){
 const resp=await fetch(CHAIN.rpcUrls[0],{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({jsonrpc:'2.0',id:1,method,params}),signal:AbortSignal.timeout(12000)});
 if(!resp.ok)fail('rpcError');const data=await resp.json();if(data.error)throw Error(data.error.message||'RPC error');return data.result;
}
async function read(method,params=[]){
 if(E&&isTestnet(await w('eth_chainId').catch(()=>null)))return w(method,params);
 if(!isTestnet(await publicRpc('eth_chainId')))fail('wrongChain');
 return publicRpc(method,params);
}
async function loadArtifacts(){
 if(artifacts)return artifacts;
 const res=await Promise.all(['token','pool'].map(async name=>{const r=await fetch('assets/'+name+'.json');if(!r.ok)fail('rpcError');return r.json()}));
 artifacts={token:res[0],pool:res[1],ti:new Interface(res[0].abi),pi:new Interface(res[1].abi)};return artifacts;
}
async function identity(){
 const c=await w('eth_chainId');if(!isTestnet(c))fail('wrongChain');
 const a=await w('eth_accounts');if(!a.length)fail('noAccount');return addr(a[0]);
}
async function call(address,iface,name,args=[]){const result=await read('eth_call',[{to:address,data:iface.encodeFunctionData(name,args)},'latest']);return iface.decodeFunctionResult(name,result)}
async function exactCode(address,artifact,key){const code=await read('eth_getCode',[address,'latest']);if(String(code).toLowerCase()!==artifact.runtime.toLowerCase())fail(key)}
async function tokenInfo(address){
 const a=await loadArtifacts();await exactCode(address,a.token,'badToken');
 const [symbol,decimals]=await Promise.all([call(address,a.ti,'symbol'),call(address,a.ti,'decimals')]);if(decimals[0]!==18n)fail('badToken');return {address,symbol:symbol[0]};
}
async function getPool(address){
 const a=await loadArtifacts();await exactCode(address,a.pool,'badPool');
 const [x,y,c,fee]=await Promise.all([call(address,a.pi,'token0'),call(address,a.pi,'token1'),call(address,a.pi,'TESTNET_CHAIN_ID'),call(address,a.pi,'FEE_BPS')]);
 if(c[0]!==420420777n||fee[0]!==30n||x[0]===y[0])fail('badPool');
 const tokens=await Promise.all([tokenInfo(x[0]),tokenInfo(y[0])]);return {address,tokens,reserves:[0n,0n],total:0n,mine:0n,balances:[0n,0n],allow:[0n,0n]};
}
async function refreshData(p){
 const a=await loadArtifacts(),id=account,network=chain;
 const [r0,r1,total]=await Promise.all(['reserve0','reserve1','totalShares'].map(x=>call(p.address,a.pi,x)));
 p.reserves=[r0[0],r1[0]];p.total=total[0];p.mine=0n;p.balances=[0n,0n];p.allow=[0n,0n];
 if(id&&isTestnet(network)){
 const [mine,...v]=await Promise.all([call(p.address,a.pi,'shares',[id]),...p.tokens.map(tok=>call(tok.address,a.ti,'balanceOf',[id])),...p.tokens.map(tok=>call(tok.address,a.ti,'allowance',[id,p.address]))]);
 if(account===id&&isTestnet(chain)){p.mine=mine[0];p.balances=[v[0][0],v[1][0]];p.allow=[v[2][0],v[3][0]]}
 }
}
function renderWallet(){$('connectDex').textContent=account?(isTestnet(chain)?short(account):t('switch')):t('connect');$('network').textContent='Portaldot V3 Testnet · '+(isTestnet(chain)?'420420777':t('testNotice'))}
async function connect(){
 if(busy)return;try{
 const aa=await w('eth_requestAccounts');if(!aa.length)fail('noAccount');chain=await w('eth_chainId');
 if(!isTestnet(chain)){try{await w('wallet_switchEthereumChain',[{chainId:CHAIN.chainId}])}catch(e){if(e.code!==4902&&e?.data?.originalError?.code!==4902)throw e;await w('wallet_addEthereumChain',[CHAIN])}}
 account=await identity();chain=await w('eth_chainId');resetQuote();renderWallet();if(pool)await refreshData(pool);renderPool();setStatus('connected');
 }catch(e){setStatus('error',errorText(e),'error')}
}
function setLanguage(next){
 lang=next==='ja'?'ja':'en';document.documentElement.lang=lang;try{localStorage.setItem('mintbourse-lang',lang)}catch{}
 document.querySelectorAll('[data-t]').forEach(el=>el.textContent=t(el.dataset.t));
 $('en').setAttribute('aria-pressed',String(lang==='en'));$('ja').setAttribute('aria-pressed',String(lang==='ja'));
 renderWallet();renderStatus();renderPool();renderQuote();renderHistory();renderRecent();renderReview();renderKnown();
}
function renderKnown(){
 $('knownTokens').replaceChildren();let records=[];try{records=JSON.parse(localStorage.getItem('mintbourse-launch-v1')||'[]')}catch{}
 if(!Array.isArray(records))return;
 for(const r of records.filter(r=>r.status==='verified'&&r.address).slice(0,10)){
 const b=document.createElement('button');b.textContent=r.symbol+' · '+short(r.address);b.onclick=()=>{if(!$('tokenA').value)$('tokenA').value=r.address;else $('tokenB').value=r.address;cancelReview()};$('knownTokens').append(b);
 }
}
function renderRecent(){
 $('recentPools').replaceChildren();for(const r of recent.slice(0,8)){const b=document.createElement('button');b.textContent=r.label+' · '+short(r.address);b.onclick=()=>{$('poolAddress').value=r.address;openSelected()};$('recentPools').append(b)}
}
function renderPool(){
 $('emptyMarket').hidden=!!pool;$('market').hidden=!pool;$('sharePool').hidden=!pool;
 for(const m of ['swap','add','remove']){$(m+'Form').hidden=mode!==m;$('tab'+m[0].toUpperCase()+m.slice(1)).classList.toggle('selected',mode===m)}
 if(!pool){
 for(const id of ['reserveA','reserveB','poolPrice','myShares','totalShares','walletA','walletB','poolShort'])$(id).textContent='—';$('pairName').textContent='— / —';return;
 }
 const [a,b]=pool.tokens;
 $('pairName').textContent=a.symbol+' / '+b.symbol;$('poolShort').textContent=short(pool.address);
 $('reserveLabelA').textContent=a.symbol;$('reserveLabelB').textContent=b.symbol;
 $('walletALabel').textContent=t('walletA')+' · '+a.symbol;$('walletBLabel').textContent=t('walletB')+' · '+b.symbol;
 $('reserveA').textContent=compact(pool.reserves[0]);$('reserveB').textContent=compact(pool.reserves[1]);
 $('poolPrice').textContent=pool.reserves[0]>0n?compact(pool.reserves[1]*10n**18n/pool.reserves[0]):'—';
 $('totalShares').textContent=compact(pool.total);$('myShares').textContent=account&&isTestnet(chain)?compact(pool.mine):'—';
 $('walletA').textContent=account&&isTestnet(chain)?compact(pool.balances[0]):'—';$('walletB').textContent=account&&isTestnet(chain)?compact(pool.balances[1]):'—';
 $('inputSymbol').textContent=pool.tokens[direction].symbol;$('outputSymbol').textContent=pool.tokens[1-direction].symbol;
 $('inBalance').textContent=account&&isTestnet(chain)?t('wallet'+(direction===0?'A':'B'))+': '+compact(pool.balances[direction]):'—';
 $('labelA').textContent=a.symbol;$('labelB').textContent=b.symbol;
}
async function openSelected(){
 if(busy)return;const request=++poolRequest;resetQuote();setStatus('readPool');
 try{const p=await getPool(addr($('poolAddress').value));await refreshData(p);if(request!==poolRequest)return;
 pool=p;direction=0;$('poolAddress').value=p.address;recent=[{address:p.address,label:p.tokens.map(x=>x.symbol).join(' / ')},...recent.filter(x=>x.address.toLowerCase()!==p.address.toLowerCase())];persist();renderRecent();renderPool();renderQuote();setStatus('poolLoaded',p.total===0n?'@initial':'');
 }catch(e){if(request===poolRequest){pool=null;renderPool();setStatus('error',errorText(e),'error')}}
}
function resetQuote(){seq++;quote=null;cancelReview();renderQuote()}
function chooseMode(m){if(busy)return;mode=m;resetQuote();renderPool()}
$('tabSwap').onclick=()=>chooseMode('swap');$('tabAdd').onclick=()=>chooseMode('add');$('tabRemove').onclick=()=>chooseMode('remove');
$('reverse').onclick=()=>{if(!busy){direction=1-direction;resetQuote();renderPool()}};
$('maxIn').onclick=()=>{if(pool){$('amountIn').value=fmt(pool.balances[direction]);resetQuote()}};
$('maxShares').onclick=()=>{if(pool){$('removeShares').value=fmt(pool.mine);resetQuote()}};
for(const id of ['amountIn','addA','addB','removeShares','slip'])$(id).addEventListener('input',resetQuote);
for(const id of ['tokenA','tokenB'])$(id).addEventListener('input',cancelReview);
$('poolAddress').addEventListener('input',()=>{poolRequest++;resetQuote()});
function qSummary(q){
 const [a,b]=q.symbols;
 if(q.mode==='swap')return t('pay')+': '+fmt(q.args[1])+' '+q.symbols[q.dir]+'\n'+t('receive')+': '+fmt(q.out)+' '+q.symbols[1-q.dir]+'\n'+t('minimum')+': '+fmt(q.args[2])+' '+q.symbols[1-q.dir]+'\n'+t('priceImpact')+': '+q.impact+'%';
 if(q.mode==='add')return t('deposit')+': '+fmt(q.actual[0])+' '+a+' + '+fmt(q.actual[1])+' '+b+'\n'+t('minted')+': '+fmt(q.out)+'\n'+t('minimumShares')+': '+fmt(q.args[2]);
 return t('shares')+': '+fmt(q.args[0])+'\n'+t('withdraw')+': '+fmt(q.actual[0])+' '+a+' + '+fmt(q.actual[1])+' '+b+'\n'+t('minimum')+': '+fmt(q.args[1])+' '+a+' + '+fmt(q.args[2])+' '+b;
}
async function calculate(){
 if(!pool)fail('noPool');const p=pool,id=account,localMode=mode,dir=direction,s=slippage(),a=await loadArtifacts();
 await refreshData(p);const q={mode:localMode,dir,pool:p.address,at:Date.now(),account:id,symbols:p.tokens.map(x=>x.symbol),required:[0n,0n],actual:[],out:0n};
 if(localMode==='swap'){
 const n=amount($('amountIn').value),out=(await call(p.address,a.pi,'quoteSwap',[p.tokens[dir].address,n]))[0];
 const effective=n*9970n/10000n;const ideal=p.reserves[dir]>0n?effective*p.reserves[1-dir]/p.reserves[dir]:0n;
 q.impact=ideal>out?String(Number((ideal-out)*10000n/ideal)/100):'0';q.out=out;q.required[dir]=n;q.method='swap';q.args=[p.tokens[dir].address,n,minimum(out,s)];
 }else if(localMode==='add'){
 const x=amount($('addA').value),y=amount($('addB').value),[a0,a1,m]=await call(p.address,a.pi,'quoteAdd',[x,y]);
 q.actual=[a0,a1];q.required=[x,y];q.out=m;q.method='addLiquidity';q.args=[x,y,minimum(m,s)];
 }else{
 const n=amount($('removeShares').value),[a0,a1]=await call(p.address,a.pi,'quoteRemove',[n]);
 q.actual=[a0,a1];q.method='removeLiquidity';q.args=[n,minimum(a0,s),minimum(a1,s)];
 }
 return q;
}
async function getQuote(){
 if(busy)return;const i=++seq;quote=null;cancelReview();renderQuote();
 try{const q=await calculate();if(i!==seq||!pool||q.pool!==pool.address||q.mode!==mode||q.dir!==direction)return;quote=q;renderPool();renderQuote();setStatus('quoteReady')}catch(e){if(i===seq)setStatus('error',errorText(e),'error')}
}
function haveFunds(q){return q.mode==='remove'?pool.mine>=q.args[0]:q.required.every((n,i)=>pool.balances[i]>=n)}
function haveApproval(q){return q.required.every((n,i)=>pool.allow[i]>=n)}
function renderQuote(){
 $('quoteOut').textContent=quote?.mode==='swap'?compact(quote.out):'—';$('approvalActions').replaceChildren();
 $('quoteBox').textContent=quote?qSummary(quote):t('quoteHelp');$('reviewTrade').disabled=busy||!quote||!pool||!account||!isTestnet(chain)||!haveFunds(quote)||!haveApproval(quote);
 if(!pool||!account||!isTestnet(chain))return;
 if(quote&&!haveFunds(quote)){const p=document.createElement('p');p.className='small muted';p.textContent=t('balanceLow');$('approvalActions').append(p)}
 for(let i=0;i<2;i++){
 const n=quote?.required[i]||0n,allow=pool.allow[i];if(n>allow){
 const b=document.createElement('button');b.className='secondary';b.textContent=t('approve')+' · '+pool.tokens[i].symbol+' '+fmt(n);b.disabled=busy;b.onclick=()=>reviewApproval(i,n);$('approvalActions').append(b)}
 if(allow>0n){const b=document.createElement('button');b.className='text-btn';b.textContent=t('revoke')+' · '+pool.tokens[i].symbol+' ('+compact(allow)+')';b.disabled=busy;b.onclick=()=>reviewApproval(i,0n);$('approvalActions').append(b)}
 }
}
function cancelReview(){review=null;$('dexConsent').checked=false;renderReview()}
function renderReview(){
 $('confirmPanel').hidden=!review;$('signDex').disabled=busy||!review||!$('dexConsent').checked;
 if(review){$('reviewDetails').textContent=t(review.label)+'\n'+review.describe()+'\n'+t('sender')+': '+review.from+'\n'+t('contract')+': '+(review.tx.to||t('createPool'))+'\n'+t('noValue')+'\n'+t('expires');$('dexGas').textContent=fmt(review.fee)+' tPOTv3'}
}
async function estimate(tx){
 const gas=BigInt(await w('eth_estimateGas',[tx]));const [price,balance]=await Promise.all([w('eth_gasPrice'),w('eth_getBalance',[tx.from,'latest'])]);
 const fee=gas*BigInt(price);if(BigInt(balance)<fee)fail('gasLow');return fee;
}
async function prepare(label,tx,describe,extra={}){
 cancelReview();const from=await identity();if(from!==tx.from)fail('expired');
 const fee=await estimate(tx);if(await identity()!==from)fail('expired');
 review={label,tx,describe,from,fee,at:Date.now(),...extra};renderReview();$('confirmPanel').scrollIntoView({block:'nearest'});setStatus('reviewed');
}
async function reviewCreate(){
 if(busy)return;busy=true;renderQuote();cancelReview();
 try{const from=await identity(),a=await loadArtifacts(),x=addr($('tokenA').value),y=addr($('tokenB').value);if(x===y)fail('sameToken');
 const [ta,tb]=await Promise.all([tokenInfo(x),tokenInfo(y)]);
 const tx={from,data:concat([a.pool.bytecode,a.pi.encodeDeploy([x,y])]),value:'0x0'};
 await prepare('createPool',tx,()=>ta.symbol+' / '+tb.symbol+'\n'+x+'\n'+y,{kind:'deploy',pair:[x,y]});
 }catch(e){setStatus('error',errorText(e),'error')}finally{busy=false;renderReview();renderQuote()}
}
async function reviewApproval(i,n){
 if(busy||!pool)return;busy=true;renderQuote();cancelReview();
 try{const from=await identity(),a=await loadArtifacts(),p=pool,tok=p.tokens[i];await exactCode(p.address,a.pool,'badPool');await exactCode(tok.address,a.token,'badToken');
 const tx={from,to:tok.address,data:a.ti.encodeFunctionData('approve',[p.address,n]),value:'0x0'};
 await prepare(n===0n?'revocation':'approval',tx,()=>t('spender')+': '+p.address+'\n'+t('amount')+': '+fmt(n)+' '+tok.symbol,{kind:'approval',event:'Approval',expected:[from,p.address,n.toString()]});
 }catch(e){setStatus('error',errorText(e),'error')}finally{busy=false;renderReview();renderQuote()}
}
async function reviewTrade(){
 if(busy||!quote||!pool)return;busy=true;renderQuote();cancelReview();
 try{const from=await identity();if(Date.now()-quote.at>60000||quote.account!==from)fail('reviewRequired');
 const a=await loadArtifacts(),p=pool,q=quote;await exactCode(p.address,a.pool,'badPool');await refreshData(p);
 if(!haveFunds(q))fail('balanceLow');if(!haveApproval(q))fail('needApprove');
 const tx={from,to:p.address,data:a.pi.encodeFunctionData(q.method,[...q.args,deadline()]),value:'0x0'};
 const event=q.mode==='swap'?'Swap':q.mode==='add'?'LiquidityAdded':'LiquidityRemoved';
 await prepare(q.mode,tx,()=>qSummary(q),{kind:'trade',event});
 }catch(e){setStatus('error',errorText(e),'error')}finally{busy=false;renderReview();renderQuote()}
}
async function verifyRecord(r){
 try{
 const receipt=await read('eth_getTransactionReceipt',[r.hash]);if(!receipt){r.state='pending';return}
 if(BigInt(receipt.status||0)!==1n){r.state='failed';return}
 const tx=await read('eth_getTransactionByHash',[r.hash]);if(!tx||tx.from.toLowerCase()!==r.from.toLowerCase()||String(tx.input||tx.data).toLowerCase()!==r.data.toLowerCase()||(tx.to||'').toLowerCase()!==(r.to||'').toLowerCase()||BigInt(tx.value||0)!==0n){r.state='mismatch';return}
 if(r.kind==='deploy'){
 const p=await getPool(addr(receipt.contractAddress));if(p.tokens[0].address!==r.pair[0]||p.tokens[1].address!==r.pair[1]){r.state='mismatch';return}
 r.pool=p.address;
 }else{
 const a=await loadArtifacts(),iface=r.kind==='approval'?a.ti:a.pi;
 const ok=(receipt.logs||[]).some(log=>{try{if(log.address.toLowerCase()!==r.to.toLowerCase())return false;const parsed=iface.parseLog(log);if(parsed?.name!==r.event||String(parsed.args[0]).toLowerCase()!==r.from.toLowerCase())return false;if(r.kind==='approval')return String(parsed.args[1]).toLowerCase()===r.expected[1].toLowerCase()&&String(parsed.args[2])===r.expected[2];return true}catch{return false}});
 if(!ok){r.state='eventMismatch';return}
 }
 r.state='verified';r.block=String(BigInt(receipt.blockNumber));
 }catch{r.state='pending'}
}
async function sign(){
 if(!review||!$('dexConsent').checked||busy)return;const r=review;busy=true;renderReview();renderQuote();
 try{
 if(Date.now()-r.at>180000||await identity()!==r.from)fail('expired');
 await estimate(r.tx);
 if(review!==r||await identity()!==r.from||!$('dexConsent').checked)fail('expired');
 // Only this explicit button sends a transaction; all other calls are reads or wallet setup.
 const hash=await w('eth_sendTransaction',[r.tx]);if(!HASH.test(hash))throw Error('Unexpected transaction hash');
 const item={hash,from:r.from,to:r.tx.to||'',data:r.tx.data,label:r.label,kind:r.kind,pair:r.pair,event:r.event,expected:r.expected,state:'pending',at:Date.now()};
 history.unshift(item);persist();cancelReview();renderHistory();setStatus('submitted',hash);
 await verifyRecord(item);persist();renderHistory();
 if(item.state==='verified'&&item.pool){$('poolAddress').value=item.pool;busy=false;await openSelected();busy=true;setStatus('created',item.pool)}
 else{setStatus(item.state,hash,item.state==='verified'?'good':item.state==='failed'?'error':'');if(pool){await refreshData(pool).catch(()=>{});renderPool()}}
 }catch(e){setStatus('error',errorText(e),'error')}finally{cancelReview();quote=null;busy=false;renderReview();renderQuote()}
}
function renderHistory(){
 const el=$('txs');el.replaceChildren();if(!history.length){el.textContent=t('nothing');return}
 for(const r of history.slice(0,25)){
 const row=document.createElement('div');row.className='tx-row';const title=document.createElement('strong');title.textContent=t(r.label)+' · '+t(r.state);row.append(title);
 const hash=document.createElement('p');hash.className='small muted';hash.textContent=r.hash;row.append(hash);
 if(r.pool){const b=document.createElement('button');b.className='text-btn';b.textContent=t('openPool')+' · '+short(r.pool);b.onclick=()=>{if(!busy){$('poolAddress').value=r.pool;openSelected()}};row.append(b)}
 const copy=document.createElement('button');copy.className='text-btn';copy.textContent=t('copy');copy.onclick=()=>navigator.clipboard.writeText(r.hash).catch(()=>setStatus('copyError'));row.append(copy);el.append(row);
 }
}
$('en').onclick=()=>setLanguage('en');$('ja').onclick=()=>setLanguage('ja');$('connectDex').onclick=connect;$('loadPool').onclick=openSelected;$('poolCreate').onclick=reviewCreate;$('getQuote').onclick=getQuote;$('reviewTrade').onclick=reviewTrade;$('cancelReview').onclick=cancelReview;$('dexConsent').onchange=renderReview;$('signDex').onclick=sign;
$('refreshPool').onclick=async()=>{if(!pool||busy)return;resetQuote();try{await refreshData(pool);renderPool();renderQuote();setStatus('poolLoaded')}catch(e){setStatus('error',errorText(e),'error')}};
$('sharePool').onclick=async()=>{if(!pool)return;try{const url=new URL(location.href);url.hash='';url.search='';url.searchParams.set('pool',pool.address);await navigator.clipboard.writeText(url.href);setStatus('copied')}catch{setStatus('copyError')}};
$('checkTx').onclick=async()=>{if(busy)return;busy=true;try{for(const r of history.filter(x=>x.state==='pending').slice(0,10))await verifyRecord(r);persist();renderHistory();if(pool)await refreshData(pool);renderPool()}catch(e){setStatus('error',errorText(e),'error')}finally{busy=false;renderQuote()}};
async function walletChanged(){cancelReview();resetQuote();try{chain=await w('eth_chainId');const a=await w('eth_accounts');account=a.length?addr(a[0]):null;renderWallet();if(pool){await refreshData(pool);renderPool()}}catch{}renderQuote()}
E?.on?.('accountsChanged',walletChanged);E?.on?.('chainChanged',walletChanged);
setLanguage(lang);
await walletChanged();
const shared=new URL(location.href).searchParams.get('pool');if(shared){$('poolAddress').value=shared;await openSelected()}
