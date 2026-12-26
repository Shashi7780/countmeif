// LOCAL SIMULATION. A key made here stands in for Primus, so every refusal can be tested one difference at a time.
// The hash comes from Primus's own kit, not from our contract.
import hre from 'hardhat';import {build} from './lib.mjs';import {ethers} from 'ethers';import {createRequire} from 'module';
const kit=createRequire(new URL('../zktls/package.json',import.meta.url))('@primuslabs/zktls-core-sdk/dist/utils.js');
let bad=0;try{
const net=await hre.network.connect('plain');const p=new ethers.BrowserProvider(net.provider,97,{cacheTimeout:-1});
const [a,b]=[await p.getSigner(0),await p.getSigner(1)];const fake=ethers.Wallet.createRandom(),evil=ethers.Wallet.createRandom();
const k=build('AccountCheck','../zktls/contracts');const c=await (await new ethers.ContractFactory(k.abi,k.bytecode,a).deploy(fake.address)).waitForDeployment();
await (await c.create([1001,1002])).wait();await (await c.create([1001])).wait();
const other=await (await new ethers.ContractFactory(k.abi,k.bytecode,a).deploy(fake.address)).waitForDeployment();
const G='aa5a315d61ae9438b18d00000000abcd';const now=async()=>(await p.getBlock('latest')).timestamp*1000;
const make=async(o={})=>{const w=o.wallet??a.address,acct=o.account??1001,ts=o.ts??await now();const desc=o.desc??await c.textFor(1,w);
 const att={recipient:o.recipient??w,request:{url:o.url??'https://api.github.com/gists/'+G,header:'',method:o.method??'GET',body:o.body??''},
  reponseResolve:o.resp??[{keyName:'ownerId',parseType:'',parsePath:'$.owner.id'},{keyName:'description',parseType:'',parsePath:'$.description'}],
  data:o.data??JSON.stringify({description:desc,ownerId:String(acct)}),attConditions:o.cond??'[{"op":"REVEAL_STRING","field":"$.owner.id","reveal_id":"ownerId"},{"op":"REVEAL_STRING","field":"$.description","reveal_id":"description"}]',
  timestamp:ts,additionParams:o.add??'{"algorithmType":"proxytls"}'};
 return {ts,sig:(o.key??fake).signingKey.sign(kit.encodeAttestation(att)).serialized}};
const go=async(name,want,o={},call={})=>{const m=await make(o);let got='accepted';try{await (call.as??c).join.staticCall(call.circle??1,call.account??1001,call.gist??G,call.ts??m.ts,call.sig?call.sig(m.sig):m.sig)}catch(e){got=e.revert?.name||c.interface.parseError(e.data??e.info?.error?.data?.data??e.info?.error?.data??'0x')?.name||e.shortMessage}
 const ok=got===want;if(!ok)bad++;console.log((ok?'pass ':'FAIL ')+name+': '+got)};
const N='NotSignedByPrimus';
await go('correct proof (control)','accepted');
await go('second invited account (control)','accepted',{account:1002},{account:1002});
await go('signed by another key',N,{key:evil});
await go("someone else's gist, wrong owner",N,{account:1002});
await go('account not invited','NotInvited',{account:1003},{account:1003});
await go('copied by another wallet',N,{},{as:c.connect(b)});
await go('gist names another wallet',N,{desc:await c.textFor(1,b.address)});
await go('proof made for another wallet',N,{recipient:b.address});
await go('proof used in another circle',N,{},{circle:2});
await go('gist for another contract',N,{desc:await other.textFor(1,a.address)});
await go('old proof','ProofTooOld',{ts:await now()-16*60e3});
await go('proof 14 min old (control)','accepted',{ts:await now()-14*60e3});
await go('proof from the future','ProofFromFuture',{ts:await now()+5*60e3});
await go('changed time',N,{},{ts:await now()-60e3});
await go('another website',N,{url:'https://evil.example/gists/'+G});
await go('another gist than signed',N,{},{gist:G.replace('a','b')});
await go('gist id with a path in it','BadGistId',{},{gist:'../../users/evil00000000'});
await go('POST instead of GET',N,{method:'POST'});
await go('request with a body',N,{body:'x'});
await go('owner field read from elsewhere',N,{resp:[{keyName:'ownerId',parseType:'',parsePath:'$.history[0].user.id'},{keyName:'description',parseType:'',parsePath:'$.description'}]});
await go('hash instead of plain value',N,{cond:'[]'});
await go('another proof mode',N,{add:'{"algorithmType":"mpctls"}'});
const t=await c.textFor(1,a.address);
await go('quotes in description, escaped',N,{desc:t+'","ownerId":"1001',account:1003});
await go('quotes in description, not escaped',N,{data:`{"description":"${t}","ownerId":"1001"}","ownerId":"1003"}`});
await go('extra text after the right text',N,{desc:t+' hi'});
await go('cut signature',N,{},{sig:s=>s.slice(0,-2)});
await go('mirrored signature',N,{},{sig:s=>{const x=ethers.Signature.from(s);const n=0xFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFEBAAEDCE6AF48A03BBFD25E8CD0364141n;return ethers.concat([x.r,ethers.toBeHex(n-BigInt(x.s),32),x.v===27?'0x1c':'0x1b'])}});
const m=await make();const r=await (await c.join(1,1001,G,m.ts,m.sig)).wait();console.log('join gas',r.gasUsed);
await go('same proof again','AccountAlreadyUsed');
await go('same account, another wallet','AccountAlreadyUsed',{wallet:b.address},{as:c.connect(b)});
await go('same wallet, another account','WalletAlreadyUsed',{account:1002},{account:1002});
await go('same account in another circle (control)','accepted',{desc:await c.textFor(2,a.address)},{circle:2});
}catch(e){bad++;console.log('ERR',e.shortMessage||e.message)}
console.log(bad?bad+' PROBLEMS':'all as expected');process.exit(bad?1:0);
