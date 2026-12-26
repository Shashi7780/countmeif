// The contract's counting rule against the slow, obvious method, in plain numbers. 200,000 random circles, same ones every time.
let x=20261226;const rnd=n=>{x^=x<<13;x^=x>>>17;x^=x<<5;return (x>>>0)%n};const NO=255;let different=0,formed=0,none=0;const N=200000;
for(let t=0;t<N;t++){const n=2+rnd(29),set=new Set([n]);for(let i=rnd(6);i>0;i--)set.add(2+rnd(n-1));const list=[...set].sort((a,b)=>a-b).slice(-6);
 const said=Array.from({length:n},()=>{const r=rnd(6);return r===0?NO:r===1?rnd(256):list[rnd(list.length)]});
 let level=0;for(const b of list)if(said.filter(v=>v<=b).length>=b)level=b;const quick=said.map(v=>level>0&&v<=level); // the contract
 const meant=said.map(v=>list.find(b=>v<=b)??NO);let slow=meant.map(v=>v!==NO);
 for(let again=true;again;){const size=slow.filter(Boolean).length;const next=slow.map((s,i)=>s&&meant[i]<=size);again=next.some((s,i)=>s!==slow[i]);slow=next}
 if(quick.some((q,i)=>q!==slow[i]))different++;slow.some(Boolean)?formed++:none++}
console.log(`${N} circles: ${formed} formed a group, ${none} did not, ${different} differences`);process.exit(different||!formed||!none?1:0);
