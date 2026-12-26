// Real compiled size under different settings, straight from the compiler. No Hardhat cache involved.
import fs from 'fs';import {createRequire} from 'module';const solc=createRequire(new URL('../../spikes/fhe/package.json',import.meta.url))('solc');
const sources=Object.fromEntries(['Circle','AccountProofs','HiddenNumbers'].map(n=>['src/'+n+'.sol',{content:fs.readFileSync(new URL(`../src/${n}.sol`,import.meta.url),'utf8')}]));
const [,,runs,ir]=process.argv;const o=JSON.parse(solc.compile(JSON.stringify({language:'Solidity',sources,settings:{optimizer:{enabled:true,runs:+runs},viaIR:ir==='1',evmVersion:'cancun',outputSelection:{'*':{'*':['evm.deployedBytecode.object']}}}})));
const e=(o.errors||[]).filter(x=>x.severity==='error');console.log('runs',runs,'viaIR',ir,e.length?e[0].message:o.contracts['src/Circle.sol'].Circle.evm.deployedBytecode.object.length/2);
