import fs from 'fs';import path from 'path';import {fileURLToPath} from 'url';import {chromium} from 'playwright-core';import {ethers} from 'ethers';
import {standInProof} from '../../../contracts/scripts/proof.mjs';
export {chromium,ethers,standInProof};
export const root=path.join(path.dirname(fileURLToPath(import.meta.url)),'../..'),COPY='0xb717921F425FE4816B5ea5aCBE970dd665E23511',REAL='0x091bBa6Ae15DBE0b9132A2951f059EaB2588E160';
export const abi=JSON.parse(fs.readFileSync(path.join(root,'lib/circle-abi.json')));
export const rpcs=['https://bsc-testnet-rpc.publicnode.com','https://data-seed-prebsc-1-s1.bnbchain.org:8545'].map(u=>new ethers.JsonRpcProvider(u,97,{staticNetwork:true,batchMaxCount:1}));
export const sleep=ms=>new Promise(r=>setTimeout(r,ms));
const env=()=>Object.fromEntries(fs.readFileSync(path.join(root,'../spikes/.env'),'utf8').split(/\r?\n/).filter(l=>/^[A-Z_]+=/.test(l)).map(l=>[l.slice(0,l.indexOf('=')),l.slice(l.indexOf('=')+1)]));
export const keys=()=>{const M=env().MAIN_KEY;return {main:new ethers.Wallet(M),proof:ethers.id('test copy proof key'+M),seat:i=>new ethers.Wallet(ethers.id(`test seat ${i} `+M))}};
const first=async f=>{let e;for(const p of rpcs)try{return await f(p)}catch(x){e=x}throw e};
/** Signs and sends to both free servers, and sends the same bytes again until it is mined. */
const used=new Map();
export async function push(w,t){
  const [nonce,fee]=await Promise.all([Promise.all(rpcs.map(p=>p.getTransactionCount(w.address,'pending').catch(()=>0))).then(a=>Math.max(...a,used.get(w.address)??0)),first(p=>p.getFeeData())]);
  used.set(w.address,nonce+1);setTimeout(()=>used.delete(w.address),25000).unref();
  const gasLimit=t.gas?BigInt(t.gas):(await first(p=>p.estimateGas({...t,from:w.address})))*13n/10n;
  const raw=await w.signTransaction({to:t.to,data:t.data??'0x',value:t.value??0n,nonce,gasLimit,gasPrice:fee.gasPrice,chainId:97,type:0}),hash=ethers.keccak256(raw);
  const go=()=>Promise.allSettled(rpcs.map(p=>p.send('eth_sendRawTransaction',[raw])));await go();
  (async()=>{for(let i=0;i<20;i++){await sleep(4000);if(await rpcs[1].getTransactionReceipt(hash).catch(()=>null))return;await go()}})();return hash;
}
export const mined=async h=>{for(let i=0;i<60;i++){for(const p of rpcs){const r=await p.getTransactionReceipt(h).catch(()=>null);if(r){if(!r.status)throw new Error('reverted '+h);return r}}await sleep(1200)}throw new Error('not mined '+h)};
/** A wallet for tests. Signs with a test key outside the page, the way a real wallet does. `plan` can refuse things. */
export async function wallet(ctx,w,plan={}){
  plan.chain??='0x61';plan.log=[];
  await ctx.exposeFunction('__wallet',async(method,params)=>{plan.log.push({method,params});const no=(code,message)=>({error:{code,message}});
    try{switch(method){
      case 'eth_requestAccounts':case 'eth_accounts':return {ok:[w.address]};
      case 'eth_chainId':return {ok:plan.chain};
      case 'wallet_switchEthereumChain':if(plan.refuseSwitch)return no(4001,'no');plan.chain=params[0].chainId;return {ok:null};
      case 'eth_sendTransaction':{if(plan.reject>0){plan.reject--;return no(4001,'User rejected')}if(plan.hold)await plan.hold();const t=params[0];if(plan.fake)return {ok:'0x'+'cd'.repeat(32)};const h=await push(w,{to:t.to,data:t.data,value:BigInt(t.value||0),gas:t.gas});if(plan.lose>0){plan.lose--;return no(-32000,'connection lost')}return {ok:h}}
      case 'eth_signTypedData_v4':{if(plan.reject>0){plan.reject--;return no(4001,'User rejected')}const d=JSON.parse(params[1]);delete d.types.EIP712Domain;return {ok:await w.signTypedData(d.domain,d.types,d.message)}}
      default:return {ok:await first(p=>p.send(method,params??[]))}}}catch(e){return no(-32000,String(e.message).slice(0,200))}});
  await ctx.addInitScript(()=>{const p={request:async({method,params})=>{const r=await window.__wallet(method,params);if(r.error)throw Object.assign(new Error(r.error.message),r.error);if(method==='wallet_switchEthereumChain')(p.f.chainChanged||[]).forEach(f=>f(params[0].chainId));return r.ok},f:{},on(e,f){(this.f[e]??=[]).push(f)},removeListener(e,f){this.f[e]=(this.f[e]||[]).filter(x=>x!==f)}};
    const say=()=>window.dispatchEvent(new CustomEvent('eip6963:announceProvider',{detail:Object.freeze({info:{uuid:'t',name:'Test Wallet',icon:'data:,',rdns:'test.wallet'},provider:p})}));window.addEventListener('eip6963:requestProvider',say);say()});
  return plan;
}
export const people=['mira_k','jonas_w','tolu_a','priya_d','chen_li','sofia_r','omar_h','kasia_n','lena_b','ben_t'].map(x=>x.replace('_','-'));
/** Test accounts 1 to 10 are made up, so GitHub's answers about them are made up too. Everything else stays real. */
export async function madeUpGitHub(ctx,{contract=COPY,gist}={}){
  const json=(r,b,status=200)=>r.fulfill({status,contentType:'application/json',headers:{'access-control-allow-origin':'*','cross-origin-resource-policy':'cross-origin'},body:JSON.stringify(b)});
  await ctx.route('**/api/names*',r=>json(r,Object.fromEntries(new URL(r.request().url()).searchParams.get('ids').split(',').filter(i=>people[i-1]).map(i=>[i,people[i-1]]))));
  await ctx.route('https://api.github.com/users/*',r=>{const n=decodeURIComponent(r.request().url().split('/').pop()),i=people.findIndex(p=>p.toLowerCase()===n.toLowerCase());return i<0?json(r,{message:'Not Found'},404):json(r,{id:i+1,login:people[i],type:'User'})});
  if(gist)await ctx.route('https://api.github.com/gists/*',r=>{const g=gist(r.request().url().split('/').pop());return json(r,g??{message:'Not Found'},g?200:404)});
}
export const gistBy=(account,text,x={})=>({owner:{id:account,login:people[account-1]},description:text,created_at:'2026-12-26T18:37:49Z',history:[{user:{id:account},committed_at:'2026-12-26T18:37:49Z'}],...x});
const open_=()=>chromium.launch({channel:'msedge',headless:true});
// Every page runs in UTC, so pictures do not depend on where they were taken.
export const launch=async(...a)=>{const b=await open_(...a),n=b.newContext.bind(b);b.newContext=o=>n({timezoneId:'UTC',...o});return b};
export const results=[];export const check=(name,ok,extra='')=>{results.push({name,ok:!!ok});console.log(ok?'pass':'FAIL',name,extra)};
