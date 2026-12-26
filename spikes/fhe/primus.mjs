// Both Primus requests sent from OUR wallet, because Primus's testnet helper wallet has no gas.
// The answers still come from Primus's machines and are checked by Primus's contracts.
import {provider,here} from './lib.mjs';import {ethers} from 'ethers';import path from 'path';import {pathToFileURL} from 'url';
import {FheTransformSDK} from '@primuslabs/fhetransform-sdk';
const D=path.join(here,'node_modules/@primuslabs/fhetransform-sdk/dist/');const imp=f=>import(pathToFileURL(D+f));
export const A={cv:'0x26123D7a7406c3a1D54C15C8A129f2bdB55C4dec',dec:'0x979A0Ccee4546dCDd0234db28cFf1A06DE2eb4d7',acl:'0x73d8e6Aa72DFD64ADcdF388411A6EE3F3CFa98B5',exec:'0xfA1f2CF8B46BA9D0FCa7b6AD484dc69E4A0E1ceb'};
const cvI=new ethers.Interface(['function requestVerifyProof(uint256 chainId,address contractAddress,address userAddress,bytes ciphertextWithZKProof,bytes extraData) returns (uint256)','event VerifyProofRequest(uint256 indexed zkProofId,uint256 indexed chainId,address contractAddress,address userAddress,bytes ciphertextWithZKProof,bytes extraData)','event VerifyProofResponseConsensus(uint256 indexed zkProofId,bytes32[] ctHandles,bytes[] signatures)','event RejectProofResponse(uint256 indexed zkProofId)']);
const decI=new ethers.Interface(['function requestPublicDecryption(bytes32[] ctHandles,bytes extraData) returns (uint256)','function isPublicDecryptionReady(bytes32[] ctHandles,bytes) view returns (bool)','event PublicDecryptionRequest(uint256 indexed requestID,(bytes32 ctHandleOrJobId,bytes32 ciphertextDigest,address[] alphatrionTxSenderAddresses)[] ciphertextDigestInfo,address contractCaller,bytes extraData)','event PublicDecryptionResponse(uint256 indexed requestID,bytes decryptedResult,bytes[] signatures,bytes extraData)','event PublicDecryptionResponseCall(uint256 indexed requestID,bytes decryptedResult,bytes signature,address kmsTxSender,bytes extraData)']);
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
async function waitLog(address,iface,name,id,from,ms){const topic=iface.getEvent(name).topicHash,t0=Date.now();
  while(Date.now()-t0<ms){const l=await provider.getLogs({address,fromBlock:from,toBlock:'latest',topics:[topic,ethers.toBeHex(id,32)]}).catch(()=>[]);if(l.length)return iface.parseLog(l[0]);await sleep(1500);}
  throw new Error(`no ${name} for request ${id} after ${ms/1000}s`);}
let pk;
export async function encrypt(signer,contract,value,type){
  const [{getOrFetchPublickey},{encryptWithZk},{getMetadata},{encodeProofData}]=await parts();
  const sdk=new FheTransformSDK({provider,signer});const t0=Date.now();
  pk??=getOrFetchPublickey(sdk.jazz,{isMock:false});const pks=await pk;
  const ct=await encryptWithZk({payloads:[{value,fheType:type}],pks,metadata:getMetadata({chainId:97n,aclAddress:A.acl,contractAddress:contract,userAddress:signer.address})});
  const tEnc=Date.now()-t0;
  return {ct,bytes:ct.length,tEnc,encodeProofData};
}
let cached;async function parts(){if(cached)return cached;const fs=await import('fs');const find=n=>{const walk=d=>fs.readdirSync(d,{withFileTypes:true}).flatMap(e=>e.isDirectory()?walk(d+'/'+e.name):e.name.endsWith('.js')?[d+'/'+e.name]:[]);
  const f=walk(D).find(f=>new RegExp('export (async )?function '+n+'\\b').test(fs.readFileSync(f,'utf8')));if(!f)throw new Error('SDK part missing: '+n);return import(pathToFileURL(f));};
  return cached=await Promise.all(['getOrFetchPublickey','encryptWithZk','getMetadata','encodeProofData'].map(find));}
export async function inputProof(signer,contract,value,type,over={}){
  const e=await encrypt(signer,contract,value,type);const c=new ethers.Contract(A.cv,cvI,signer);const t0=Date.now();
  const rc=await (await c.requestVerifyProof(97,contract,signer.address,e.ct,'0x00',over)).wait();
  const id=rc.logs.map(l=>{try{return cvI.parseLog(l)}catch{}}).find(x=>x?.name==='VerifyProofRequest').args[0];
  const r=await waitLog(A.cv,cvI,'VerifyProofResponseConsensus',id,rc.blockNumber,90000);
  const handles=[...r.args[1]],sigs=[...r.args[2]];
  return {handle:handles[0],proof:ethers.hexlify(e.encodeProofData(handles,sigs,ethers.getBytes('0x00'))),tx:rc.hash,gas:rc.gasUsed,bytes:e.bytes,tEnc:e.tEnc,tWait:Date.now()-t0};
}
export async function publicOpen(signer,handles){
  const c=new ethers.Contract(A.dec,decI,signer);const t0=Date.now();
  while(!(await c.isPublicDecryptionReady(handles,'0x'))){if(Date.now()-t0>120000)throw new Error('ciphertext not ready after 120s');await sleep(1500);}
  const tReady=Date.now()-t0;const rc=await (await c.requestPublicDecryption(handles,'0x00')).wait();
  const id=rc.logs.map(l=>{try{return decI.parseLog(l)}catch{}}).find(x=>x?.name==='PublicDecryptionRequest').args[0];
  const r=await waitLog(A.dec,decI,'PublicDecryptionResponse',id,rc.blockNumber,120000);const sigs=[...r.args[2]];
  return {result:r.args[1],proof:ethers.concat([ethers.toBeHex(sigs.length,1),...sigs,r.args[3]]),sigs,extra:r.args[3],tx:rc.hash,gas:rc.gasUsed,tReady,tTotal:Date.now()-t0};
}
