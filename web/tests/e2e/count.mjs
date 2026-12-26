// Counts one closed circle through the screen. node tests/e2e/count.mjs <circle>
import {launch,wallet,keys,madeUpGitHub,ethers,rpcs,abi,COPY} from './lib.mjs';
const id=process.argv[2],k=keys(),c=new ethers.Contract(COPY,abi,rpcs[0]);
console.log('phase before',(await c.getCircle(id))[5],'main balance',ethers.formatEther(await rpcs[0].getBalance(k.main.address)),'seat0',ethers.formatEther(await rpcs[0].getBalance(k.seat(0).address)),'count fee',ethers.formatEther(await c.countFee(id).catch(()=>0n)));
const br=await launch(),ctx=await br.newContext({viewport:{width:390,height:844}}),plan=await wallet(ctx,k.main);await madeUpGitHub(ctx);const p=await ctx.newPage();p.on('pageerror',e=>console.log('pageerror',e.message));
await p.goto('http://localhost:4321/c/'+id);const b=p.getByRole('button',{name:/Count the answers|Do the next step|Carry on counting/});await b.click();const con=p.getByRole('button',{name:'Connect Test Wallet'});await con.click().catch(()=>{});await b.click();
const t0=Date.now();let last='';while(Date.now()-t0<75000){const s=await p.locator('.act').innerText().catch(()=>'');const h=await p.locator('#hall-title').innerText();const x=h+' | '+s.replace(/\s+/g,' ').slice(150);if(x!==last){console.log(((Date.now()-t0)/1e3).toFixed(1),x);last=x}if(/are in|Not enough/.test(h))break;await p.waitForTimeout(400)}
console.log(plan.log.filter(l=>l.method==='eth_sendTransaction').length,'transactions');await br.close();process.exit(0)
