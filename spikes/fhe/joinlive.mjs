// Real testnet. Uses three fresh real proofs: own gist, own gist for another wallet, someone else's gist.
import {build,provider} from './lib.mjs';import {ethers} from 'ethers';import fs from 'fs';
const me=new ethers.Wallet(process.env.MAIN_KEY,provider),other=new ethers.Wallet(process.env.OTHER_KEY,provider);
const c=new ethers.Contract('0x944be903653Cb6510DBC6Ad0B04a2a5496621F4E',build('AccountCheck','../zktls/contracts').abi,me);
const P=n=>{const a=JSON.parse(fs.readFileSync(new URL(`../zktls/results/core-${n}.json`,import.meta.url)));return {gist:a.request.url.split('/').pop(),id:BigInt(JSON.parse(a.data).ownerId),ts:a.timestamp,sig:a.signatures[0],text:JSON.parse(a.data).description}};
// core-someone-else.json is not in the repository, because it holds another person's gist. Make one with prove-core.js.
const [mine,oth,octo]=['own','own-otherwallet','someone-else'].map(P);
let n=Number(await c.circles());
if(n===1){const r=await (await c.create([mine.id,octo.id])).wait();console.log('circle 2 tx',r.hash);n=2}
if(n===2){const r=await (await c.create([mine.id])).wait();console.log('circle 3 tx',r.hash)}
const tryit=async(name,want,k,circle,id,p)=>{let g='accepted';try{await k.join.staticCall(circle,id,p.gist,p.ts,p.sig)}catch(e){g=e.revert?.name||e.shortMessage}console.log((g===want?'pass ':'FAIL ')+name+': '+g)};
const o=c.connect(other),N='NotSignedByPrimus';
for(const [w,p] of [[me,mine],[other,oth],[me,octo]])console.log('signature is really from Primus:',await c.signerFor(w.address,p.text,p.id,p.gist,p.ts,p.sig)===await c.primusSigner());
await tryit('own proof (control)','accepted',c,2,mine.id,mine);
await tryit('own proof copied by another wallet',N,o,2,mine.id,mine);
await tryit('new real proof of your gist, made for another wallet',N,o,2,mine.id,oth);
await tryit("someone else's gist, their account",N,c,2,octo.id,octo);
await tryit("someone else's gist, claimed as you",N,c,2,mine.id,octo);
await tryit("your gist, claimed as someone else",N,c,2,octo.id,mine);
await tryit('own proof in another circle',N,c,3,mine.id,mine);
await tryit('account not invited (circle 1)','NotInvited',c,1,mine.id,mine);
const r=await (await c.join(2,mine.id,mine.gist,mine.ts,mine.sig)).wait();
console.log('JOINED tx',r.hash,'status',r.status,'gas',r.gasUsed,'cost',ethers.formatEther(r.fee));
console.log('contract says wallet of account:',await c.walletOf(2,mine.id)===me.address);
await tryit('same proof again','AccountAlreadyUsed',c,2,mine.id,mine);
