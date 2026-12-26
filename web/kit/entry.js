// The only code that ever holds someone's number. It turns the number into an encrypted answer and returns that.
// It never logs, stores or sends anything.
import {encryptWithZk,getMetadata} from 'primus:jazz/encrypt-p.js';
import {encodeProofData} from 'primus:jazz/input-proof-p.js';
import {createKmsUserDecryptEip712} from 'primus:jazz/permit.js';
import {verifyUserDecryptionSignatures,decryptKmsSignedcryptedShares} from 'primus:jazz/user-decrypt-p.js';
import {kms_init,kms_enc_keygen} from 'primus:core/kms.js';
import {bytesToHex} from 'primus:core/bytes.js';
import {getChainInfo} from 'primus:core/chain-info.js';
const UINT8=1,info=getChainInfo(97n);
export async function encryptNumber({number,pk,crs,contract,wallet}){
  return encryptWithZk({payloads:[{value:number,fheType:UINT8}],pks:{pk:{data:pk.slice()},crs:{data:crs.slice()}},
    metadata:getMetadata({chainId:97n,aclAddress:info.aclContractAddress,contractAddress:contract,userAddress:wallet})});
}
export const inputProof=(handles,signatures)=>encodeProofData(handles,signatures,new Uint8Array([0]));
/** A one-time key pair for opening your own answer. Lives in memory only. */
export async function newKey(){await kms_init();const [sk,pk]=kms_enc_keygen();return {privateKey:bytesToHex(sk),publicKey:bytesToHex(pk)}}
export function permit({publicKey,contract,startTimestamp}){
  const e=createKmsUserDecryptEip712({verifyingContractAddressDecryption:info.decryptionContractAddress,chainId:97n,publicKey,contractAddresses:[contract],startTimestamp,durationDays:1,extraData:'0x00'});
  return {domain:e.domain,types:{RequestUserDecryptSignData:[...e.types.RequestUserDecryptSignData]},message:e.message};
}
export async function openOwn({provider,handle,shares,key}){
  const client={sdk:{getChainInfo:async()=>info,requireProvider:async()=>provider}};
  await verifyUserDecryptionSignatures(client,{chainId:97n,verifyingContract:info.decryptionContractAddress,handles:[handle],publicKey:key.publicKey},shares);
  const [r]=await decryptKmsSignedcryptedShares([handle],shares,key,info.kmsDecryptionSignerAddress);
  return Number(r.value);
}
