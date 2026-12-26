// Full-page pictures plus basic checks of every state at every size. node shots.mjs
import {chromium} from 'playwright-core';import fs from 'fs';
fs.mkdirSync('shots',{recursive:true});const axe=fs.readFileSync('node_modules/axe-core/axe.min.js','utf8');
const b=await chromium.launch({channel:'msedge'});const jobs=[];
for(const d of ['a','b'])for(const s of ['waiting','formed','notenough'])for(const w of [320,390,768,1440])jobs.push([d,s,w]);
for(const d of ['a','b'])for(const w of [390,1440])jobs.push([d,'waiting&n=30',w]);
await Promise.all(Array.from({length:6},async()=>{while(jobs.length){const [d,s,w]=jobs.shift();const p=await b.newPage({viewport:{width:w,height:w<700?844:900},deviceScaleFactor:w<700?2:1,reducedMotion:'reduce'});
 const err=[];await p.route('**/*',r=>{const f=new URL(r.request().url()).pathname.slice(1);return fs.existsSync(f)?r.fulfill({path:f}):r.abort()});p.on('pageerror',e=>err.push(e.message));await p.goto(`http://127.0.0.1:4310/${d}.html?s=${s}`);await p.evaluate(()=>document.fonts.ready);const fonts=await p.evaluate(()=>Promise.all([...document.fonts].map(f=>f.load().then(()=>'ok',()=>'FAILED '+f.family))));if(fonts.some(f=>f!=='ok'))err.push(...fonts);await p.waitForTimeout(200);
 await p.screenshot({path:`shots/${d}-${s.replace('&n=','')}-${w}.png`,fullPage:true});
 const r=await p.evaluate(()=>{const W=document.documentElement;const btn=document.querySelector('button').getBoundingClientRect();
  const clipped=[...document.querySelectorAll('h1,h2,p,span,button,a')].filter(e=>e.offsetParent&&e.getClientRects().length&&(e.getBoundingClientRect().right>innerWidth+1||e.getBoundingClientRect().left<-1||(e.tagName!='SPAN'&&innerWidth<700&&e.getBoundingClientRect().left<12))).map(e=>e.className||e.id||e.tagName);
  return {sideways:W.scrollWidth-innerWidth,height:W.scrollHeight,button:Math.round(btn.top)+'-'+Math.round(btn.bottom),clipped}});
 await p.addScriptTag({content:axe});const v=(await p.evaluate(()=>axe.run({runOnly:['wcag2a','wcag2aa','wcag21aa','wcag22aa','best-practice']}))).violations.map(x=>x.id+' x'+x.nodes.length+' '+x.nodes[0].target);
 console.log(`${d} ${s} ${w}`.padEnd(20),JSON.stringify(r),v.length?v:'axe ok',err.length?err:'');await p.close()}}));for(const d of ['a','b']){for(const [k,w] of [['phone',390],['desktop',1440]]){const p=await b.newPage({viewport:{width:k=='phone'?1130:2210,height:800}});const names=['waiting','formed','notenough'];
await p.setContent('<body style="margin:10px;display:flex;gap:14px;align-items:start;background:#888;width:max-content">'+names.map(s=>`<img width="${k=='phone'?360:720}" src="data:image/png;base64,${fs.readFileSync(`shots/${d}-${s}-${w}.png`).toString('base64')}">`).join(''));
await p.waitForTimeout(300);await p.screenshot({fullPage:true,path:`shots/sheet-${d}-${k}.png`});await p.close()}}
for(const d of ['a','b']){const p=await b.newPage({viewport:{width:1440,height:900}});await p.route('**/*',r=>{const f=new URL(r.request().url()).pathname.slice(1);return fs.existsSync(f)?r.fulfill({path:f}):r.abort()});
await p.goto(`http://127.0.0.1:4310/${d}.html?s=formed`);await p.evaluate(()=>document.fonts.ready);const f=[];
for(const t of [0,380,900]){f.push(await p.evaluate(t=>{const a=document.getAnimations();a.forEach(x=>{x.pause();x.currentTime=t});return [t,a.length,[...new Set([...document.querySelectorAll('.isin .person,.isin .st,.big')].map(e=>getComputedStyle(e).opacity))]]},t));await p.screenshot({path:`shots/reveal-${d}-${t}.png`,clip:{x:0,y:200,width:1440,height:650},scale:'css'})}
console.log('reveal',d,JSON.stringify(f),'axe ok ');await p.close()}
await b.close();
