// Why is a copied answer refused? Same input, same fee, sender changed.
import {provider,build,prices} from './lib.mjs';import {inputProof} from './primus.mjs';import {ethers} from 'ethers';
const w=new ethers.Wallet(process.env.MAIN_KEY,provider),o=new ethers.Wallet(process.env.OTHER_KEY).address;const b=build('HiddenCount');const P=await prices();
const at=ethers.Wallet.createRandom().address;const p=await inputProof(w,at,8,1);
const i=new ethers.Interface(['function verifyInput(address,address,bytes32,bytes) returns (bool)','error SignaturesVerificationFailed()','error InputHandleNotExistInProofCtx()','error NotAlphatrionSigner(address)','error InvalidSignerNums()']);
const cv='0x26123D7a7406c3a1D54C15C8A129f2bdB55C4dec';
for(const [n,u,c,h] of [['owner, right contract',w.address,at,p.handle],['other wallet',o,at,p.handle],['other contract',w.address,o,p.handle],['other handle',w.address,at,ethers.id('x')]])
 {const r=await fetch('https://bsc-testnet-rpc.publicnode.com',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({jsonrpc:'2.0',id:1,method:'eth_call',params:[{from:w.address,to:cv,data:i.encodeFunctionData('verifyInput',[u,c,h,p.proof])},'latest']})}).then(r=>r.json());
 let d=r.error?.data;try{d=i.parseError(d)?.name+' '+i.parseError(d).args}catch{}console.log(n,'->',r.result?'result '+BigInt(r.result):r.error.message+' '+d)}
const t=await (await w.sendTransaction({to:o,value:ethers.parseEther('0.02')})).wait();console.log('moved 0.02 test BNB to the second spike wallet',t.hash);process.exit(0)
