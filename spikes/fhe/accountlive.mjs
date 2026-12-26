// Real testnet. node accountlive.mjs deploy | node accountlive.mjs check <contract>
import {build,provider} from './lib.mjs';import {ethers} from 'ethers';import fs from 'fs';
const me=new ethers.Wallet(process.env.MAIN_KEY,provider);const k=build('AccountCheck','../zktls/contracts');
const SIGNER='0x5Ed3176045F68617B0958a61ac1868875C98C14d';let at=process.argv[3];
if(process.argv[2]==='deploy'){const d=await new ethers.ContractFactory(k.abi,k.bytecode,me).deploy(SIGNER);await d.waitForDeployment();at=await d.getAddress();
 const r=await d.deploymentTransaction().wait();console.log('contract',at,'tx',r.hash,'gas',r.gasUsed);
 const q=await (await d.create([583231])).wait();console.log('circle 1 invites account 583231, tx',q.hash)}
const c=new ethers.Contract(at,k.abi,me);const p=JSON.parse(fs.readFileSync(new URL('../zktls/results/core-6cad326836d38bd3a7ae.json',import.meta.url)));
const G='6cad326836d38bd3a7ae',sig=p.signatures[0];const s=(d,a,t=p.timestamp)=>c.signerFor(me.address,d,a,G,t,sig);
console.log('signer kept in contract  ',await c.primusSigner());
console.log('real proof, true contents',await s('Hello world!',583231));
console.log('owner changed            ',await s('Hello world!',583232));
console.log('text changed             ',await s('Hello world?',583231));
console.log('time changed             ',await s('Hello world!',583231,p.timestamp+1));
try{await c.join.staticCall(1,583231,G,p.timestamp,sig);console.log('PROBLEM: joined')}catch(e){console.log('join with a gist that lacks the text:',e.revert?.name||e.shortMessage)}
console.log('text for circle 2:',await c.textFor(2,me.address));console.log('balance',ethers.formatEther(await provider.getBalance(me.address)));
