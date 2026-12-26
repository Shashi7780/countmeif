// Spikes B and C on the real BNB testnet. Real encrypted answers, real public opening, checked by our contract.
// node spikeBC.mjs <1|4 type> <works|falls|big>
import fs from 'fs';import {build,prices,provider,here} from './lib.mjs';import {inputProof,publicOpen} from './primus.mjs';import {ethers} from 'ethers';
const type=Number(process.argv[2]),mode=process.argv[3];const wallet=new ethers.Wallet(process.env[process.env.WHO||'MAIN_KEY'],provider);const s=new ethers.NonceManager(wallet);s.address=wallet.address;
// estimates have no spare room: add 30%
const est=wallet.estimateGas.bind(wallet);wallet.estimateGas=async t=>await est(t)*13n/10n;const resume=process.argv[4];
const NO=255,base=[3,5,5,5,8,8,8,8,10,NO];const answers=mode==='big'?[...base,...base,...base]:[...base];const allowed=mode==='big'?[3,5,8,30]:[3,5,8,10];
const plain=v=>{let l=0;for(const b of allowed)if(v.filter(x=>x<=b).length>=b)l=b;return l};
const out={type,mode,allowed,steps:[]};const P=await prices(),L=BigInt(allowed.length),fmt=ethers.formatEther;const start=await provider.getBalance(s.address);
const step=async(name,tx,t0=Date.now())=>{const r=await (await tx).wait();const o={name,tx:r.hash,gas:Number(r.gasUsed),gasCost:fmt(r.gasUsed*r.gasPrice),ms:Date.now()-t0};out.steps.push(o);console.log(name.padEnd(22),o.gas,'gas',o.ms+'ms','https://testnet.bscscan.com/tx/'+o.tx);return r};
const refused=async(name,f)=>{try{await f();console.log('BAD, accepted:',name);out.steps.push({name,accepted:true})}catch(e){const m=e.revert?.name||e.reason||e.data||e.shortMessage;console.log('refused:',name,'|',String(m).slice(0,90));out.steps.push({name,refused:String(m).slice(0,200)})}};
try{
 const b=build('HiddenCount');const c=resume?new ethers.Contract(resume,b.abi,s):await new ethers.ContractFactory(b.abi,b.bytecode,s).deploy(type,allowed);if(!resume)await step('deploy',Promise.resolve(c.deploymentTransaction()));const addr=await c.getAddress();out.contract=addr;console.log('contract',addr);
 const put=async(seat,v)=>{const p=await inputProof(s,addr,v,type);out.steps.push({name:'input request',tx:p.tx,gas:Number(p.gas),msEncrypt:p.tEnc,msWait:p.tWait});
   const ch=seat<Number(await c.seats());const fee=L*(P.le+P.cast+(seat>0?P.add:0n)+(ch?P.sub:0n));await step((ch?'change ':'answer ')+seat,c.answer(seat,p.handle,p.proof,{value:fee}));out.lastFee=fmt(fee);return p};
 let first;if(!resume)for(let i=0;i<answers.length;i++){const p=await put(i,answers[i]);first??=p}
 if(mode==='falls'){answers[4]=NO;await put(4,NO)}
 out.expected=plain(answers);
 if(mode==='works'&&type===1){const p=first??await inputProof(s,addr,8,type);const other=new ethers.Wallet(process.env.OTHER_KEY).address;
  const data=c.interface.encodeFunctionData('answer',[answers.length,p.handle,p.proof]),value=ethers.toQuantity(L*(P.le+P.cast+P.add));
  const go=from=>provider.send('eth_call',[{from,to:addr,data,value},'latest',{[from]:{balance:ethers.toQuantity(10n**18n)}}]);
  try{await go(s.address);console.log('control: the owner can use it')}catch(e){console.log('CONTROL FAILED',e.error?.message,e.error?.data)}
  await refused("another wallet, full fee paid, reusing a person's encrypted answer",async()=>{try{await go(other)}catch(e){throw {data:(e.error?.message||'')+' '+(e.error?.data||'')}}});}
 const r=await step('close: find level',c.closeLevel({value:L*(P.ge+P.sel)}));const h=await c.levelHandle();out.levelHandle=h;console.log('encrypted level',h);
 const o=await publicOpen(s,[h]);out.levelOpen={...o,gas:Number(o.gas)};console.log('opened value',BigInt(o.result),'expected',out.expected,'| ready',o.tReady,'ms, total',o.tTotal,'ms, signatures',o.sigs.length);
 const n=BigInt(answers.length);const forged=ethers.toBeHex(BigInt(o.result)===5n?8n:5n,32);
 await refused('forged level',()=>c.openLevel.staticCall(forged,o.proof));
 await refused('only one signature',()=>c.openLevel.staticCall(o.result,ethers.concat(['0x01',o.sigs[0],o.extra])));
 await step('open level on chain',c.openLevel(o.result,o.proof,{value:BigInt(o.result)?n*P.le:0n}));
 out.level=Number(await c.level());
 if(out.level){const hs=[];for(let i=0;i<answers.length;i++)hs.push(await c.memberHandles(i));const m=await publicOpen(s,hs);out.membersOpen={...m,gas:Number(m.gas)};
  const flip=ethers.getBytes(m.result);flip[31]^=1;await refused('forged member list',()=>c.openMembers.staticCall(ethers.hexlify(flip),m.proof));
  await step('open members on chain',c.openMembers(m.result,m.proof));out.members=[];for(let i=0;i<answers.length;i++)out.members.push(await c.isMember(i));
  console.log('members',out.members.map((x,i)=>i+':'+(x?'in':'-')).join(' '));out.membersOk=out.members.every((x,i)=>x===(answers[i]<=out.expected));}
 out.pass=out.level===out.expected&&(out.level===0||out.membersOk);out.phase=Number(await c.phase());
 console.log(out.pass?'PASS':'FAIL','level',out.level,'expected',out.expected);
}catch(e){out.error=String(e.shortMessage||e.message).slice(0,500);console.log('ERROR',out.error,e.data||'')}
out.spent=fmt(start-await provider.getBalance(s.address));console.log('spent in total',out.spent,'tBNB');
fs.mkdirSync(here+'/results',{recursive:true});fs.writeFileSync(`${here}/results/${mode}-type${type}${resume?'-close':''}.json`,JSON.stringify(out,(k,v)=>typeof v==='bigint'?v.toString():v,1));process.exit(0);
