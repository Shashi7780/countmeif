// Can Primus prove the fields that tell a fork from an original? node forktest.js <gist> <label> <jsonpath>...
const path=require('path');require('dotenv').config({path:path.join(__dirname,'../.env'),quiet:true});const {PrimusCoreTLS}=require('@primuslabs/zktls-core-sdk');
(async()=>{const [,,gist,label,...paths]=process.argv;const z=new PrimusCoreTLS();await z.init(process.env.APP_ID,process.env.APP_SECRET,'wasm');
const r=z.generateRequestParams({url:'https://api.github.com/gists/'+gist,method:'GET',header:{'User-Agent':'zktls-spike'},body:''},paths.map((p,i)=>({keyName:'f'+i,parseType:'json',parsePath:p})),'0x615cdAcA2C2Cd2BFfBb23cbd8DEbca975D8822cE');
r.setAttMode({algorithmType:'proxytls'});const t=Date.now();const a=await z.startAttestation(r);console.log('RESULT',label,a.data,(Date.now()-t)+'ms');process.exit(0)})().catch(e=>{console.log('RESULT',process.argv[3],'FAILED',e.code||'',e.message||JSON.stringify(e).slice(0,200));process.exit(1)});
