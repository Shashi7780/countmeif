// Is Primus answering? One encrypted input made in Node by Primus's own kit, not by the web app. Costs about 0.0001 test BNB.
import {createRequire} from 'module';import {pathToFileURL} from 'url';import {keys,push,mined,rpcs,ethers,COPY,root,sleep} from './lib.mjs';
const w=keys().main,t0=Date.now(),{encrypt}=await import(pathToFileURL(root+'/../spikes/fhe/primus.mjs')).then(m=>m);
const ct=await encrypt(w,COPY,3,1).catch(e=>{console.log('encrypt failed',e.message.slice(0,200));process.exit(1)});
const data=ct?.ciphertext??ct?.ct??ct;const I=new ethers.Interface(['function requestVerifyProof(uint256,address,address,bytes,bytes) returns (uint256)']),CV='0x26123D7a7406c3a1D54C15C8A129f2bdB55C4dec';
const h=await push(w,{to:CV,data:I.encodeFunctionData('requestVerifyProof',[97,COPY,w.address,data,'0x00'])});const r=await mined(h),id=BigInt(r.logs.find(l=>l.topics[0]===ethers.id('VerifyProofRequest(uint256,uint256,address,address,bytes,bytes)')).topics[1]);
console.log(new Date().toISOString(),'request',id,'from Node, tx',h,'bytes',(ethers.hexlify(data).length-2)/2);
for(let i=0;i<25;i++){await sleep(2000);const l=await rpcs[0].getLogs({address:CV,fromBlock:r.blockNumber,toBlock:'latest',topics:[ethers.id('VerifyProofResponseConsensus(uint256,bytes32[],bytes[])'),ethers.toBeHex(id,32)]}).catch(()=>[]);if(l.length){console.log('ANSWERED after',l[0].blockNumber-r.blockNumber,'blocks');process.exit(0)}}
console.log('NO ANSWER after 50 s');process.exit(0)
