import {encrypt,A} from './primus.mjs';import {provider} from './lib.mjs';import {ethers} from 'ethers';
const s=new ethers.Wallet(process.env.MAIN_KEY,provider);const c=ethers.getCreateAddress({from:s.address,nonce:0});
for(const t of [1,4]){const e=await encrypt(s,c,8,t);console.log('type',t,'bytes',e.bytes,'ms',e.tEnc);
 const i=new ethers.Interface(['function requestVerifyProof(uint256,address,address,bytes,bytes) returns (uint256)']);const data=i.encodeFunctionData('requestVerifyProof',[97,c,s.address,e.ct,'0x00']);
 for(const [n,o] of [['with pretend balance',{[s.address]:{balance:ethers.toBeHex(10n**18n)}}]])try{const g=await provider.send('eth_estimateGas',[{from:s.address,to:A.cv,data},'latest',o]);console.log('  request would cost',BigInt(g),'gas =',ethers.formatEther(BigInt(g)*100000000n),'tBNB');}catch(x){console.log('  ',n,(x.error?.message||x.shortMessage||x.message).slice(0,200))}}
process.exit(0)
