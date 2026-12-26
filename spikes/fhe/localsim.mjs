// LOCAL SIMULATION. Logic and gas only. Primus's two signature checkers are replaced by a stub that always says yes.
import hre from 'hardhat';import {build,prices} from './lib.mjs';import {A} from './primus.mjs';import {ethers} from 'ethers';
const type=Number(process.argv[2]||1);
const T0=Date.now();
try{
 const net=await hre.network.connect('node');const p=new ethers.BrowserProvider(net.provider,97,{cacheTimeout:-1});
 const P=await prices();const s=await p.getSigner(0);for(const a of [A.cv,A.dec])await p.send('hardhat_setCode',[a,'0x60015f5260205ff3']);
 const b=build('HiddenCount');const allowed=[3,5,8,10];const c=await (await new ethers.ContractFactory(b.abi,b.bytecode,s).deploy(type,allowed)).waitForDeployment();
 console.log('type',type,'deploy gas',(await (c.deploymentTransaction()).wait()).gasUsed);
 let k=0;const input=()=>ethers.concat([ethers.randomBytes(20),'0x0000000000000000','0x0800',ethers.toBeHex(type,1),'0x01']);
 const L=BigInt(allowed.length);const gas=[];
 const say=async(seat,v)=>{gas.push((await (await c.answer(seat,input(),'0x00',{value:v,gasLimit:6000000})).wait()).gasUsed)};
 await say(0,L*(P.le+P.cast));for(let i=1;i<10;i++)await say(i,L*(P.le+P.cast+P.add));await say(4,L*(P.le+P.cast+P.add+P.sub));
 console.log('answer gas: first',gas[0],'next',gas[1],'changed',gas[10]);
 const r1=await (await c.closeLevel({value:L*(P.ge+P.sel),gasLimit:6000000})).wait();console.log('close gas',r1.gasUsed);
 const coder=ethers.AbiCoder.defaultAbiCoder();
 for(const bad of [4,300])try{await c.openLevel.staticCall(coder.encode(['uint256'],[bad]),'0x00');console.log('BAD: accepted level',bad)}catch(e){console.log('level',bad,'refused')}
 const r2=await (await c.openLevel(coder.encode(['uint256'],[8]),'0x00',{value:10n*P.le,gasLimit:9000000})).wait();console.log((Date.now()-T0)/1e3+'s open level gas',r2.gasUsed);
 const r3=await (await c.openMembers(coder.encode(Array(10).fill('bool'),[1,1,1,1,1,1,1,1,0,0].map(Boolean)),'0x00',{gasLimit:6000000})).wait();console.log((Date.now()-T0)/1e3+'s open members gas',r3.gasUsed,'phase',await c.phase());
 try{await c.closeLevel.staticCall();console.log('BAD: closed twice')}catch{console.log('second closing refused')}
}catch(e){console.log('ERR',e.shortMessage||e.message,e.data||e.info?.error?.data||e.cause?.message||'')}finally{process.exit(0)}
