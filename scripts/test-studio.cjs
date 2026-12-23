const assert=require('node:assert/strict');
const fs=require('node:fs');
(async()=>{
const {amount,initial,quoteSwap,swap,add,remove,parseSocial,UNIT}=await import('../dist/studio-core.mjs');
const {en,ja}=await import('../dist/studio-i18n.mjs');
const html=fs.readFileSync('dist/studio.html','utf8');
for(const [,key] of html.matchAll(/data-(?:t|placeholder)="([^"]+)"/g)){assert.ok(en[key],key);assert.ok(ja[key],key)}
assert.deepEqual(Object.keys(ja).sort(),Object.keys(en).sort());
let s=initial(),q=quoteSwap(s,10n*UNIT);
assert.equal(q.out,10n*UNIT*997n*s.b/(s.a*1000n+10n*UNIT*997n));
assert(q.min<q.out);assert(q.impactBps>=30n);
let r=swap(s,10n*UNIT);assert(r.state.a*r.state.b>=s.a*s.b);
assert.equal(r.state.wa+r.state.a,s.wa+s.a);assert.equal(r.state.wb+r.state.b,s.wb+s.b);
s=r.state;r=swap(s,5n*UNIT,true);assert(r.state.a*r.state.b>=s.a*s.b);
assert.equal(r.state.wa+r.state.a,s.wa+s.a);assert.equal(r.state.wb+r.state.b,s.wb+s.b);
s=initial();r=add(s,100n*UNIT,100n*UNIT);assert.equal(r.state.lp,100n*UNIT);assert.deepEqual(remove(r.state).state,s);
assert.throws(()=>swap(s,amount('10001')),/insufficient/);
assert.throws(()=>remove(s),/noLP/);
for(const v of ['','0','-1','1e9','1000000000001','1.1234567890123456789'])assert.throws(()=>amount(v));
assert.deepEqual(parseSocial('@mintbourse swap 10 MBTEST for MUSD'),{n:10n*UNIT,reverse:false});
assert.deepEqual(parseSocial('@mintbourse swap 2.5 MUSD for MBTEST'),{n:25n*UNIT/10n,reverse:true});
for(const v of ['swap 10 MBTEST for MUSD','@mintbourse swap 10 MBTEST for MBTEST','@mintbourse swap 10 ETH for MUSD','@mintbourse swap 10 MBTEST for MUSD now'])assert.throws(()=>parseSocial(v));
const js=fs.readFileSync('dist/studio.mjs','utf8');assert(!/\bfetch\s*\(|eth_sendTransaction|window\.ethereum|XMLHttpRequest|WebSocket/.test(js));
console.log('Studio tests passed: bilingual coverage, AMM arithmetic, conservation, LP round-trip, validation, social parser, and offline boundaries.');
})().catch(e=>{console.error(e);process.exitCode=1});
