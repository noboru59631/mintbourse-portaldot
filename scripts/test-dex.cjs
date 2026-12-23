const assert=require('node:assert/strict');
const fs=require('node:fs');
const ganache=require('ganache');
const {BrowserProvider,ContractFactory,parseUnits,ZeroAddress}=require('ethers');
const token=JSON.parse(fs.readFileSync('dist/assets/token.json'));
const pool=JSON.parse(fs.readFileSync('dist/assets/pool.json'));
const u=x=>parseUnits(String(x),18);
let assertions=0;
function equal(a,b){assert.equal(a,b);assertions++}
function ok(a){assert.ok(a);assertions++}
async function rejects(p){await assert.rejects(p);assertions++}
async function send(p){const tx=await p;return tx.wait()}
(async()=>{
 const {dictionary}=await import('../dist/dex-i18n.mjs');
 const html=fs.readFileSync('dist/dex.html','utf8');
 for(const [,key] of html.matchAll(/data-t="([^"]+)"/g)){ok(dictionary[key]?.every(Boolean))}
 const gp=ganache.provider({chain:{chainId:420420777,hardfork:'shanghai'},logging:{quiet:true}});
 try{
 const provider=new BrowserProvider(gp);provider.pollingInterval=50;
 const a=await provider.getSigner(),b=await provider.getSigner(1),aAddr=await a.getAddress(),bAddr=await b.getAddress();
 const factory=new ContractFactory(token.abi,token.bytecode,a),pFactory=new ContractFactory(pool.abi,pool.bytecode,a);
 const x=await factory.deploy('Test A','TA',u(1000000));const y=await factory.deploy('Test B','TB',u(1000000));await Promise.all([x.waitForDeployment(),y.waitForDeployment()]);
 const ax=await x.getAddress(),ay=await y.getAddress();
 await rejects(pFactory.deploy(ax,ax));await rejects(pFactory.deploy(ax,ZeroAddress));await rejects(pFactory.deploy(ax,aAddr));
 const p=await pFactory.deploy(ax,ay);await p.waitForDeployment();const ap=await p.getAddress();
 equal((await provider.getCode(ap)).toLowerCase(),pool.runtime.toLowerCase());equal(await p.token0(),ax);equal(await p.token1(),ay);equal(await p.FEE_BPS(),30n);
 const dl=BigInt(Math.floor(Date.now()/1000)+3600);
 await rejects(p.quoteSwap(ax,u(1)));await rejects(p.addLiquidity(u(1000),u(2000),1n,dl));
 await send(x.approve(ap,u(1000)));await send(y.approve(ap,u(2000)));
 const qa=await p.quoteAdd(u(1000),u(2000));equal(qa[0],u(1000));equal(qa[1],u(2000));ok(qa[2]>0n);
 await rejects(p.addLiquidity(u(1000),u(2000),qa[2]+1n,dl));await rejects(p.addLiquidity(u(1000),u(2000),1n,1n));
 const ar=await send(p.addLiquidity(u(1000),u(2000),qa[2],dl));ok(ar.logs.some(l=>{try{return p.interface.parseLog(l)?.name==='LiquidityAdded'}catch{return false}}));
 equal(await p.reserve0(),u(1000));equal(await p.reserve1(),u(2000));equal(await p.shares(aAddr),qa[2]);equal(await p.totalShares(),qa[2]);
 equal(await x.allowance(aAddr,ap),0n);equal(await y.allowance(aAddr,ap),0n);
 await send(x.transfer(bAddr,u(2000)));await send(y.transfer(bAddr,u(2000)));
 const pb=p.connect(b);
 await send(x.connect(b).approve(ap,u(100)));await send(y.connect(b).approve(ap,u(500)));
 const qb=await p.quoteAdd(u(100),u(500));ok(qb[0]<=u(100)&&qb[1]<=u(200));ok(qb[2]>0n);
 await send(pb.addLiquidity(u(100),u(500),qb[2],dl));equal(await p.shares(bAddr),qb[2]);equal(await y.allowance(bAddr,ap),u(500)-qb[1]);
 const r0=await p.reserve0(),r1=await p.reserve1(),k=r0*r1;
 await send(x.connect(b).approve(ap,u(10)));
 const out=await p.quoteSwap(ax,u(10));equal(out,u(10)*9970n*r1/(r0*10000n+u(10)*9970n));ok(out>0n);
 await rejects(pb.swap(ax,u(10),out+1n,dl));await rejects(pb.swap(ax,u(10),0n,dl));await rejects(pb.swap(ax,u(10),1n,1n));
 const balBefore=await y.balanceOf(bAddr);
 const sr=await send(pb.swap(ax,u(10),out,dl));ok(sr.logs.some(l=>{try{return p.interface.parseLog(l)?.name==='Swap'}catch{return false}}));
 equal(await y.balanceOf(bAddr)-balBefore,out);equal(await p.reserve0(),r0+u(10));equal(await p.reserve1(),r1-out);ok((await p.reserve0())*(await p.reserve1())>=k);
 await send(y.connect(b).approve(ap,u(5)));
 const out2=await p.quoteSwap(ay,u(5));await send(pb.swap(ay,u(5),out2,dl));ok(out2>0n);
 await rejects(pb.removeLiquidity(qb[2]+1n,1n,1n,dl));
 const qremove=await p.quoteRemove(qb[2]);await rejects(pb.removeLiquidity(qb[2],qremove[0]+1n,qremove[1],dl));
 await send(pb.removeLiquidity(qb[2],qremove[0],qremove[1],dl));equal(await p.shares(bAddr),0n);
 const rest=await p.quoteRemove(await p.shares(aAddr));await send(p.removeLiquidity(qa[2],rest[0],rest[1],dl));
 equal(await p.totalShares(),0n);equal(await p.reserve0(),0n);equal(await p.reserve1(),0n);equal(await x.balanceOf(ap),0n);equal(await y.balanceOf(ap),0n);
 for(const fn of ['owner','mint','upgradeTo','setFee','skim','withdrawAll'])ok(!pool.abi.some(v=>v.name===fn));
 console.log('PASS: testnet pool deployment, exact token and runtime validation, initial and proportional deposits, exact approvals, bidirectional swaps, fee/invariant, slippage/deadline, LP accounting, full withdrawal, no privileged functions.');
 }finally{await gp.disconnect()}
 const wrong=ganache.provider({chain:{chainId:1,hardfork:'shanghai'},logging:{quiet:true}});
 try{const provider=new BrowserProvider(wrong);provider.pollingInterval=50;const signer=await provider.getSigner();const f=new ContractFactory(pool.abi,pool.bytecode,signer);await rejects(f.deploy('0x0000000000000000000000000000000000000001','0x0000000000000000000000000000000000000002'))}finally{await wrong.disconnect()}
 console.log('PASS: wrong-chain deployment rejected; bilingual static labels; '+assertions+' assertions.');
})().catch(e=>{console.error(e);process.exitCode=1});
