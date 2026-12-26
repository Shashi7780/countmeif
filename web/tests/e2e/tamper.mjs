// The public check must fail when the page is told something false. Uses finished circles on the real testnet.
import fs from 'fs';import {buildSync} from 'esbuild';import {pathToFileURL} from 'url';import {root,check,results} from './lib.mjs';
const out=root+'/node_modules/.cache/unit/check.mjs';fs.mkdirSync(root+'/node_modules/.cache/unit',{recursive:true});
buildSync({stdin:{contents:"export * from './lib/check';export {getCircle} from './lib/chain'",resolveDir:root,loader:'ts'},bundle:true,format:'esm',platform:'node',outfile:out,external:['ethers'],define:{'process.env.NEXT_PUBLIC_CIRCLE_ADDRESS':'"0xb717921F425FE4816B5ea5aCBE970dd665E23511"'}});
const m=await import(pathToFileURL(out)),st=r=>Object.values(r).map(x=>x.state).join(),t=Date.now();
const A=await m.getCircle('1'),B=await m.getCircle('2');const flip=(c,f)=>{const x=structuredClone(c);f(x);return x};
const acc=async c=>{const r={};await m.checkAccounts(c,i=>i,(a,x)=>{r[a]=x.state});return r};
const [a,b,aa,ba,f1,f2,f3,f4]=await Promise.all([m.checkResult(A),m.checkResult(B),acc(A),acc(B),m.checkResult(flip(A,x=>{x.seats.find(s=>s.isMember).isMember=false})),m.checkResult(flip(A,x=>{x.seats.find(s=>!s.isMember).isMember=true})),m.checkResult(flip(A,x=>{x.level=5})),acc(flip(A,x=>{const [p,q]=x.seats;[p.wallet,q.wallet]=[q.wallet,p.wallet]}))]);
check('true circle with a group: all pass',st(a)==='pass,pass,pass',JSON.stringify(a));check('true circle without a group: all pass',st(b)==='pass,pass,pass');
check('its 10 and 3 account proofs pass',Object.values(aa).join()===Array(10).fill('pass').join()&&Object.values(ba).join()==='pass,pass,pass',JSON.stringify(aa));
check('a member hidden from the page: fails',f1.names.state==='fail');check('a name added to the group: fails',f2.names.state==='fail');check('a different level: fails',f3.opened.state==='fail');
check('two wallets swapped: exactly those two fail',Object.values(f4).filter(x=>x==='fail').length===2);console.log(((Date.now()-t)/1e3).toFixed(1)+'s');
fs.mkdirSync(root+'/tests/results',{recursive:true});fs.writeFileSync(root+'/tests/results/tamper.json',JSON.stringify({when:new Date().toISOString(),results},null,1));process.exit(results.every(r=>r.ok)?0:1);
