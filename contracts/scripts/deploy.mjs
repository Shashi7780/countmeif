// Deploys the real Circle to BNB testnet and asks Sourcify to verify the source. Testnet only: the contract refuses any other chain.
import fs from 'fs';import {ethers} from 'ethers';import {provider} from '../../spikes/fhe/lib.mjs';import {REAL_SIGNER} from './proof.mjs';
const rd=p=>JSON.parse(fs.readFileSync(new URL(p,import.meta.url)));const art=rd('../artifacts/src/Circle.sol/Circle.json');
const F='../deployments/97.json';let d=fs.existsSync(new URL(F,import.meta.url))?rd(F):null;
if(!d){const w=new ethers.Wallet(process.env.OTHER_KEY,provider);const c=await new ethers.ContractFactory(art.abi,art.bytecode,w).deploy(REAL_SIGNER);const r=await c.deploymentTransaction().wait();
 d={chainId:97,contract:'Circle',address:await c.getAddress(),tx:r.hash,block:r.blockNumber,primusSigner:REAL_SIGNER,gas:Number(r.gasUsed)};fs.mkdirSync(new URL('../deployments/',import.meta.url),{recursive:true});fs.writeFileSync(new URL(F,import.meta.url),JSON.stringify(d,null,1))}
console.log(d);const c=new ethers.Contract(d.address,art.abi,provider);console.log('signer',await c.PRIMUS_SIGNER(),'circles',await c.circleCount());
const info=rd(`../artifacts/build-info/${art.buildInfoId}.json`);const name=Object.keys(info.input.sources).find(s=>s.endsWith('src/Circle.sol'));
for(const s of Object.keys(info.input.sources))if(!s.includes('/src/'))delete info.input.sources[s]; // tests stay here
const post=await fetch(`https://sourcify.dev/server/v2/verify/97/${d.address}`,{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({stdJsonInput:info.input,compilerVersion:info.solcLongVersion,contractIdentifier:`${name}:Circle`,creationTransactionHash:d.tx})});
const j=await post.json();console.log('verify',post.status,JSON.stringify(j).slice(0,300));
for(let i=0;j.verificationId&&i<12;i++){await new Promise(z=>setTimeout(z,3000));const s=await (await fetch(`https://sourcify.dev/server/v2/verify/${j.verificationId}`)).json();if(s.isJobCompleted){console.log(JSON.stringify(s.contract||s),JSON.stringify(s.error||'').slice(0,400));break}}

// Is this the same program as the test copy that ran the live circles? Compared without the source fingerprint at the end and the trusted key.
const live=rd('../results/live-test-copy.json').contract;const k=new ethers.Contract(live,art.abi,provider);const strip=async(a,s)=>{const x=(await provider.getCode(a)).toLowerCase();const m=parseInt(x.slice(-4),16)*2+4;return x.slice(0,-m).replaceAll(s.slice(2).toLowerCase(),'KEY')};
console.log('same program as the live test copy',live,await strip(d.address,d.primusSigner)===await strip(live,await k.PRIMUS_SIGNER()));process.exit(0);
