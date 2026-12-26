// After "not enough": can anyone get Primus to open the hidden counts or a person's answer? Free, read-only calls.
import {provider,build} from './lib.mjs';import {ethers} from 'ethers';import fs from 'fs';
const j=JSON.parse(fs.readFileSync('results/falls-type1.json'));const c=new ethers.Contract(j.contract,build('HiddenCount').abi,provider);
const dec=new ethers.Contract('0x979A0Ccee4546dCDd0234db28cFf1A06DE2eb4d7',['function requestPublicDecryption(bytes32[],bytes) returns (uint256)','error ACLNotAllowedForDecryption(bytes32)'],provider);
const from=ethers.Wallet.createRandom().address;
for(const [n,h] of [['the level (control)',await c.levelHandle()],...await Promise.all([0,1,2,3].map(async i=>['count '+i,await c.counts(i)])),...await Promise.all([0,4,9].map(async i=>['answer '+i,await c.answers(i)]))])
 try{await dec.requestPublicDecryption.staticCall([h],'0x00',{from});console.log(n,'-> can be opened')}catch(e){console.log(n,'-> refused',e.revert?.name||e.data||e.shortMessage)}
process.exit(0)
