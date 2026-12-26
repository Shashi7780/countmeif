// Real BNB testnet. A TEST COPY of Circle that trusts our own proof key, because we do not have 10 real GitHub accounts
// and will not make fake ones. Everything after the account step is real: Primus's encryption, counting and opening.
// node scripts/live.mjs [address of an earlier test copy]
import fs from 'fs';import {createRequire} from 'module';import {ethers} from 'ethers';import {standInProof} from './proof.mjs';
import {provider} from '../../spikes/fhe/lib.mjs';import {encrypt,inputProof,publicOpen} from '../../spikes/fhe/primus.mjs';
const alt=new ethers.JsonRpcProvider('https://data-seed-prebsc-1-s1.bnbchain.org:8545',97,{staticNetwork:true,batchMaxCount:1});
// Free servers sometimes drop a transaction: send to both, and send the same signed bytes again until it is mined.
const both=t=>Promise.allSettled([provider,alt].map(p=>p.send('eth_sendRawTransaction',[t])));
provider.broadcastTransaction=async raw=>{const x=ethers.Transaction.from(raw);const r=await both(raw);
 if(r.every(z=>z.status==='rejected')&&!r.some(z=>/known|already/i.test(z.reason.error?.message||''))){const e=r[0].reason;throw new Error(e.error?.message||e.shortMessage||'both servers refused')}
 (async()=>{for(let i=0;i<20;i++){await new Promise(z=>setTimeout(z,4000));if(await alt.getTransactionReceipt(x.hash).catch(()=>null))return;await both(raw)}})();
 return new ethers.TransactionResponse(x,provider)};
