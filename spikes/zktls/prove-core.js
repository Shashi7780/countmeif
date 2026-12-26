// Spike A, second route: App ID route, because Primus's only Network machine on chain 97 is down.
// node prove-core.js <gist id> <wallet the proof is for>
const path=require('path');require('dotenv').config({path:path.join(__dirname,'../.env'),quiet:true});
const fs=require('fs'),{PrimusCoreTLS}=require('@primuslabs/zktls-core-sdk');
(async()=>{const [,,gist,who,name]=process.argv;if(!/^[0-9a-f]{20,40}$/.test(gist||''))throw new Error('give a gist id');if(!/^0x[0-9a-fA-F]{40}$/.test(who||''))throw new Error('give a wallet address');
 let {APP_ID:id,APP_SECRET:sec}=process.env;if(!id||!sec)throw new Error('APP_ID or APP_SECRET is missing in spikes/.env');
 if(/^0x[0-9a-f]{63}$/i.test(sec)){sec='0x0'+sec.slice(2);console.log('note: the secret was missing its leading zero, fixed in memory')}
 if(!/^0x[0-9a-f]{64}$/i.test(sec))throw new Error('APP_SECRET does not look like a 32-byte key (length '+sec.length+')');
 const t0=Date.now(),t=()=>((Date.now()-t0)/1000).toFixed(1)+'s';const z=new PrimusCoreTLS();await z.init(id,sec,'wasm');console.log('init',t());
 const r=z.generateRequestParams({url:'https://api.github.com/gists/'+gist,method:'GET',header:{'User-Agent':'zktls-spike',Accept:'application/vnd.github+json'},body:''},
  [{keyName:'ownerId',parseType:'json',parsePath:'$.owner.id'},{keyName:'description',parseType:'json',parsePath:'$.description'}],who);
 r.setAttMode({algorithmType:'proxytls'});const a=await z.startAttestation(r);console.log('proof after',t());console.log(JSON.stringify(a,null,1));console.log('kit says valid:',z.verifyAttestation(a));
 fs.mkdirSync(path.join(__dirname,'results'),{recursive:true});fs.writeFileSync(path.join(__dirname,'results','core-'+(name||gist)+'.json'),JSON.stringify(a,null,1));process.exit(0);
})().catch(e=>{console.log('FAILED',e.code||'',e.message||e,JSON.stringify(e.data||'').slice(0,300));process.exit(1)});
