// Spike A, step 1: a real Primus proof of a public GitHub gist. No GitHub token, no App Secret.
// node prove.js <gist id> [wallet the proof is for]
const path=require('path');require('dotenv').config({path:path.join(__dirname,'../.env'),quiet:true});
const fs=require('fs'),{ethers}=require('ethers'),{PrimusNetwork}=require('@primuslabs/network-core-sdk');
(async()=>{const gist=process.argv[2];if(!/^[0-9a-f]{20,40}$/.test(gist||''))throw new Error('give a gist id');
 const provider=new ethers.providers.StaticJsonRpcProvider(process.env.RPC_URL||'https://bsc-testnet-rpc.publicnode.com',97);
 const w=new ethers.Wallet(process.env.MAIN_KEY,provider),address=process.argv[3]||w.address;const t0=Date.now(),t=()=>((Date.now()-t0)/1000).toFixed(1)+'s';
 const net=new PrimusNetwork();console.log('init',await net.init(w,97,'wasm'),t());
 const task=await net.submitTask({address});console.log('task',task,t());
 const requests=[{url:'https://api.github.com/gists/'+gist,method:'GET',header:{'User-Agent':'zktls-spike',Accept:'application/vnd.github+json'},body:''}];
 const responseResolves=[[{keyName:'ownerId',parseType:'json',parsePath:'$.owner.id'},{keyName:'description',parseType:'json',parsePath:'$.description'}]];
 const res=await net.attest({address,...task,requests,responseResolves});console.log('attested',t());console.log(JSON.stringify(res,null,1));
 const done=await net.verifyAndPollTaskResult({taskId:res[0].taskId,reportTxHash:res[0].reportTxHash});console.log('on chain',t());
 fs.mkdirSync(path.join(__dirname,'results'),{recursive:true});fs.writeFileSync(path.join(__dirname,'results',gist+'.json'),JSON.stringify({task,res,done},null,1));process.exit(0);
})().catch(e=>{console.log('FAILED',e.code||'',e.message||e,JSON.stringify(e.data||e.error||'').slice(0,400));process.exit(1)});
