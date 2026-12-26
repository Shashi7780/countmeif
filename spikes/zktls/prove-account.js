// Real Primus proof with the anti-fork fields. node prove-account.js <gist id> <wallet> <save as>
const path=require('path');require('dotenv').config({path:path.join(__dirname,'../.env'),quiet:true});const fs=require('fs');
const {PrimusCoreTLS}=require('@primuslabs/zktls-core-sdk');const {ethers}=require('ethers');const {encodeAttestation}=require('@primuslabs/zktls-core-sdk/dist/utils.js');
const F=[['account','$.owner.id'],['author','$.history[0].user.id'],['committed','$.history[0].committed_at'],['created','$.created_at'],['text','$.description']];
(async()=>{const [,,gist,who,name]=process.argv;if(!/^[0-9a-f]{20,40}$/.test(gist||'')||!/^0x[0-9a-fA-F]{40}$/.test(who||'')||!/^[\w-]+$/.test(name||''))throw new Error('give a gist id, a wallet and a name');
 const z=new PrimusCoreTLS();await z.init(process.env.APP_ID,process.env.APP_SECRET,'wasm');
 const r=z.generateRequestParams({url:'https://api.github.com/gists/'+gist,method:'GET',header:{'User-Agent':'countmeif',Accept:'application/vnd.github+json'},body:''},F.map(([keyName,parsePath])=>({keyName,parseType:'json',parsePath})),who);
 r.setAttMode({algorithmType:'proxytls'});const t=Date.now(),a=await z.startAttestation(r);console.log('proof in',Date.now()-t,'ms');
 console.log(a.data);console.log(a.attConditions);console.log(JSON.stringify(a.reponseResolve));console.log(a.additionParams);
 // same layout as our contract
 const k=s=>ethers.utils.keccak256(ethers.utils.toUtf8Bytes(s)),d=JSON.parse(a.data);
 const data=`{"account":"${d.account}","author":"${d.account}","committed":"${d.created}","created":"${d.created}","text":"${d.text}"}`;
 const cond=JSON.stringify(F.map(([n,p])=>({op:'REVEAL_STRING',field:p,reveal_id:n})));
 const h=ethers.utils.solidityKeccak256(['address','bytes32','bytes32','string','string','uint64','string'],[who,k('https://api.github.com/gists/'+gist+'GET'),k(F.flat().join('')),data,cond,a.timestamp,'{"algorithmType":"proxytls"}']);
 console.log('RESULT',name,'our layout equals Primus kit:',h===encodeAttestation(a),'| signer from our layout:',ethers.utils.recoverAddress(h,a.signatures[0]));
 fs.writeFileSync(path.join(__dirname,'results','account-'+name+'.json'),JSON.stringify(a,null,1));process.exit(0)})().catch(e=>{console.log('FAILED',e.code||'',e.message||JSON.stringify(e).slice(0,300));process.exit(1)});
