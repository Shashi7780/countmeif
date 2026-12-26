// One encrypted input from Node, without the web app: does Primus answer?
import {ethers} from 'ethers';import {provider} from './lib.mjs';import {inputProof} from './primus.mjs';
const w=new ethers.Wallet(process.env.MAIN_KEY,provider),t=Date.now();const r=await Promise.race([inputProof(w,'0xb717921F425FE4816B5ea5aCBE970dd665E23511',3,1).then(x=>'ANSWERED '+x.handle),new Promise(z=>setTimeout(()=>z('NO ANSWER after 75 s'),75000))]).catch(e=>'ERROR '+(e.shortMessage||e.message).slice(0,200));console.log(new Date().toISOString(),r,((Date.now()-t)/1e3).toFixed(0)+'s');process.exit(0)
