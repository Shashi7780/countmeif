// A real circle on BNB Testnet, driven through the screens in a real browser. Only the account proofs are stand-ins (test copy).
// node tests/e2e/live.mjs forms | fails
import fs from 'fs';import {launch,wallet,keys,push,mined,madeUpGitHub,gistBy,standInProof,check,results,COPY,abi,ethers,rpcs,root,sleep} from './lib.mjs';
const mode=process.argv[2]||'forms',B='http://localhost:4321',k=keys(),i=new ethers.Interface(abi),t0=Date.now(),t=()=>((Date.now()-t0)/1e3).toFixed(0)+'s';
const c=new ethers.Contract(COPY,abi,rpcs[0]),off=mode==='forms'?0:3,S=[0,1,2].map(n=>k.seat(n+off)),picks=mode==='forms'?['at least 2','at least 2','No']:['all 3','at least 2','No'];
const times={};const step=async(n,f)=>{const s=Date.now();const r=await f();times[n]=((Date.now()-s)/1e3).toFixed(1);console.log(t(),n,times[n]+'s');return r};
const err=[],open=[];
try{
 const end=(await rpcs[0].getBlock('latest')).timestamp+(mode==='forms'?200:150);
 for(const w of S){const b=await rpcs[0].getBalance(w.address),n=ethers.parseEther(mode==='forms'?'0.0024':'0.0016');if(b<n)await mined(await push(k.main,{to:w.address,value:n-b}))}
 const r=await mined(await push(k.main,{to:COPY,data:i.encodeFunctionData('create',[mode==='forms'?'We, the maintainers of a made-up project, will move it to a new home on 1 March 2027.':'We, three made-up people, will stop using a made-up tool this spring.',[1,2,3],[2,3],end])}));
 const id=String(r.logs.map(l=>i.parseLog(l)).find(x=>x?.name==='Created').args[0]);console.log(t(),'circle',id,'closes in',end-Math.floor(Date.now()/1e3));
 const br=await launch();
 const person=async(n,as)=>{const w=as??S[n],ctx=await br.newContext({viewport:{width:390,height:844}}),plan=await wallet(ctx,w),text=`countmeif:97:${COPY.toLowerCase()}:${id}:${w.address.toLowerCase()}`;
  await madeUpGitHub(ctx,{gist:()=>gistBy(n+1,text)});await ctx.route('**/api/proof',q=>q.fulfill({json:{...standInProof(k.proof,{contract:COPY,circle:id,wallet:w.address,account:n+1}),timestampMs:undefined,...(p=>({timestampMs:p.timestampMs,signature:p.signature}))(standInProof(k.proof,{contract:COPY,circle:id,wallet:w.address,account:n+1}))}}));
  const p=await ctx.newPage();p.on('console',m=>err.push(m.type()+': '+m.text().slice(0,200)));p.on('pageerror',e=>err.push('pageerror '+e.message.slice(0,200)));p.setDefaultTimeout(70000);open.push([n,p]);return {p,plan,w,ctx}};
 const send=async(p,pick)=>{await p.getByLabel(new RegExp(pick==='No'?'^No':pick)).check();await p.getByRole('button',{name:'Review before sending'}).click();await p.getByRole('button',{name:'Send my hidden answer'}).click()};
 await Promise.all([0,1,2].map(async n=>{const {p,plan}=await person(n);await p.goto(`${B}/c/${id}`);await p.getByRole('link',{name:'Prove your GitHub account'}).click();await p.getByRole('button',{name:'Connect Test Wallet'}).click();
  await p.getByLabel('Link of your gist').fill('https://gist.github.com/x/f709f3f32bfabccb17278f28734643dd');
  await step('prove '+n,async()=>{await p.getByRole('button',{name:'Prove my account'}).click();await p.getByRole('heading',{name:'Choose your hidden answer'}).waitFor()});
  if(n===0){check('nothing is chosen in advance',await p.locator('input[type=radio]:checked').count()===0);await p.getByRole('button',{name:'Review before sending'}).click();check('missing choice is explained',await p.getByText('Choose one of these first').isVisible());
   plan.reject=1;await send(p,picks[n]);await p.getByText('You cancelled in the wallet.').waitFor();check('rejecting in the wallet says nothing was sent',await p.getByText('Nothing was sent.').isVisible());
   await step('answer '+n,async()=>{await p.getByRole('button',{name:'Send my hidden answer'}).click();await p.getByRole('heading',{name:'Your answer is in'}).waitFor()});
   if(mode==='forms'){await p.getByRole('button',{name:'Choose again'}).click();await step('change '+n,async()=>{await send(p,'all 3');await p.getByRole('heading',{name:'Your answer is in'}).waitFor()});
    await p.getByRole('button',{name:'Choose again'}).click();await step('change back '+n,async()=>{await send(p,'at least 2');await p.getByRole('heading',{name:'Your answer is in'}).waitFor()});
    await step('open own '+n,async()=>{await p.getByRole('button',{name:'Open my answer'}).click();await p.getByText('Your answer: Count me in if at least 2').waitFor()});check('own answer opens to the right number',true)}
  }else if(n===1){// the page is reloaded between the two transactions
   await send(p,picks[n]);await p.getByText('Primus is checking the encrypted answer').waitFor();await p.reload();await p.getByRole('heading',{name:'not in the circle yet'}).waitFor();check('after a reload it says the answer is not in yet',true);
   await step('finish after reload',async()=>{await p.getByRole('button',{name:'Finish sending'}).click();await p.getByRole('heading',{name:'Your answer is in'}).waitFor()});
  }else{plan.lose=mode==='fails'?1:0;await step('answer '+n,async()=>{await send(p,picks[n]);if(plan.lose||mode==='fails'){await p.getByText('Your wallet did not tell us if this was sent.').waitFor();check('a lost wallet reply is called unknown',true);await p.getByRole('button',{name:'Send my hidden answer'}).click()}await p.getByRole('heading',{name:'Your answer is in'}).waitFor()})}
  const store=await p.evaluate(async()=>({local:{...localStorage},session:{...sessionStorage},db:(await indexedDB.databases()).map(d=>d.name),caches:await caches.keys(),url:location.href}));
  check(`person ${n}: nothing kept but a wallet name and the public key`,Object.keys(store.local).join()==='countmeif:wallet'&&!Object.keys(store.session).length&&!store.db.length&&store.caches.join()==='countmeif-primus-key',JSON.stringify(store));}));
 const {p}=await person(0,k.main);await p.goto(`${B}/c/${id}`);await p.getByText('3 of 3 have answered').waitFor();check('open circle shows only how many answered',await p.locator('.isin').count()===0&&new Set(await p.locator('.st').allInnerTexts()).size===1);
 await p.getByText('Not counted yet').waitFor({timeout:240000});await p.getByRole('button',{name:'Count the answers'}).click();const con=p.getByRole('button',{name:'Connect Test Wallet'});if(await con.isVisible().catch(()=>false)){await con.click();await p.getByRole('button',{name:'Count the answers'}).click()}
 await step('count to result',async()=>{await p.getByRole('heading',{name:mode==='forms'?'2 people are in':'Not enough this time'}).waitFor({timeout:120000})});
 check(mode==='forms'?'the group is the right two people':'no group: nobody is shown',await p.locator('.isin').count()===(mode==='forms'?2:0));
 if(mode==='forms')check('the only one missing is told apart honestly',await p.getByText('so this person said no').isVisible());
 await p.getByRole('link',{name:'Check this result'}).click();await step('check page',async()=>{await p.getByText(/All 6 checks passed/).waitFor()});check('all checks pass in the browser',true);
 console.log('circle',id);await br.close();
 for(const w of S){const b=await rpcs[0].getBalance(w.address);if(b>10000000000000n)await push(w,{to:k.main.address,value:b-2100000000000n*2n,gas:21000}).catch(()=>{})}
}catch(e){for(const [n,p] of open)console.log('person',n,'sees:',(await p.locator('main').innerText().catch(()=>'closed')).replace(/\s+/g,' ').slice(-330));check('ran to the end',false,String(e.message).slice(0,600))}
check('no page errors or console text',!err.length,[...new Set(err)].slice(0,8).join('\n  '));
fs.mkdirSync(root+'/tests/results',{recursive:true});fs.writeFileSync(`${root}/tests/results/live-${mode}.json`,JSON.stringify({when:new Date().toISOString(),contract:COPY,note:'Test copy: account proofs signed by our own key. Encryption, counting and opening are real.',seconds:times,results},null,1));
process.exit(results.every(r=>r.ok)?0:1);
