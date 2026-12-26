// Builds an account proof signed by OUR key, for test copies of the contract only. The real contract trusts Primus's key.
import {ethers} from 'ethers';
export const REAL_SIGNER='0x5Ed3176045F68617B0958a61ac1868875C98C14d';
export const FIELDS=[['account','$.owner.id'],['author','$.history[0].user.id'],['committed','$.history[0].committed_at'],['created','$.created_at'],['text','$.description']];
export function standInProof(key,{contract,circle,wallet,account,at=Date.now(),gistId='f709f3f32bfabccb17278f28734643dd',created='2026-12-26T18:37:49Z'}){
  const k=ethers.id,pk=ethers.solidityPacked,id=String(account);
  const text=`countmeif:97:${contract.toLowerCase()}:${circle}:${wallet.toLowerCase()}`;
  const data=JSON.stringify({account:id,author:id,committed:created,created,text});
  const cond=JSON.stringify(FIELDS.map(([n,p])=>({op:'REVEAL_STRING',field:p,reveal_id:n})));
  const h=ethers.keccak256(pk(['address','bytes32','bytes32','string','string','uint64','string'],[wallet,k('https://api.github.com/gists/'+gistId+'GET'),k(FIELDS.flat().join('')),data,cond,at,'{"algorithmType":"proxytls"}']));
  return {account,gistId,createdAt:created,timestampMs:at,signature:new ethers.SigningKey(key).sign(h).serialized};
}
