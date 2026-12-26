// A made-up BNB Testnet for pictures and for states that are hard to reach on the real one. Never used by the app itself.
import fs from 'fs';import {ethers} from 'ethers';import {root,abi,COPY} from './lib.mjs';
const I=new ethers.Interface(abi),A=ethers.AbiCoder.defaultAbiCoder(),READY=ethers.id('isPublicDecryptionReady(bytes32[],bytes)').slice(0,10),PH={open:0,level:1,members:2,formed:3,'not-enough':4};
const w=i=>ethers.getAddress('0x'+(i*7919+4096).toString(16).padStart(8,'0').repeat(5));
export function circle({n=10,numbers=[3,5,8,10],phase='open',level=0,left=2*86400+4*3600+60,seats=[],statement='We, the maintainers of Tern, will move the project to a new home on 1 March 2027.'}={}){
  return {statement,organiser:w(99),deadline:Math.floor(Date.now()/1e3)+left,invited:Array.from({length:n},(_,i)=>i+1),numbers,phase,level,seats:seats.map(s=>({answered:false,isMember:false,wallet:w(s.account),...s}))};
}
/** The receipt of a request to Primus that Primus never answers. */
export const openedReceipt=h=>{const P=new ethers.Interface(['event PublicDecryptionRequest(uint256 indexed requestID,(bytes32 a,bytes32 b,address[] c)[] d,address e,bytes f)']),l=P.encodeEventLog('PublicDecryptionRequest',[7,[],w(3),'0x']),base={blockNumber:'0x8fcffff',blockHash:ethers.ZeroHash,transactionHash:h,transactionIndex:'0x0'};
  return {...base,status:'0x1',to:w(3),from:w(4),contractAddress:null,gasUsed:'0x1',cumulativeGasUsed:'0x1',effectiveGasPrice:'0x1',logsBloom:'0x'+'00'.repeat(256),type:'0x0',logs:[{...base,address:w(3),topics:l.topics,data:l.data,logIndex:'0x0',removed:false}]}};
export const seats=(n,f)=>Array.from({length:n},(_,i)=>({account:i+1,answered:true,...(f?f(i):{})}));
/** state: {circle|null, down, balance, gasError, receipts} and may be changed while the page is open. */
export async function mockChain(ctx,s){
  const answer=(m,p)=>{switch(m){
    case 'eth_chainId':return '0x61';case 'eth_blockNumber':return '0x8fd0000';case 'eth_gasPrice':return '0x5f5e100';case 'eth_maxPriorityFeePerGas':return '0x5f5e100';case 'eth_getLogs':return s.silent?[{address:p[0].address,topics:[p[0].topics[0][0],ethers.toBeHex(1,32),ethers.toBeHex(97,32)],data:'0x',blockNumber:'0x8fcff00',transactionHash:ethers.ZeroHash,blockHash:ethers.ZeroHash,logIndex:'0x0',transactionIndex:'0x0',removed:false}]:s.logs??[];
    case 'eth_getBlockByNumber':return {number:'0x8fd0000',hash:ethers.ZeroHash,parentHash:ethers.ZeroHash,timestamp:'0x'+(Math.floor(Date.now()/1e3)-(p[0]==='latest'?0:600)).toString(16),nonce:'0x0000000000000000',difficulty:'0x0',gasLimit:'0x1',gasUsed:'0x1',miner:ethers.ZeroAddress,extraData:'0x',transactions:[],baseFeePerGas:'0x0'};
    case 'eth_getBalance':return '0x'+(s.balance??10n**17n).toString(16);case 'eth_estimateGas':if(s.gasError)throw s.gasError;return '0x30d40';case 'eth_getTransactionReceipt':return s.receipt?.(p[0])??null;case 'eth_getTransactionByHash':return null;
    case 'eth_call':{let f;try{f=I.parseTransaction({data:p[0].data})}catch{}if(!f&&p[0].data.startsWith(READY))return A.encode(['bool'],[true]);if(!f)throw {code:-32000,message:'not mocked'};
      switch(f.name){case 'getCircle':{const c=s.circle;if(!c)throw {code:3,message:'execution reverted',data:I.encodeErrorResult('NoSuchCircle')};
          return I.encodeFunctionResult('getCircle',[c.statement,c.organiser,c.deadline,c.invited,c.numbers,PH[c.phase],c.level,c.seats.map(x=>[x.account,x.wallet,x.answered,x.isMember])])}
        case 'answerFee':case 'countFee':case 'membersFee':return A.encode(['uint256'],[216000000000000n]);case 'circleCount':return A.encode(['uint256'],[7]);case 'getHandles':return I.encodeFunctionResult('getHandles',['0x'+'11'.repeat(32),[],[],[]]);default:throw {code:-32000,message:'not mocked '+f.name}}}
    default:throw {code:-32601,message:'not mocked '+m}}};
  for(const u of ['https://bsc-testnet-rpc.publicnode.com/**','https://data-seed-prebsc-1-s1.bnbchain.org:8545/**'])await ctx.route(u,async r=>{
    const cors={'access-control-allow-origin':'*','access-control-allow-headers':'*'};if(r.request().method()==='OPTIONS')return r.fulfill({status:204,headers:cors});
    if(s.hang)return;    if(s.down)return r.abort();const q=r.request().postDataJSON(),one=x=>{try{return {jsonrpc:'2.0',id:x.id,result:answer(x.method,x.params)}}catch(e){return {jsonrpc:'2.0',id:x.id,error:{code:e.code??-1,message:String(e.message),data:e.data}}}};
    return r.fulfill({headers:cors,contentType:'application/json',body:JSON.stringify(Array.isArray(q)?q.map(one):one(q))})});
  return s;
}
