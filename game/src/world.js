// THE STILL GARDEN — world generation. One rule, in plain words:
// move and the wardens remember you; freeze like a statue and they forget.
// Every garden is generated from a seed, so the bot in tools/verify.mjs
// walks exactly the same 240 levels the player gets.
export const GARDENS = [
  'MARBLE COURT','ROSE PARTERRE','CEDAR WALK','FOUNTAIN ROW','IVY STAIR',
  'ORANGERY','LILY BASIN','YEW MAZE','SUN DIAL LAWN','GRANITE ARCADE',
  'WISTERIA TUNNEL','HERB KNOT','STONE BALUSTRADE','PEONY RING','CYPRESS ALLEY',
  'MOSAIC POOL','BOXWOOD STEPS','BRONZE GATE','LAVENDER BEDS','DAWN TERRACE',
];
export const DAWNS = ['first light','pale gold','rose mist','clear blue','thin cloud',
  'bright noon','warm haze','long shadow','amber dusk','violet dusk','lamp hour','moonrise'];
export const WARDENS = [
  {name:'MARA', forget:2.1, turn:1.4, coat:'#27407a', tell:'keys chime'},
  {name:'OTTO', forget:3.0, turn:2.2, coat:'#5a2d6e', tell:'boots crunch gravel'},
  {name:'INES', forget:1.8, turn:1.1, coat:'#8a3324', tell:'lantern creaks'},
  {name:'BRAM', forget:3.6, turn:2.8, coat:'#1f5c4d', tell:'coughs twice'},
  {name:'SABLE',forget:2.4, turn:1.6, coat:'#333a45', tell:'whistles low'},
  {name:'RUE',  forget:2.7, turn:1.9, coat:'#7a4a12', tell:'shears snip'},
  {name:'TOMAS',forget:3.2, turn:2.4, coat:'#14456b', tell:'bucket clanks'},
  {name:'WREN', forget:1.6, turn:0.9, coat:'#93336b', tell:'heels tap stone'},
  {name:'HUGO', forget:4.0, turn:3.0, coat:'#4d3a1a', tell:'dog tags jingle'},
  {name:'LENA', forget:2.2, turn:1.5, coat:'#20555e', tell:'scarf bells ring'},
  {name:'PIOTR',forget:2.9, turn:2.0, coat:'#5e2434', tell:'cane taps twice'},
  {name:'ADA',  forget:2.0, turn:1.2, coat:'#2d5a27', tell:'pencil scratches'},
];
export const STATUE_KINDS = ['weeping muse','stone lion','bronze runner','marble queen',
  'granite owl','sleeping faun','iron knight','alabaster dancer','stone gardener'];
export const TRICKS = [
  {key:'1',name:'CHALK DUST',price:15,does:'your next freeze forgets twice as fast'},
  {key:'2',name:'DOVE FEED', price:20,does:'doves burst up — every head turns to them'},
  {key:'3',name:'GRAVEL SOCK',price:25,does:'silent steps for 8s, memory rises half'},
  {key:'4',name:'MIRROR SHARD',price:35,does:'a false statue glints across the court'},
  {key:'5',name:'GARDENER COAT',price:50,does:'one warden believes you belong here'},
];
export const LEVELS = GARDENS.length * DAWNS.length; // 240
export const MEDALS = LEVELS * 3;                     // UNSEEN / UNTOUCHED / FULL CARRY

function rng(seed){ let s = seed>>>0 || 1; return ()=>{ s=(s*1664525+1013904223)>>>0; return s/4294967296; }; }

// Grid 24x14. Hedges block sight and feet; plinths are safe ground:
// freeze on one and memory drains at full speed.
export function makeLevel(index){
  const garden = Math.floor(index/DAWNS.length), dawn = index%DAWNS.length;
  const r = rng(1000 + index*7919);
  const W=24,H=14, hedge=new Set(), key=(x,y)=>x+','+y;
  // hedge blocks in loose rows, never sealing the court
  for(let i=0;i<26;i++){
    const x=2+Math.floor(r()*20), y=2+Math.floor(r()*10), len=2+Math.floor(r()*3), horiz=r()<0.6;
    for(let j=0;j<len;j++){ const hx=horiz?x+j:x, hy=horiz?y:y+j;
      if(hx>1&&hx<W-2&&hy>1&&hy<H-2) hedge.add(key(hx,hy)); }
  }
  const start={x:1,y:7}, bank={x:6,y:12}, exit={x:22,y:7}, relic={x:12,y:7};
  // carve a guaranteed walking spine: start -> relic -> exit, and down to bank
  const carve=(a,b)=>{ let {x,y}=a; while(x!==b.x){ hedge.delete(key(x,y)); x+=Math.sign(b.x-x);} 
    while(y!==b.y){ hedge.delete(key(x,y)); y+=Math.sign(b.y-y);} hedge.delete(key(x,y)); };
  carve(start,relic); carve(relic,exit); carve(relic,bank); carve(start,bank);
  for(const p of [start,bank,exit,relic]) hedge.delete(key(p.x,p.y));
  const plinths=[];
  for(let i=0;i<9;i++){ const x=2+Math.floor(r()*20), y=1+Math.floor(r()*12);
    if(!hedge.has(key(x,y))) plinths.push({x,y,kind:STATUE_KINDS[i%STATUE_KINDS.length]}); }
  const nWard = 3 + Math.floor(garden/4) + (dawn>8?1:0); // 3..8
  const wardens=[];
  for(let i=0;i<nWard;i++){
    const w = WARDENS[(garden*3+i*5+dawn)%WARDENS.length];
    const cx=4+Math.floor(r()*16), cy=2+Math.floor(r()*10);
    wardens.push({...w, cx, cy, rx:2+Math.floor(r()*3), ry:1+Math.floor(r()*2),
      phase:r()*6.28, speed:0.25+r()*0.3, memory:0, belief:null});
  }
  return {index,garden,dawn,name:GARDENS[garden],dawnName:DAWNS[dawn],W,H,
    hedge:[...hedge].map(s=>s.split(',').map(Number)),start,bank,exit,relic,plinths,wardens};
}
export function wardenPos(w,t){
  return {x:w.cx+Math.cos(t*w.speed+w.phase)*w.rx, y:w.cy+Math.sin(t*w.speed+w.phase)*w.ry,
          dir:Math.atan2(Math.cos(t*w.speed+w.phase)*w.ry, -Math.sin(t*w.speed+w.phase)*w.rx)};
}
// Memory model shared by game and bot: moving inside a cone is remembered,
// freezing (statue-still) is forgotten at the warden's own forget rate.
export function memoryStep(memory, seenMoving, frozen, onPlinth, warden, dt){
  if(seenMoving) return Math.min(100, memory + dt*(frozen?0:46));
  const rate = (100/warden.forget) * (frozen?1:0.35) * (onPlinth?1.6:1);
  return Math.max(0, memory - dt*rate);
}
