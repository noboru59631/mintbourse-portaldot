const assert=require('node:assert/strict');
const ganache=require('ganache');
const {BrowserProvider,ContractFactory,Interface,concat}=require('ethers');
const fs=require('fs');
(async()=>{
 const core=await import('../dist/core.mjs'),a=JSON.parse(fs.readFileSync('dist/assets/token.json','utf8'));
 const i18n=await import('../dist/i18n.mjs');
 const html=fs.readFileSync('dist/index.html','utf8');
 for(const [,key] of html.matchAll(/data-i18n(?:-placeholder|-aria)?="([^"]+)"/g)){
   assert.ok(i18n.translationKeys.includes(key),key);
   for(const lang of ['en','ja'])assert.notEqual(i18n.translate(key,lang),key);
 }
 for(const key of i18n.translationKeys) for(const lang of ['en','ja'])assert.ok(i18n.translate(key,lang).length>0);
 assert.equal(i18n.translate('recordAmount','en',{supply:'123',date:'JST'}),'123 tokens · JST');
 assert.equal(i18n.translate('recordAmount','ja',{supply:'123',date:'JST'}),'123 枚 · JST');
 assert.throws(()=>core.parseCommand('bad'),{key:'invalidCommand'});
 console.log('PASS: bilingual dictionary, static HTML keys, interpolation, structured validation errors');
 const p=core.validate('MintBourse Test','mbtest','1,000,000');
 assert.equal(p.raw,1000000n*10n**18n);
 assert.equal(core.parseCommand('MintBourse Test | MBTEST | 1000000').symbol,'MBTEST');
 for(const value of ['-1','0','1e6','1.1','1,00','1000000000001'])assert.throws(()=>core.validate('Test','TEST',value));
 assert.equal(core.isTestnet('0x190f1ca9'),true);
 for(const x of ['0x1','0x38',null,'0x190f1ca8'])assert.equal(core.isTestnet(x),false);
 const gp=ganache.provider({chain:{chainId:420420777,hardfork:'shanghai'},logging:{quiet:true}});
 try{
 const provider=new BrowserProvider(gp);provider.pollingInterval=50;const signer=await provider.getSigner(),other=await provider.getSigner(1);
 const c=await new ContractFactory(a.abi,a.bytecode,signer).deploy(p.name,p.symbol,p.raw);await c.waitForDeployment();
 assert.equal(await c.name(),p.name);assert.equal(await c.symbol(),p.symbol);assert.equal(await c.decimals(),18n);assert.equal(await c.totalSupply(),p.raw);
 assert.equal(await c.balanceOf(await signer.getAddress()),p.raw);
 assert.equal((await provider.getCode(await c.getAddress())).toLowerCase(),a.runtime.toLowerCase());
 const receipt=await c.deploymentTransaction().wait();
 const decoder=new Interface(a.abi);
 const mint=receipt.logs.map(log=>{try{return decoder.parseLog(log)}catch{return null}}).find(log=>log?.name==='Transfer');
 assert.ok(mint);
 assert.equal(mint.args[0],'0x0000000000000000000000000000000000000000');
 assert.equal(mint.args[1],await signer.getAddress());
 assert.equal(mint.args[2],p.raw);
 const actual=await provider.getTransaction(c.deploymentTransaction().hash);
 assert.equal(actual.data.toLowerCase(),concat([a.bytecode,new Interface(a.abi).encodeDeploy([p.name,p.symbol,p.raw])]).toLowerCase());
 await (await c.transfer(await other.getAddress(),123n)).wait();
 assert.equal(await c.balanceOf(await other.getAddress()),123n);
 assert.equal(await c.balanceOf(await signer.getAddress()),p.raw-123n);
 await (await c.approve(await other.getAddress(),5n)).wait();
 await (await c.connect(other).transferFrom(await signer.getAddress(),await other.getAddress(),5n)).wait();
 assert.equal(await c.balanceOf(await other.getAddress()),128n);
 assert.equal(await c.totalSupply(),p.raw);
 for(const fn of ['mint','pause','owner','setTax','upgradeTo','burn'])assert.equal(a.abi.some(x=>x.name===fn),false);
 await assert.rejects(c.transfer(await other.getAddress(),p.raw));
 await assert.rejects(new ContractFactory(a.abi,a.bytecode,signer).deploy('Test','TEST',0));
 console.log('PASS: form/command validation, chain gate, local deployment, exact bytecode, constructor encoding, supply ownership, transfer, approval, transferFrom, no admin or mint, zero supply and overdraft rejection');
 }finally{await gp.disconnect()}
})().catch(e=>{console.error(e);process.exitCode=1});