const art=JSON.parse(fs.readFileSync(new URL('../artifacts/src/Circle.sol/Circle.json',import.meta.url)));
const fmt=ethers.formatEther,main=new ethers.Wallet(process.env.MAIN_KEY,provider),key=ethers.id('test copy proof key'+process.env.MAIN_KEY);
const est=w=>{const e=w.estimateGas.bind(w);w.estimateGas=async t=>await e(t)*13n/10n;return w};est(main);
const seat=[...Array(10).keys()].map(i=>est(new ethers.Wallet(ethers.id(`test seat ${i} `+process.env.MAIN_KEY),provider)));
const out={note:'TEST COPY. Account proofs are signed by our own key, not by Primus.',steps:[]};const t0=Date.now(),t=()=>((Date.now()-t0)/1e3).toFixed(0)+'s';
const log=async(name,tx)=>{const s=Date.now(),x=await tx,r=await x.wait();out.steps.push({name,tx:r.hash,gas:Number(r.gasUsed),valueBNB:fmt(x.value),ms:Date.now()-s});console.log(t().padStart(5),name.padEnd(26),r.gasUsed+'','https://testnet.bscscan.com/tx/'+r.hash);return r};
const no=async(name,f)=>{try{await f();console.log('PROBLEM accepted:',name);out.steps.push({name,accepted:true})}catch(e){const m=e.revert?.name||e.shortMessage;out.steps.push({name,refused:m});console.log('refused:',name,'|',m)}};
const start=await provider.getBalance(main.address);
await inputWarmUp();async function inputWarmUp(){const x=Date.now();await encrypt(main,main.address,1,1);out.keyFileMs=Date.now()-x;console.log('Primus key file (17.9 MB) and first encryption',out.keyFileMs,'ms')}
try{
 let at=process.argv[2];if(!at){const tx=await new ethers.ContractFactory(art.abi,art.bytecode,main).getDeployTransaction(ethers.computeAddress(key));at=(await log('deploy test copy',main.sendTransaction(tx))).contractAddress}
 out.contract=at;const c=new ethers.Contract(at,art.abi,main);if(await c.PRIMUS_SIGNER()!==ethers.computeAddress(key))throw new Error('not our test copy');const base=Number(await c.circleCount());let nonce=await provider.getTransactionCount(main.address);
 const need=await Promise.all(seat.map(async(w,i)=>ethers.parseEther(i<3?'0.0021':'0.0012')-await provider.getBalance(w.address)));await Promise.all(seat.map((w,i)=>need[i]>0n&&log('fund seat '+i,main.sendTransaction({to:w.address,value:need[i],nonce:nonce++}))));
 const now=(await provider.getBlock('latest')).timestamp,ids=n=>[...Array(n).keys()].map(i=>i+1);
 const runs=[{name:'A',n:10,numbers:[3,5,8,10],say:[3,5,5,5,8,8,8,8,10,255],end:now+300},{name:'B',n:3,numbers:[2,3],say:[3,3,255],end:now+300}];
 for(const r of runs)await log('create '+r.name,c.create(`Test circle ${r.name}`,ids(r.n),r.numbers,r.end));runs.forEach((r,i)=>r.id=base+i+1);
 await Promise.all(seat.map(async(w,i)=>{const me=c.connect(w);for(const r of runs){if(i>=r.n)continue;
   await log(`${r.name} join ${i}`,me.join(r.id,standInProof(key,{contract:at,circle:r.id,wallet:w.address,account:i+1})));
   const p=await inputProof(w,at,r.say[i],1);await log(`${r.name} answer ${i}`,answerRetry(me,r.id,w,p));}}));
 async function answerRetry(me,id,w,p){for(let k=0;;k++)try{let v=await c.answerFee(id,w.address);return await me.answer(id,p.handle,p.proof,{value:v})}catch(e){if(k>5)throw e;await new Promise(z=>setTimeout(z,1500))}}
 for(const r of runs){const a=(await c.getCircle(r.id))[7].filter(x=>x.answered).length;console.log(t(),r.name,'answered',a,'of',r.n,'seconds left',r.end-Math.floor(Date.now()/1e3));if(a!==r.n)throw new Error('not everyone answered in time')}
 await no('count before the deadline',()=>c.count.staticCall(1,{value:1n}));
 while((await provider.getBlock('latest')).timestamp<runs[0].end)await new Promise(z=>setTimeout(z,2000));
 for(const r of runs){await log(r.name+' count',c.count(r.id,{value:await c.countFee(r.id)}));const [lv]=await c.getHandles(r.id);r.levelHandle=lv;
  const o=await publicOpen(main,[lv]);r.levelOpened=o.result;const L=BigInt(o.result);console.log(t(),r.name,'encrypted',lv,'opened',L);
  const fee=L?await c.membersFee(r.id):0n;await no(r.name+' forged level',()=>c.openLevel.staticCall(r.id,ethers.toBeHex(L===3n?0n:3n,32),o.proof,{value:L===3n?0n:1n}));
  await log(r.name+' open level',c.openLevel(r.id,o.result,o.proof,{value:fee}));
  if(L){const hs=[...(await c.getHandles(r.id))[1]];const m=await publicOpen(main,hs);r.membersOpened=m.result;const f=ethers.getBytes(m.result);f[f.length-1]^=1;
   await no(r.name+' forged members',()=>c.openMembers.staticCall(r.id,f,m.proof));await log(r.name+' open members',c.openMembers(r.id,m.result,m.proof));}
  const g=await c.getCircle(r.id);r.phase=['Open','LevelPending','MembersPending','Formed','NotEnough'][Number(g[5])];r.level=Number(g[6]);r.members=g[7].filter(x=>x.isMember).map(x=>Number(x.account)).sort((a,b)=>a-b);console.log(t(),r.name,r.phase,'level',r.level,'accounts in',r.members.join(' '));}
 const [A,B]=runs;out.pass=A.phase==='Formed'&&A.level===8&&A.members.join()==='1,2,3,4,5,6,7,8'&&B.phase==='NotEnough'&&!B.members.length;
 out.runs=runs;console.log(out.pass?'PASS':'FAIL');
}catch(e){out.error=String(e.shortMessage||e.message).slice(0,400);console.log('ERROR',out.error,e.revert?.name||'')}
// bring leftover test money home
await Promise.all(seat.map(async w=>{try{const b=await provider.getBalance(w.address),g=2100000000000n+1n;if(b>g){const tx=await w.sendTransaction({to:main.address,value:b-2100000000000n,gasLimit:21000,gasPrice:100000000n});await tx.wait()}}catch{}}));
out.spent=fmt(start-await provider.getBalance(main.address));console.log('spent',out.spent,'test BNB');
fs.mkdirSync(new URL('../results/',import.meta.url),{recursive:true});fs.writeFileSync(new URL('../results/live-test-copy.json',import.meta.url),JSON.stringify(out,(k,v)=>typeof v==='bigint'?v+'':v,1));process.exit(out.pass?0:1);
