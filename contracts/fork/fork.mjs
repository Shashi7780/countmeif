// Runs our contract against a local copy of BNB testnet, with Primus's REAL access, fee and calculation contracts.
// Replaced by stand-ins, because only Primus can sign: its input checker, its result checker, and the GitHub proof key.
// The numbers are not really calculated here. The live run covers that.
import hre from 'hardhat';import {ethers} from 'ethers';import {standInProof} from '../scripts/proof.mjs';
const A={cv:'0x26123D7a7406c3a1D54C15C8A129f2bdB55C4dec',dec:'0x979A0Ccee4546dCDd0234db28cFf1A06DE2eb4d7'};
let bad=0;const ok=(n,x,more='')=>{if(!x)bad++;console.log((x?'pass ':'FAIL ')+n,more)};
const why=e=>e.revert?.name||e.shortMessage||e.message;
const refused=async(n,f,want)=>{try{await f();ok(n,false,'was accepted')}catch(e){const d=e.data??e.info?.error?.data?.data??e.info?.error?.data??e.error?.data;ok(n,!want||String(d).startsWith(want)||why(e).includes(want),String(d||why(e)).slice(0,74))}};
try{
 await hre.tasks.getTask('build').run({force:true,quiet:true}); // a coverage run leaves a padded copy behind
 const net=await hre.network.connect('fork');const p=new ethers.BrowserProvider(net.provider,97,{cacheTimeout:-1});
 const s=await Promise.all([...Array(6).keys()].map(i=>p.getSigner(i)));const key=ethers.hexlify(ethers.randomBytes(32));
 const decCode=await p.getCode(A.dec);const stub='0x60015f5260205ff3';await p.send('hardhat_setCode',[A.cv,stub]);
 const art=await hre.artifacts.readArtifact('Circle');const c=await (await new ethers.ContractFactory(art.abi,art.bytecode,s[0]).deploy(ethers.computeAddress(key))).waitForDeployment();
 const at=await c.getAddress();const now=async()=>(await p.getBlock('latest')).timestamp;
 const end=await now()+3600;await (await c.create('Fork test',[1,2,3,4,5],[2,3,5],end)).wait();
 const input=()=>ethers.concat([ethers.randomBytes(20),'0x0000000000000000','0x0800','0x01','0x01']);const o={gasLimit:9000000};
 const gas={};const go=async(n,t)=>{const r=await (await t).wait();gas[n]=Number(r.gasUsed);return r};
 for(let i=0;i<4;i++)await go('join',c.connect(s[i]).join(1,standInProof(key,{contract:at,circle:1,wallet:s[i].address,account:i+1,at:await now()*1000})));
 const say=async(i,n)=>{const me=c.connect(s[i]),value=await c.answerFee(1,s[i].address),h=input();
  await refused(n+': 1 wei too little is refused',()=>me.answer.staticCall(1,h,'0x00',{value:value-1n,...o}));await go(n,me.answer(1,h,'0x00',{value,...o}));ok(n+': answerFee is exact',true,ethers.formatEther(value)+' BNB')};
 await say(0,'first answer');await say(1,'next answer');await say(1,'changed answer');await say(2,'third answer');await say(3,'fourth answer');
 const acl=new ethers.Contract('0x73d8e6Aa72DFD64ADcdF388411A6EE3F3CFa98B5',['function isAllowed(bytes32,address) view returns (bool)','function allowForDecryption(bytes32[])'],p);
 const mine=await c.answerHandle(1,s[0].address);ok('sender may read their own answer',await acl.isAllowed(mine,s[0].address));ok('another person may not',!await acl.isAllowed(mine,s[1].address));
 const hs=async()=>c.getHandles(1);for(const h of (await hs())[2])ok('nobody but the contract may read a count',!await acl.isAllowed(h,s[0].address)&&await acl.isAllowed(h,at));
 await refused('a stranger cannot open an answer',()=>acl.connect(s[5]).allowForDecryption.staticCall([mine]));
 await refused('counting before the deadline',()=>c.count.staticCall(1,o),c.interface.getError('DeadlineNotPassed').selector);
 await p.send('evm_setNextBlockTimestamp',[end]);await p.send('evm_mine',[]);
 let fee=await c.countFee(1);await refused('count: 1 wei too little is refused',()=>c.count.staticCall(1,{value:fee-1n,...o}));await go('count',c.count(1,{value:fee,...o}));
 const dec=new ethers.Contract(A.dec,['function requestPublicDecryption(bytes32[],bytes) returns (uint256)'],s[5]);
 // Primus's real decryption contract decides who may ask for what
 const [lv,,counts]=await hs();const ask=h=>dec.requestPublicDecryption.staticCall([h],'0x00');
 const reason=async h=>{try{await ask(h);return 'accepted'}catch(e){return String(e.data??e.info?.error?.data?.data??e.info?.error?.data??why(e)).slice(0,10)}};
 const rl=await reason(lv),rc=await reason(counts[0]),ra=await reason(mine);ok('Primus treats the level differently from counts and answers',rl!==rc&&rc===ra,`level ${rl}, count ${rc}, answer ${ra}`);
 await refused('real result checker refuses an invented result',()=>c.openLevel.staticCall(1,ethers.toBeHex(3,32),'0x00',{value:1n,...o}));
 await refused('real result checker refuses an empty proof',()=>c.openLevel.staticCall(1,ethers.toBeHex(3,32),'0x',{value:1n,...o}));
 await p.send('hardhat_setCode',[A.dec,stub]);fee=await c.membersFee(1);
 await refused('openLevel: 1 wei too little is refused',()=>c.openLevel.staticCall(1,ethers.toBeHex(3,32),'0x00',{value:fee-1n,...o}));
 await go('openLevel',c.openLevel(1,ethers.toBeHex(3,32),'0x00',{value:fee,...o}));await p.send('hardhat_setCode',[A.dec,decCode]);
 const ms=(await hs())[1];ok('members are now openable, answers still are not',await reason(ms[0])===rl&&await reason(mine)===ra);
 await p.send('hardhat_setCode',[A.dec,stub]);await go('openMembers',c.openMembers(1,ethers.concat([1,1,1,0].map(x=>ethers.toBeHex(x,32))),'0x00'));
 ok('group formed with 3 members',(await c.getCircle(1))[7].filter(x=>x.isMember).length===3);ok('no money kept',await p.getBalance(at)===0n);console.log('gas',gas);
}catch(e){bad++;console.log('ERROR',e.stack?.split('\n').filter(l=>l.includes('fork.mjs')).join(' '),e.transaction?.data?.slice(0,10),e.action,why(e),String(e.data||e.info?.error?.data?.data||'').slice(0,200))}
console.log(bad?bad+' PROBLEMS':'all as expected');process.exit(bad?1:0);
