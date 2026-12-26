// Breaks a copy of the contracts one way at a time and checks that the tests notice. node scripts/break.mjs <work folder> [parallel] [only names with this text]
import fs from 'fs';import path from 'path';import {spawn} from 'child_process';import {fileURLToPath} from 'url';
const root=path.join(path.dirname(fileURLToPath(import.meta.url)),'..'),work=process.argv[2],par=Number(process.argv[3]||4);
if(!work)throw new Error('give a work folder');
const C='src/Circle.sol',A='src/AccountProofs.sol',F='src/HiddenNumbers.sol',I='test/Invariant.t.sol';
let M=[
['anyone may join',C,'if (!c.isInvited[proof.account]) revert NotInvited();',''],
['join and answer after deadline',C,'if (block.timestamp >= c.deadline) revert DeadlinePassed();',''],
['deadline off by one',C,'block.timestamp >= c.deadline','block.timestamp > c.deadline'],
['count before deadline',C,'if (block.timestamp < c.deadline) revert DeadlineNotPassed();',''],
['count twice',C,'if (c.phase != Phase.Open) revert WrongPhase(c.phase);',''],
['open level twice',C,'if (c.phase != Phase.LevelPending) revert WrongPhase(c.phase);',''],
['open members twice',C,'if (c.phase != Phase.MembersPending) revert WrongPhase(c.phase);',''],
['old answer not taken out',C,'if (changing) total = _sub(total, c.marks[seat][i]);',''],
['new mark not stored',C,'if (changing) c.marks[seat][i] = mark;','if (changing) {}'],
['old answer kept for membership',C,'c.answers[seat] = value;','if (!changing) c.answers[seat] = value;'],
['more than instead of at least',C,'_atLeast(c.counts[i], n)','_atLeast(c.counts[i], n + 1)'],
['smallest group wins',C,'_plain(n), level)','_plain(n), level); if (i == 0) break'],
['answer readable by organiser',C,'_showTo(value, msg.sender);','_showTo(value, msg.sender); _showTo(value, c.organiser);'],
['answer opened to all',C,'c.answers[seat] = value;','c.answers[seat] = value; { bytes32[] memory z = new bytes32[](1); z[0] = value; _openToAll(z); }'],
['counts opened with level',C,'        _openToAll(one);\n        emit Counted','        _openToAll(one); _openToAll(c.counts);\n        emit Counted'],
['level not on list accepted',C,'if (!listed) revert BadResult();',''],
['level length not checked',C,'if (result.length != 32) revert BadResult();',''],
['too few members accepted',C,'if (size < c.level) revert BadResult();',''],
['odd yes/no accepted',C,'if (word > 1) revert BadResult();',''],
['only wrong in big circles',C,'_atLeast(c.counts[i], n)','_atLeast(c.counts[i], n > 20 ? n - 1 : n)'],
['money kept',C,'if (msg.value != 0) revert NoFeeNeeded();',''],
['top number not fixed',C,'if (previous != invited.length) revert BadNumbers();',''],
['duplicate invites',C,' || c.isInvited[invited[i]]',''],
['first answer cheaper again',C,'p[PRICE_OF_AT_MOST] + p[PRICE_OF_YES_TO_ONE] + p[PRICE_OF_ADD];','p[PRICE_OF_AT_MOST] + p[PRICE_OF_YES_TO_ONE] + (c.counts.length == 0 ? 0 : p[PRICE_OF_ADD]);'],
['reentry allowed',C,'if (busy) revert Busy();',''],
['answer not kept for later',C,'        _keep(value);\n',''],
['result proof ignored',F,'if (!DECRYPTION.verifyPublicDecryptionEIP712KMSSignature(handles, result, proof)) revert BadDecryptionProof();','DECRYPTION.verifyPublicDecryptionEIP712KMSSignature(handles, result, proof);'],
['any chain',F,'if (block.chainid != 97) revert WrongChain(block.chainid);',''],
['any signer',A,'if (_recover(_proofHash(circle, wallet, p), p.signature) != PRIMUS_SIGNER) revert NotSignedByPrimus();','_recover(_proofHash(circle, wallet, p), p.signature);'],
['same account twice',A,'if (walletOf[circle][p.account] != address(0)) revert AccountAlreadyUsed();',''],
['same wallet twice',A,'if (accountOf[circle][wallet] != 0) revert WalletAlreadyUsed();',''],
['old proofs accepted',A,'if (madeAt + MAX_PROOF_AGE < block.timestamp) revert ProofTooOld();',''],
['future proofs accepted',A,'if (madeAt > block.timestamp + MAX_CLOCK_LEAD) revert ProofFromFuture();',''],
['mirrored signature accepted',A,'if (uint256(s) > HALF_ORDER) return address(0);',''],
['gist id not checked',A,'_checkGistId(bytes(p.gistId));',''],
['gist time not checked',A,'_checkGistTime(bytes(p.createdAt));',''],
['forks accepted: author',A,`'","author":"', id, '","committed":"'`,`'","author":"', "99000007", '","committed":"'`],
['CHECK: random runs do form groups',I,'eq(address(circle).balance, 0, "money kept");','require(formed == 0);'],
['CHECK: random runs do end without a group',I,'eq(address(circle).balance, 0, "money kept");','require(ended == formed);'],
];
if(process.argv[4])M=M.filter(m=>m[0].includes(process.argv[4]));fs.mkdirSync(work,{recursive:true});const t0=Date.now();let next=0,missed=[];
const run=(d)=>new Promise(r=>{let o='';const p=spawn(process.execPath,[path.join(root,'node_modules/hardhat/dist/src/cli.js'),'test','solidity'],{cwd:d});p.stdout.on('data',x=>o+=x);p.stderr.on('data',x=>o+=x);p.on('close',c=>r({c,o}))});
async function lane(k){const d=path.join(work,'lane'+k);fs.mkdirSync(d,{recursive:true});
 for(const f of ['package.json','hardhat.config.js'])fs.copyFileSync(path.join(root,f),path.join(d,f));
 if(!fs.existsSync(d+'/node_modules'))fs.symlinkSync(path.join(root,'node_modules'),d+'/node_modules','junction');
 while(next<M.length){const [name,f,a,b]=M[next++];for(const s of ['src','test'])fs.cpSync(path.join(root,s),path.join(d,s),{recursive:true,force:true});
  const src=fs.readFileSync(path.join(d,f),'utf8').replaceAll('\r\n','\n');if(src.split(a).length!==2){console.log('SETUP PROBLEM',name,src.split(a).length-1);missed.push(name);continue}
  fs.writeFileSync(path.join(d,f),src.replace(a,()=>b));const {c,o}=await run(d);const n=Number(/(\d+) failing/.exec(o)?.[1]||0);
  if(!n){missed.push(name);fs.writeFileSync(path.join(work,name.replace(/\W+/g,'_')+'.log'),o)}console.log((n?'noticed':'MISSED ')+' '+name+(n?` (${n} tests failed)`:` exit ${c}`))}}
await Promise.all(Array.from({length:par},(_,k)=>lane(k)));
console.log(`${M.length-missed.length} of ${M.length} noticed in ${((Date.now()-t0)/1e3).toFixed(0)} s`,missed);process.exit(missed.length?1:0);
