import fs from 'fs';import solc from 'solc';import {ethers} from 'ethers';import dotenv from 'dotenv';
import path from 'path';import {fileURLToPath} from 'url';
export const here=path.dirname(fileURLToPath(import.meta.url));
dotenv.config({path:path.join(here,'../.env'),quiet:true});
export const RPC=process.env.RPC_URL||'https://bsc-testnet-rpc.publicnode.com';
export const provider=new ethers.JsonRpcProvider(RPC,97,{staticNetwork:true,batchMaxCount:1});
export function build(name,dir='contracts'){
  const src=fs.readFileSync(path.join(here,dir,name+'.sol'),'utf8');
  const o=JSON.parse(solc.compile(JSON.stringify({language:'Solidity',sources:{[name]:{content:src}},settings:{optimizer:{enabled:true,runs:200},viaIR:true,evmVersion:'cancun',outputSelection:{'*':{'*':['abi','evm.bytecode.object','evm.deployedBytecode.object']}}}})));
  const bad=(o.errors||[]).filter(e=>e.severity==='error');if(bad.length)throw new Error(bad.map(e=>e.formattedMessage).join('\n'));
  for(const w of o.errors||[])console.log(w.formattedMessage);
  const c=o.contracts[name][name];return {abi:c.abi,bytecode:'0x'+c.evm.bytecode.object};
}
// Primus prices per operation, read live
export async function prices(){const e=new ethers.Contract('0xfA1f2CF8B46BA9D0FCa7b6AD484dc69E4A0E1ceb',['function getAllOpPrices() view returns ((uint8 op,uint256 price)[] list)'],provider);
  const m=Object.fromEntries((await e.getAllOpPrices()).map(x=>[Number(x[0]),x[1]]));return {add:m[1],sub:m[2],ge:m[11],le:m[13],sel:m[15],cast:m[18]};}
