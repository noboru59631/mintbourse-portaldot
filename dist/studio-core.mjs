// Fixed-point arithmetic for the fictional AMM. No network or wallet access.
export const UNIT = 10n ** 18n;
const LIMIT = 10n ** 12n * UNIT;
export function amount(value) {
 const s = String(value).trim();
 if (!/^\d{1,13}(?:\.\d{1,18})?$/.test(s)) throw Error('badAmount');
 const [whole, frac = ''] = s.split('.');
 const n = BigInt(whole)*UNIT + BigInt(frac.padEnd(18,'0'));
 if (n <= 0n || n > LIMIT) throw Error('badAmount');
 return n;
}
export function display(n, places=6) {
 const w=n/UNIT, f=(n%UNIT).toString().padStart(18,'0').slice(0,places).replace(/0+$/,'');
 return w.toLocaleString('en-US')+(f?'.'+f:'');
}
export const initial = () => ({a:100000n*UNIT,b:100000n*UNIT,wa:10000n*UNIT,wb:10000n*UNIT,total:100000n*UNIT,lp:0n});
export function quoteSwap(s,n,reverse=false) {
 const [x,y] = reverse ? [s.b,s.a] : [s.a,s.b];
 if(n<=0n||n>LIMIT) throw Error('badAmount');
 const out=n*997n*y/(x*1000n+n*997n);
 if(out<=0n||out>=y) throw Error('badAmount');
 return {n,out,min:out*995n/1000n,impactBps:10000n-out*x*10000n/(n*y),reverse};
}
export function swap(s,n,reverse=false) {
 const q=quoteSwap(s,n,reverse);
 if(n>(reverse?s.wb:s.wa)) throw Error('insufficient');
 return {state:reverse?{...s,b:s.b+n,a:s.a-q.out,wb:s.wb-n,wa:s.wa+q.out}:{...s,a:s.a+n,b:s.b-q.out,wa:s.wa-n,wb:s.wb+q.out},q};
}
export function quoteAdd(s,a,b) {
 if(a<=0n||b<=0n||a>LIMIT||b>LIMIT) throw Error('badAmount');
 const shares=[a*s.total/s.a,b*s.total/s.b].reduce((x,y)=>x<y?x:y);
 if(shares<=0n) throw Error('badAmount');
 const ceil=(n,d)=>(n+d-1n)/d;
 return {shares,a:ceil(shares*s.a,s.total),b:ceil(shares*s.b,s.total)};
}
export function add(s,a,b) {
 const q=quoteAdd(s,a,b);
 if(q.a>s.wa||q.b>s.wb)throw Error('insufficient');
 return {state:{a:s.a+q.a,b:s.b+q.b,wa:s.wa-q.a,wb:s.wb-q.b,total:s.total+q.shares,lp:s.lp+q.shares},q};
}
export function remove(s) {
 if(!s.lp)throw Error('noLP');
 const a=s.lp*s.a/s.total,b=s.lp*s.b/s.total;
 return {state:{a:s.a-a,b:s.b-b,wa:s.wa+a,wb:s.wb+b,total:s.total-s.lp,lp:0n},a,b};
}
export function parseSocial(s) {
 const m=String(s).trim().match(/^@mintbourse\s+swap\s+(\d+(?:\.\d+)?)\s+(MBTEST|MUSD)\s+for\s+(MBTEST|MUSD)$/i);
 if(!m||m[2].toUpperCase()===m[3].toUpperCase())throw Error('invalidSocial');
 return {n:amount(m[1]),reverse:m[2].toUpperCase()==='MUSD'};
}
