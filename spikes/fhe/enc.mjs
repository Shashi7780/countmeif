// Encrypts one answer through Primus's service. No transaction from us.
import {provider} from './lib.mjs';import {ethers} from 'ethers';import {FheTransformSDK} from '@primuslabs/fhetransform-sdk';
const signer=new ethers.Wallet(process.env.MAIN_KEY,provider);const ev=[];
const sdk=new FheTransformSDK({provider,signer,onEvent:e=>ev.push(e.type+(e.durationMs?`(${Math.round(e.durationMs)}ms)`:''))});
const t=Date.now();const type=Number(process.argv[2]||1);
try{const r=await sdk.encrypt({payloads:{value:8,fheType:type},contractAddress:ethers.Wallet.createRandom().address,userAddress:signer.address});
console.log('type',type,'OK',Date.now()-t,'ms',r.encryptedValues, 'proof bytes',r.inputProof.length/2-1);}
catch(e){console.log('type',type,'FAILED',Date.now()-t,'ms',e.code,e.message,e.cause?.message||'')}
console.log(ev.join(' '));process.exit(0);
