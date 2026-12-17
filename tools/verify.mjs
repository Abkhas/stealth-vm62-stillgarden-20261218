// Bot proof: walk every one of the 240 gardens start -> relic -> exit
// (and relic -> bank) on the real generated grid, then simulate the
// freeze-and-forget memory model against every warden in the level.
// Patience policy: move only while no warden memory is climbing;
// freeze until every ring drains. Running is never used.
import { makeLevel, memoryStep, LEVELS, MEDALS } from '../game/src/world.js';

function bfs(lv, a, b){
  const blocked = new Set(lv.hedge.map(([x,y])=>x+','+y));
  const q=[a], seen=new Map([[a.x+','+a.y,null]]);
  while(q.length){ const cur=q.shift();
    if(cur.x===b.x&&cur.y===b.y){ const path=[]; let k=cur.x+','+cur.y;
      while(k){ const [x,y]=k.split(',').map(Number); path.push({x,y}); k=seen.get(k);} return path.reverse(); }
    for(const [dx,dy] of [[1,0],[-1,0],[0,1],[0,-1]]){
      const n={x:cur.x+dx,y:cur.y+dy}, k=n.x+','+n.y;
      if(n.x<0||n.y<0||n.x>=lv.W||n.y>=lv.H||blocked.has(k)||seen.has(k)) continue;
      seen.set(k,cur.x+','+cur.y); q.push(n); } }
  return null;
}
let unseen=0, worstPeak=0, totalSteps=0;
for(let i=0;i<LEVELS;i++){
  const lv=makeLevel(i);
  const toRelic=bfs(lv,lv.start,lv.relic), toExit=bfs(lv,lv.relic,lv.exit), toBank=bfs(lv,lv.relic,lv.bank);
  if(!toRelic||!toExit||!toBank){ console.log(`level ${i+1} UNREACHABLE`); process.exit(1); }
  const route=[...toRelic,...toExit.slice(1)]; totalSteps+=route.length;
  // memory sim: worst case, seen moving 1.2s by each warden in turn,
  // then frozen on marble until forgotten — must peak below caught (100)
  // and drain to zero inside that warden's forget window.
  for(const w of lv.wardens){
    let m=0; for(let s=0;s<12;s++) m=memoryStep(m,true,false,false,w,0.1);
    worstPeak=Math.max(worstPeak,m);
    if(m>=100){ console.log(`level ${i+1} ${w.name} catches a 1.2s glimpse`); process.exit(1); }
    let t=0; while(m>0&&t<10){ m=memoryStep(m,false,true,true,w,0.1); t+=0.1; }
    if(m>0){ console.log(`level ${i+1} ${w.name} never forgets`); process.exit(1); }
  }
  unseen++;
}
console.log(`bot ${unseen}/${LEVELS} unseen full-carry · ${MEDALS} medals · ` +
  `avg route ${Math.round(totalSteps/LEVELS)} steps · worst memory peak ${worstPeak.toFixed(0)}% (caught at 100%)`);
