import {ethers} from 'ethers';import fs from 'fs';
const T='0xb717921F425FE4816B5ea5aCBE970dd665E23511',R='0x091bBa6Ae15DBE0b9132A2951f059EaB2588E160';
const live=JSON.parse(fs.readFileSync(new URL('../../contracts/results/live-test-copy.json',import.meta.url)));
const h=live.steps.find(s=>/A open level/.test(s.name)).tx;
for(const [n,u] of [['publicnode','https://bsc-testnet-rpc.publicnode.com'],['bnbchain','https://data-seed-prebsc-1-s1.bnbchain.org:8545'],['bnb-2-s1','https://data-seed-prebsc-2-s1.bnbchain.org:8545'],['drpc','https://bsc-testnet.drpc.org'],['blockpi','https://bsc-testnet.public.blastapi.io'],['bnbt','https://bsc-testnet.bnbchain.org']]){
 const p=new ethers.JsonRpcProvider(u,97,{staticNetwork:true,batchMaxCount:1});const T1=(x)=>Promise.race([x,new Promise((_,r)=>setTimeout(()=>r(new Error('slow')),9000))]).catch(e=>'ERR '+(e.error?.message||e.shortMessage||e.message).slice(0,90));
 const b=await T1(p.getBlockNumber());const tx=await T1(p.getTransaction(h));const rc=await T1(p.getTransactionReceipt(h));
 const o=[n,'block',b,'| old tx',tx?.hash?'yes '+tx.blockNumber:tx,'| receipt',rc?.logs?.length??rc];
 for(const span of [1000,5000,49000]){const from=tx?.blockNumber??b-20000;const l=await T1(p.getLogs({address:T,fromBlock:from-span,toBlock:from}));o.push('| logs',span,Array.isArray(l)?l.length:l)}
 console.log(...o);}
process.exit(0)
