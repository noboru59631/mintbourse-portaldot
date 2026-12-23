import { Interface, concat, getAddress, formatUnits } from './assets/ethers.min.js';
import { CHAIN, validate, parseCommand, isTestnet } from './core.mjs';
import { translate, UIError } from './i18n.mjs';
const $ = id => document.getElementById(id);
const wallet = () => window.ethereum;
const HASH = /^0x[0-9a-fA-F]{64}$/;
const ADDRESS = /^0x[0-9a-fA-F]{40}$/;
const STORAGE = 'mintbourse-launch-v1';
let lang = 'en', records = [];
let account = null, chain = null, review = null, busy = false, artifact = null, iface = null;
let rpcState = 'rpcChecking', rpcBlock = null, balance = null, balanceState = 'unverified';
let notice = {key:'intro',type:'', values:{}};
const statuses = ['pending','unknownReceipt','failed','addressMissing','txMismatch','dataMismatch','codeMismatch','metadataMismatch','mintMismatch','verified','verifyDeferred'];
try {
 lang = localStorage.getItem('mintbourse-lang') === 'ja' ? 'ja' : 'en';
 // Migrate only browser-local records from the previous prototype.
 records = JSON.parse(localStorage.getItem(STORAGE) || localStorage.getItem('noboru-studio-v1') || '[]');
 if (!Array.isArray(records)) records = [];
 records = records.filter(r => r && HASH.test(r.hash) && ADDRESS.test(r.account) && typeof r.name === 'string' && typeof r.symbol === 'string' && /^\d{1,13}$/.test(r.supply));
 for (const r of records) {
   if (!statuses.includes(r.status)) {
     r.status = statuses.find(key => translate(key,'ja') === r.status) || 'verifyDeferred';
     // Older verified records must be checked against the new mint-event rule.
     if(r.status==='verified')r.status='verifyDeferred';
   }
 }
} catch { records = []; }
const locale = () => lang === 'ja' ? 'ja-JP' : 'en-US';
const t = (key,values={}) => translate(key,lang,values);
const fmt = n => BigInt(n).toLocaleString(locale());
function pot(n) {
 const [whole,frac=''] = formatUnits(n,18).split('.');
 return fmt(whole)+(frac && /[1-9]/.test(frac) ? '.'+frac.replace(/0+$/,'') : '')+' tPOTv3';
}
function errorText(e) {
 if (e instanceof UIError) return t(e.key,e.values);
 return t('providerError',{details:String(e?.shortMessage || e?.message || e || t('errorGeneric')).slice(0,300)});
}
function renderNotice() {
 $('notice').textContent = notice.error ? (notice.key==='deployError' ? t('deployError',{error:errorText(notice.error)}) : errorText(notice.error)) : t(notice.key,typeof notice.values==='function'?notice.values():notice.values);
 $('notice').className = 'notice '+notice.type;
}
function message(key,type='',values={}) { notice={key,type,values}; renderNotice(); if(type==='error')$('notice').scrollIntoView({block:'nearest'}); }
function showError(error,deploy=false) { notice={key:deploy?'deployError':'providerError',type:'error',error};renderNotice();$('notice').scrollIntoView({block:'nearest'}); }
function save() { try { localStorage.setItem(STORAGE,JSON.stringify(records)); } catch {message('storageFailure','error');} }
function renderWallet() {
 $('connect').textContent=account?(isTestnet(chain)?account.slice(0,6)+'…'+account.slice(-4):t('switchChain')):t('connect');
 $('recipient').textContent=account||t('disconnected');
 $('walletBalance').textContent=balance===null?t(balanceState):pot(balance);
}
function renderRpc() {
 $('rpc-dot').className=rpcState==='rpcReady'?'ok':rpcState==='rpcUnknown'?'bad':'';
 $('rpc-label').textContent=t(rpcState,rpcBlock===null?{}:{block:fmt(rpcBlock)});
}
let balanceSeq=0;
async function refreshBalance() {
 const seq=++balanceSeq, a=account;
 balance=null;balanceState='unverified';renderWallet();
 if(!a||!isTestnet(chain))return;
 try { const b=BigInt(await w('eth_getBalance',[a,'latest']));if(seq===balanceSeq&&a===account&&isTestnet(chain)){balance=b;renderWallet();} }
 catch {if(seq===balanceSeq){balanceState='balanceFailure';renderWallet();}}
}
function renderReview() {
 $('review').hidden=!review;
 $('deploy').disabled=!review||!$('consent').checked||busy;
 $('estimate').textContent=review?t('estimateAmount',{amount:pot(review.fee)}):t('unverified');
 if(review)$('reviewText').textContent=t('reviewText',{name:review.form.name,symbol:review.form.symbol,supply:fmt(review.form.supply),sender:review.sender});
}
function clearReview(){review=null;$('consent').checked=false;renderReview();}
function renderPreview(){
 const name=$('name').value.trim(),symbol=$('symbol').value.trim().toUpperCase(),supply=$('supply').value.trim();
 $('prevName').textContent=name||t('tokenName');$('prevSymbol').textContent=symbol||'SYMBOL';$('initial').textContent=(symbol||name||'M').slice(0,1);$('prevSupplySymbol').textContent=symbol||'TOKEN';
 try{$('prevSupply').textContent=/^\d{1,16}$/.test(supply.replaceAll(',',''))?fmt(supply.replaceAll(',','')):'—'}catch{$('prevSupply').textContent='—'}
}
function applyLanguage(next){
 lang=next==='ja'?'ja':'en';document.documentElement.lang=lang;
 try{localStorage.setItem('mintbourse-lang',lang)}catch{}
 for(const node of document.querySelectorAll('[data-i18n]'))node.textContent=t(node.dataset.i18n);
 for(const node of document.querySelectorAll('[data-i18n-placeholder]'))node.placeholder=t(node.dataset.i18nPlaceholder);
 for(const node of document.querySelectorAll('[data-i18n-aria]'))node.setAttribute('aria-label',t(node.dataset.i18nAria));
 $('lang-en').setAttribute('aria-pressed',String(lang==='en'));$('lang-ja').setAttribute('aria-pressed',String(lang==='ja'));
 renderWallet();renderRpc();renderReview();renderPreview();renderNotice();renderRecords();
}
$('lang-en').onclick=()=>applyLanguage('en');
$('lang-ja').onclick=()=>applyLanguage('ja');
function current(){return validate($('name').value,$('symbol').value,$('supply').value)}
function assign(x){$('name').value=x.name;$('symbol').value=x.symbol;$('supply').value=x.supply;clearReview();renderPreview();}
for(const id of ['name','symbol','supply'])$(id).addEventListener('input',()=>{clearReview();renderPreview()});
$('example').onclick=()=>assign({name:'MintBourse Test',symbol:'MBTEST',supply:'1000000'});
$('commandExample').onclick=()=>$('command').value='MintBourse Test | MBTEST | 1000000';
$('parse').onclick=()=>{try{assign(parseCommand($('command').value));message('commandApplied','good')}catch(e){showError(e)}};
async function rpc(method,params=[]){
 const resp=await fetch(CHAIN.rpcUrls[0],{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({jsonrpc:'2.0',id:1,method,params}),signal:AbortSignal.timeout(12000)});
 if(!resp.ok)throw Error('RPC HTTP '+resp.status);
 const data=await resp.json();if(data.error)throw Error(data.error.message||'RPC error');return data.result;
}
async function w(method,params=[]){if(!wallet())throw new UIError('walletMissing');return wallet().request({method,params})}
async function publicChain(){const c=await rpc('eth_chainId');if(!isTestnet(c))throw new UIError('wrongRpc');return c}
async function testRequest(method,params=[]){
 // Only a verified testnet provider may serve verification reads.
 try{await publicChain();return await rpc(method,params)}catch(e){
   if(!wallet()||!isTestnet(await w('eth_chainId')))throw e;
   return w(method,params);
 }
}
async function identity(){
 const [c,a]=await Promise.all([w('eth_chainId'),w('eth_accounts')]);
 if(!isTestnet(c))throw new UIError('wrongChain');
 if(!a.length||!ADDRESS.test(a[0]))throw new UIError('walletNeeded');
 return getAddress(a[0]);
}
async function checkRpc(){try{await publicChain();rpcBlock=BigInt(await rpc('eth_blockNumber'));rpcState='rpcReady'}catch{rpcState='rpcUnknown'}renderRpc()}
async function connect(){
 try{
 const a=await w('eth_requestAccounts');if(!a.length)throw new UIError('walletRejected');
 account=getAddress(a[0]);chain=await w('eth_chainId');
 if(!isTestnet(chain)){
  try{await w('wallet_switchEthereumChain',[{chainId:CHAIN.chainId}])}
  catch(e){if(e.code!==4902&&e?.data?.originalError?.code!==4902)throw e;await w('wallet_addEthereumChain',[CHAIN]);}
 }
 account=await identity();chain=await w('eth_chainId');message('connected','good');
 }catch(e){showError(e)}finally{clearReview();refreshBalance()}
}
$('connect').onclick=connect;
async function loadArtifact(){if(artifact)return;const res=await fetch('assets/token.json');if(!res.ok)throw new UIError('artifactError');artifact=await res.json();iface=new Interface(artifact.abi)}
async function estimate(tx){
 const gas=BigInt(await w('eth_estimateGas',[tx])),price=BigInt(await w('eth_gasPrice')),b=BigInt(await w('eth_getBalance',[tx.from,'latest']));
 if(gas<=0n||price<0n)throw new UIError('invalidGas');
 if(b<gas*price)throw new UIError('lowBalance',{required:pot(gas*price),balance:pot(b)});
 return {gas,price,balance:b};
}
const sameForm=(a,b)=>a.name===b.name&&a.symbol===b.symbol&&a.supply===b.supply;
$('tokenForm').addEventListener('submit',async e=>{
 e.preventDefault();if(busy)return;busy=true;$('prepare').disabled=true;clearReview();
 try{
 const form=current(),sender=await identity();await loadArtifact();
 const data=concat([artifact.bytecode,iface.encodeDeploy([form.name,form.symbol,form.raw])]);
 const gas=await estimate({from:sender,data,value:'0x0'});
 if(sender!==await identity()||!sameForm(current(),form))throw new UIError('settingsChanged');
 if(records.some(r=>r.account.toLowerCase()===sender.toLowerCase()&&sameForm(r,form)&&!['verified','failed'].includes(r.status)))throw new UIError('duplicatePending');
 review={form,sender,data,at:Date.now(),fee:gas.gas*gas.price};account=sender;chain=CHAIN.chainId;balance=gas.balance;renderWallet();renderReview();
 $('review').scrollIntoView({block:'nearest'});message('estimateReady','good');
 }catch(e){showError(e)}finally{busy=false;$('prepare').disabled=false;renderReview()}
});
$('consent').onchange=renderReview;
async function verify(record){
 try{
 await loadArtifact();delete record.error;
 const receipt=await testRequest('eth_getTransactionReceipt',[record.hash]);
 if(!receipt){record.status='pending';return}
 if(receipt.status===undefined||receipt.status===null){record.status='unknownReceipt';return}
 if(BigInt(receipt.status)!==1n){record.status='failed';return}
 const address=receipt.contractAddress;
 if(!ADDRESS.test(address||'')){record.status='addressMissing';return}
 record.address=getAddress(address);
 const transaction=await testRequest('eth_getTransactionByHash',[record.hash]);
 if(!transaction||String(transaction.from).toLowerCase()!==record.account.toLowerCase()||transaction.to!==null||BigInt(transaction.value)!==0n){record.status='txMismatch';return}
 const rawSupply=BigInt(record.supply)*10n**18n;
 const expected=concat([artifact.bytecode,iface.encodeDeploy([record.name,record.symbol,rawSupply])]);
 if((transaction.input||transaction.data||'').toLowerCase()!==expected.toLowerCase()){record.status='dataMismatch';return}
 const code=await testRequest('eth_getCode',[address,'latest']);
 if(code?.toLowerCase()!==artifact.runtime.toLowerCase()){record.status='codeMismatch';return}
 for(const [fn,exp] of [['name',record.name],['symbol',record.symbol],['decimals',18n],['totalSupply',rawSupply]]){
  const raw=await testRequest('eth_call',[{to:address,data:iface.encodeFunctionData(fn,[])},'latest']);if(iface.decodeFunctionResult(fn,raw)[0]!==exp){record.status='metadataMismatch';return}
 }
 const mint=(receipt.logs||[]).some(log=>{
  if(String(log.address).toLowerCase()!==address.toLowerCase())return false;
  try{const e=iface.parseLog(log);return e?.name==='Transfer'&&e.args[0].toLowerCase()==='0x0000000000000000000000000000000000000000'&&e.args[1].toLowerCase()===record.account.toLowerCase()&&e.args[2]===rawSupply}catch{return false}
 });
 if(!mint){record.status='mintMismatch';return}
 record.status='verified';record.block=String(BigInt(receipt.blockNumber));
 }catch(e){record.status='verifyDeferred';record.error=String(e?.shortMessage||e?.message||e).slice(0,300)}
}
function el(tag,txt,cls){const x=document.createElement(tag);x.textContent=txt;if(cls)x.className=cls;return x}
function copyBtn(key,value){const b=el('button',t(key),'text-btn');b.onclick=async()=>{try{await navigator.clipboard.writeText(value);message('copied','good')}catch{message('copyFailure','error')}};return b}
function renderRecords(){
 const root=$('records');root.replaceChildren();
 if(!records.length){root.className='empty';root.textContent=t('emptyHistory');return}
 root.className='';
 for(const r of records.slice(0,30)){
 const row=el('div','','record'),title=el('div','','record-top');
 title.append(el('strong',r.name+' ('+r.symbol+')'),el('span',t(r.status),'tag'));
 row.append(title,el('div',t('recordAmount',{supply:fmt(r.supply),date:new Date(r.at).toLocaleString(locale(),{timeZone:'Asia/Tokyo'})+' JST'}),'small muted'),el('div','Tx: '+r.hash,'hash'));
 const controls=el('div','');controls.append(copyBtn('copyHash',r.hash));
 if(r.address&&ADDRESS.test(r.address)){row.append(el('div','Contract: '+r.address,'hash'));controls.append(copyBtn('copyAddress',r.address))}
 if(r.block)row.append(el('div',t('block',{block:fmt(r.block)}),'small muted'));
 if(r.error&&r.status==='verifyDeferred')row.append(el('div',t('providerError',{details:r.error}),'small muted'));
 row.append(controls);root.append(row)
 }
}
$('deploy').onclick=async()=>{
 if(busy||!review||!$('consent').checked)return;
 const snapshot=review;busy=true;$('deploy').disabled=true;$('prepare').disabled=true;
 try{
 if(Date.now()-snapshot.at>180000)throw new UIError('expired');
 const form=current(),sender=await identity();
 if(sender!==snapshot.sender||!sameForm(form,snapshot.form))throw new UIError('settingsChanged');
 const tx={from:sender,data:snapshot.data,value:'0x0'};
 await estimate(tx);
 if(sender!==await identity()||review!==snapshot||!$('consent').checked)throw new UIError('preSignChanged');
 // The only transaction write requires an explicit user click and wallet approval.
 const hash=await w('eth_sendTransaction',[tx]);
 if(!HASH.test(hash))throw new UIError('hashMissing');
 const r={hash,account:sender,name:form.name,symbol:form.symbol,supply:form.supply,at:Date.now(),status:'pending'};
 records.unshift(r);save();clearReview();renderRecords();message('submitted','good');
 await verify(r);for(let i=0;i<4&&r.status==='pending';i++){await new Promise(resolve=>setTimeout(resolve,2500));await verify(r)}
 save();renderRecords();refreshBalance();
 if(r.status==='verified')message('verifiedNotice','good');else message('statusNotice',r.status==='failed'?'error':'',()=>({status:t(r.status)}));
 }catch(e){clearReview();showError(e,true)}finally{busy=false;$('prepare').disabled=false;renderReview()}
}
$('refresh').onclick=async()=>{
 if(busy)return;busy=true;$('refresh').disabled=true;renderReview();
 try{for(const r of records.slice(0,10).filter(r=>!['verified','failed'].includes(r.status)))await verify(r);save();renderRecords();message('historyChecked','good')}
 finally{busy=false;$('refresh').disabled=false;renderReview()}
}
if(wallet()?.on){
 wallet().on('accountsChanged',a=>{account=a.length&&ADDRESS.test(a[0])?getAddress(a[0]):null;clearReview();refreshBalance()});
 wallet().on('chainChanged',c=>{chain=c;clearReview();refreshBalance()});
}
if(wallet())Promise.all([w('eth_accounts'),w('eth_chainId')]).then(([a,c])=>{account=a.length&&ADDRESS.test(a[0])?getAddress(a[0]):null;chain=c;refreshBalance()}).catch(()=>{});
applyLanguage(lang);checkRpc();loadArtifact().catch(showError);
