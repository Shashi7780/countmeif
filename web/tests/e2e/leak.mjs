// Does the chosen answer leave the page? Three people-in-one: the same wallet picks 2, 3 and "No". Everything the page
// sends, logs, stores or puts in its address is recorded. Encrypted bytes differ every time, so what is compared is the
// shape: if anything about the three runs differs besides random bytes, the test fails. Costs nothing: the wallet refuses at the end.
import fs from 'fs';import {launch,wallet,keys,madeUpGitHub,check,results,COPY,root,ethers} from './lib.mjs';
import {mockChain,circle} from './mock.mjs';
const w=keys().seat(0),br=await launch(),runs=[];
for(const pick of ['at least 2','at least 5','all 7','^No']){
  const ctx=await br.newContext(),plan=await wallet(ctx,w),log=[],sent=[],calls=[];await madeUpGitHub(ctx);
  await mockChain(ctx,{circle:circle({n:7,numbers:[2,5,7],seats:[{account:1,wallet:w.address}]}),calls});
  const p=await ctx.newPage();p.on('console',m=>log.push(m.text()));p.on('worker',x=>x.on?.('console',m=>log.push('worker '+m.text())));p.on('request',r=>sent.push([r.method(),r.url(),r.postData()]));
  const secret={};await p.goto('http://localhost:4321/c/1/answer');await p.getByRole('button',{name:'Connect Test Wallet'}).click();
  await p.getByText('This device is ready to encrypt.').waitFor({timeout:60000});
  if(process.env.PLANT)await p.evaluate(([how,v])=>{if(how==='net')fetch('/api/names?ids=&x='+v).catch(()=>{});if(how==='log')console.log(v);if(how==='store')localStorage.setItem('x',v)},[process.env.PLANT,pick]);
  await p.getByLabel(new RegExp(pick)).check();await p.getByRole('button',{name:'Review before sending'}).click();
  plan.reject=1;await p.getByRole('button',{name:'Send my hidden answer'}).click();await p.getByText('You cancelled in the wallet.').waitFor({timeout:60000});
  const tx=plan.log.filter(l=>l.method==='eth_sendTransaction').at(-1).params[0];
  const store=await p.evaluate(async()=>JSON.stringify([{...localStorage},{...sessionStorage},(await indexedDB.databases()).map(d=>d.name),await caches.keys(),document.cookie,location.href,document.title,history.state?.pick??null]));
  // Requests that repeat on a timer say nothing, so only the different kinds count.
  const kinds=[...new Set(sent.map(([m,u,b])=>{let q=b;try{const j=JSON.parse(b);q=j.method+' '+JSON.stringify(j.params).replace(/0x[0-9a-f]{65,}/g,h=>`<${h.slice(0,10)} ${h.length}>`)}catch{}return `${m} ${u} ${q}`}).filter(x=>!/getCircle|eth_getBlock|eth_blockNumber|_next/.test(x)))].sort();
  runs.push({pick,kinds,store,log,txShape:[tx.to,tx.value,tx.data.length,tx.data.slice(0,10)],data:tx.data});await ctx.close();
}
const same=k=>new Set(runs.map(r=>JSON.stringify(r[k]))).size===1;
check('nothing is written to the console, page or worker',runs.every(r=>!r.log.length),runs.flatMap(r=>r.log).slice(0,3).join());
check('the page asks the network for exactly the same things, whatever is chosen',same('kinds'),runs[0].kinds.length+' kinds');
check('storage, cookies, address and title are the same, whatever is chosen',same('store'),runs[0].store);
check('the encrypted answer has the same size and form, whatever is chosen',same('txShape'),JSON.stringify(runs[0].txShape));
check('the encrypted answers differ from each other',new Set(runs.map(r=>r.data)).size===runs.length);
if(!same('kinds')){const all=runs.map(r=>new Set(r.kinds));runs.forEach(r=>r.kinds.filter(x=>!all.every(s=>s.has(x))).forEach(x=>console.log('  only with',r.pick,':',x.slice(0,300))))}
if(process.env.PLANT){await br.close();process.exit(results.some(r=>!r.ok)?0:1)}
fs.mkdirSync(root+'/tests/results',{recursive:true});fs.writeFileSync(root+'/tests/results/leak.json',JSON.stringify({when:new Date().toISOString(),results,requests:runs[0].kinds},null,1));await br.close();process.exit(results.every(r=>r.ok)?0:1);
