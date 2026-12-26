// Creates one circle on the real contract. node scripts/create.mjs "<statement>" <ids,comma> <numbers,comma> <hours> <wallet for the gist text>
import fs from 'fs';import {ethers} from 'ethers';import {provider} from '../../spikes/fhe/lib.mjs';
const rd=p=>JSON.parse(fs.readFileSync(new URL(p,import.meta.url)));const [,,s,ids,nums,h,w]=process.argv;const d=rd('../deployments/97.json');
const c=new ethers.Contract(d.address,rd('../artifacts/src/Circle.sol/Circle.json').abi,new ethers.Wallet(process.env.MAIN_KEY,provider));
const t=await c.create(s,ids.split(','),nums.split(',').map(Number),Math.floor(Date.now()/1e3)+h*3600);const r=await t.wait();const id=r.logs.map(l=>c.interface.parseLog(l)).find(x=>x?.name==='Created').args[0];
console.log('circle',id,'tx',t.hash);console.log(await c.gistText(id,w));process.exit(0);
