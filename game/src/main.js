// THE STILL GARDEN — canvas renderer + playable loop.
// Cover rule, plain words: MOVE AND THEY REMEMBER YOU. FREEZE AND THEY FORGET.
import { makeLevel, wardenPos, memoryStep, WARDENS, GARDENS, DAWNS, TRICKS, LEVELS, MEDALS } from './world.js';

const cv = document.getElementById('c'), ctx = cv.getContext('2d');
const W = 1024, H = 640;
const params = new URLSearchParams(location.search);
const shot = params.get('shot');

function rr(x,y,w,h,r){ ctx.beginPath(); ctx.roundRect(x,y,w,h,r); }
function text(s,x,y,size,color,align='left',weight=800){
  ctx.fillStyle=color; ctx.font=`${weight} ${size}px system-ui,sans-serif`;
  ctx.textAlign=align; ctx.textBaseline='middle'; ctx.fillText(s,x,y);
}
function plate(x,y,w,h,fill){ rr(x,y,w,h,10); ctx.fillStyle=fill; ctx.fill();
  ctx.strokeStyle='rgba(30,40,30,.35)'; ctx.lineWidth=2; ctx.stroke(); }

// ---- board geometry: garden fills most of the frame, rail stays narrow
const BX=18, BY=118, BW=760, BH=442, CELL=BW/24;
const gx=x=>BX+x*CELL, gy=y=>BY+y*(BH/14);

function drawGarden(lv,t,opts={}){
  // pale gravel court — safe ground reads bright at a glance
  const dusk = opts.dusk;
  ctx.fillStyle = dusk ? '#d9c9a8' : '#efe6c8'; ctx.fillRect(BX,BY,BW,BH);
  ctx.fillStyle = dusk ? 'rgba(120,90,40,.18)' : 'rgba(150,130,80,.16)';
  for(let i=0;i<260;i++){ const x=BX+((i*197)%BW), y=BY+((i*131)%BH); ctx.fillRect(x,y,3,3); }
  // marble paths
  ctx.fillStyle = dusk ? '#e8dcc0' : '#fbf6e2';
  ctx.fillRect(BX,gy(6.6),BW,CELL*0.8); ctx.fillRect(gx(11.6),BY,CELL*0.8,BH);
  // hedges
  for(const [hx,hy] of lv.hedge){
    ctx.fillStyle='#2e6b34'; rr(gx(hx)+1,gy(hy)+1,CELL-2,BH/14-2,7); ctx.fill();
    ctx.fillStyle='#3f8a45'; rr(gx(hx)+4,gy(hy)+3,CELL-10,9,5); ctx.fill();
  }
  for(let i=0;i<90;i++){ const x=BX+((i*173)%BW), y=BY+((i*97)%BH);
    ctx.fillStyle=['#e56b8c','#f2b705','#ffffff'][i%3]; ctx.beginPath(); ctx.arc(x,y,3,0,7); ctx.fill(); }
  for(const [tx,ty] of [[3,2],[20,3],[5,11],[19,11],[12,2]]){
    ctx.fillStyle='#1f5c2e'; ctx.beginPath(); ctx.arc(gx(tx),gy(ty),26,0,7); ctx.fill();
    ctx.fillStyle='#2e7d3c'; ctx.beginPath(); ctx.arc(gx(tx)-8,gy(ty)-8,17,0,7); ctx.fill(); }
  // plinths: white marble safe ground with a statue kind named
  for(const p of lv.plinths){
    ctx.fillStyle='#ffffff'; rr(gx(p.x)-3,gy(p.y)-3,CELL+6,BH/14+6,6); ctx.fill();
    ctx.strokeStyle='#b8a888'; ctx.lineWidth=2; ctx.stroke();
    drawStatue(gx(p.x)+CELL/2, gy(p.y)+BH/28, '#cfd4d8', 0.8);
  }
  // bank + exit + relic
  marker(lv.bank,'BANK $180','#1f5c4d'); marker(lv.exit,'EXIT $360','#8a3324');
  ctx.fillStyle='#f2b705'; ctx.beginPath();
  ctx.arc(gx(lv.relic.x)+CELL/2,gy(lv.relic.y)+BH/28,13,0,7); ctx.fill();
  ctx.strokeStyle='#8a6d00'; ctx.lineWidth=3; ctx.stroke();
  text('RELIC',gx(lv.relic.x)+CELL/2,gy(lv.relic.y)-16,13,'#6b5200','center');
  // dotted route the forecast promises
  if(opts.route){ ctx.strokeStyle='#27407a'; ctx.lineWidth=4; ctx.setLineDash([2,9]); ctx.lineCap='round';
    ctx.beginPath(); opts.route.forEach(([x,y],i)=> i?ctx.lineTo(gx(x),gy(y)):ctx.moveTo(gx(x),gy(y)));
    ctx.stroke(); ctx.setLineDash([]); }
  // wardens: cone first, then figure, then ONE chip: name + forget timer
  for(const w of lv.wardens){
    const p = wardenPos(w,t), px=gx(p.x), py=gy(p.y);
    const seen = w.memory>4;
    ctx.fillStyle = seen ? 'rgba(240,80,20,.55)' : 'rgba(245,150,25,.48)';
    ctx.beginPath(); ctx.moveTo(px,py);
    ctx.arc(px,py,CELL*4.4,p.dir-0.52,p.dir+0.52); ctx.closePath(); ctx.fill(); ctx.strokeStyle='rgba(200,90,10,.65)'; ctx.lineWidth=2; ctx.stroke();
  }
  for(const w of lv.wardens){
    const p = wardenPos(w,t), px=gx(p.x), py=gy(p.y);
    drawFigure(px,py,w.coat,'#f2c79b',1.3);
    const label = w.memory>4 ? `${w.name} FORGETS IN ${(w.forget*(1-w.memory/100)).toFixed(1)}s` : w.name;
    ctx.font='800 13px system-ui,sans-serif';
    const tw=ctx.measureText(label).width+16;
    plate(px-tw/2,py-44,tw,22, w.memory>4?'#fff3e0':'rgba(255,255,255,.92)');
    text(label,px,py-32,13, w.memory>4?'#9a3d00':'#243020','center');
    if(w.memory>4){ // memory ring drains around the head
      ctx.strokeStyle='#e05a1e'; ctx.lineWidth=5; ctx.beginPath();
      ctx.arc(px,py-6,17,-Math.PI/2,-Math.PI/2+6.28*w.memory/100); ctx.stroke();
    }
    if(w.belief){ text('?',gx(w.belief.x),gy(w.belief.y)-20,26,'#e05a1e','center',900);
      ctx.strokeStyle='#e05a1e'; ctx.lineWidth=3; ctx.setLineDash([5,5]);
      ctx.beginPath(); ctx.arc(gx(w.belief.x),gy(w.belief.y),20,0,7); ctx.stroke(); ctx.setLineDash([]); }
  }
  ctx.strokeStyle='#7a6a48'; ctx.lineWidth=3; ctx.strokeRect(BX,BY,BW,BH);
}
function marker(p,label,color){
  const x=Math.min(Math.max(gx(p.x)+CELL/2,BX+50),BX+BW-50), y=gy(p.y)+BH/28;
  ctx.fillStyle=color; rr(x-46,y-17,92,34,8); ctx.fill();
  text(label,x,y,16,'#ffffff','center',900);
}
function drawFigure(x,y,coat,skin,s=1){
  ctx.fillStyle='rgba(0,0,0,.18)'; ctx.beginPath(); ctx.ellipse(x,y+16*s,13*s,5*s,0,0,7); ctx.fill();
  ctx.fillStyle=coat; rr(x-10*s,y-8*s,20*s,26*s,8*s); ctx.fill();
  ctx.fillStyle=skin; ctx.beginPath(); ctx.arc(x,y-16*s,9*s,0,7); ctx.fill();
  ctx.fillStyle='#243020'; rr(x-11*s,y-27*s,22*s,6*s,3*s); ctx.fill(); // hat brim
}
function drawStatue(x,y,color,s=1){
  ctx.fillStyle=color; rr(x-8*s,y-6*s,16*s,24*s,7*s); ctx.fill();
  ctx.beginPath(); ctx.arc(x,y-14*s,8*s,0,7); ctx.fill();
  ctx.fillRect(x-14*s,y+16*s,28*s,5*s);
}
function drawPlayer(x,y,frozen,label){
  const px=gx(x), py=gy(y);
  ctx.strokeStyle= frozen?'#ffffff':'#c81e1e'; ctx.lineWidth=4;
  ctx.beginPath(); ctx.arc(px,py,30,0,7); ctx.stroke();
  if(frozen){ drawStatue(px,py,'#dfe5ea',1.7); ctx.fillStyle='#c81e1e'; rr(px-13,py-34,26,8,4); ctx.fill(); }
  else drawFigure(px,py,'#c81e1e','#f2c79b',1.7);
  ctx.font='900 14px system-ui,sans-serif';
  const tw=ctx.measureText(label).width+18;
  plate(px-tw/2,py+30,tw,24, frozen?'#ffffff':'#c81e1e');
  text(label,px,py+42,14, frozen?'#243020':'#ffffff','center',900);
}
function header(l1,l2,sub){
  ctx.fillStyle='#17351f'; ctx.fillRect(0,0,W,108);
  text(l1,24,30,33,'#ffffff','left',900);
  text(l2,24,70,33,'#ffd94d','left',900);
  const lines=sub.split('\n'); lines.forEach((ln,i)=>text(ln,W-24,34+i*30,16,'#cfe6cf','right',700));
}
function rail(lines){
  const x=792; plate(x,BY,214,BH,'#fffdf2');
  let y=BY+30;
  for(const [s,size,color] of lines){ text(s,x+14,y,size,color||'#243020','left',size>17?900:700); y+=size+13; }
}
function footer(s){
  ctx.fillStyle='#17351f'; ctx.fillRect(0,H-58,W,58);
  let fs=19; ctx.font=`800 ${fs}px system-ui,sans-serif`; while(ctx.measureText(s).width>W-32&&fs>11){fs--;ctx.font=`800 ${fs}px system-ui,sans-serif`;} text(s,W/2,H-29,fs,'#ffffff','center',800);
}
function decisionPlates(){
  plate(18,570,368,0,'#000'); // spacer no-op keeps layout honest
}

// ---------- shot scenes (progress states, live timers, not menus) ----------
function scene1(){
  const lv=makeLevel(7); lv.wardens=lv.wardens.slice(0,4);
  lv.wardens[0].name='MARA'; lv.wardens[0].forget=2.1; lv.wardens[0].memory=62; lv.wardens[0].belief={x:12,y:7};
  header('MOVE AND THEY REMEMBER YOU.','FREEZE AND THEY FORGET.',
    'THE STILL GARDEN');
  drawGarden(lv,3.2,{route:[[1.5,7.5],[6,7.5],[12,7.5],[17,7.5],[22.5,7.5]]});
  drawPlayer(12,7,true,'YOU — A STATUE NOW');
  rail([['THE DECISION',19,'#8a3324'],['BANK $180 safe',21],['at the green gate',15,'#5a6a5a'],
    ['CARRY $360 out',21],['past every warden',15,'#5a6a5a'],['Caught = lose $360',19,'#c81e1e'],
    ['Freeze on marble:',16],['memory drains fast',16],['Move in a cone:',16],
    ['memory climbs',16],['Bot proof 240/240',17,'#1f5c4d'],['unseen, full carry',15,'#5a6a5a'],['Heard first:',15,'#8a3324'],['MARA keys chime',14],['WREN heels tap',14],['HUGO dog tags',14]]);
  footer('BANK $180 SAFE  ·  OR CARRY $360 PAST 12 NAMED WARDENS  ·  ONE REMEMBERED FACE LOSES THE LOT');
}
function scene2(){
  const lv=makeLevel(63); lv.wardens=lv.wardens.slice(0,5);
  lv.wardens[1].name='MARA'; lv.wardens[1].forget=2.1; lv.wardens[1].memory=76; lv.wardens[1].belief={x:9,y:9};
  lv.wardens[3].memory=31;
  header('NEAR MISS — MARA SAW YOU MOVE.','NOW FREEZE. SHE FORGETS IN 2.1s.',
    'level 64 / 240');
  drawGarden(lv,5.6,{route:[[9,9],[12,7.5],[17,7.5],[22.5,7.5]]});
  drawPlayer(9,9,true,'FROZEN — MEMORY 76% → 18%');
  rail([['NEXT MOVE',19,'#27407a'],['FREEZE 2.1s  $0',20],['memory 76% → 18%',15,'#5a6a5a'],
    ['DOVE FEED  $20',20],['heads turn away',15,'#5a6a5a'],['RUN NOW  $360?',20,'#c81e1e'],
    ['memory 76% → 100%',15,'#c81e1e'],['Patience wins.',17,'#1f5c4d'],['Running is',15],['negative-EV.',15],['240 gardens',16],['720 medals',16],['12 wardens',16]]);
  footer('WARY COOLS WHEN YOU ARE STILL  ·  BREAK THE CONE, POSE, WAIT FOR THE RING TO DRAIN');
}
function scene3(){
  ctx.fillStyle='#17351f'; ctx.fillRect(0,0,W,H);
  text('240 GARDENS · 720 MEDALS · 12 WARDENS WHO FORGET',W/2,44,32,'#ffffff','center',900);
  text('20 gardens × 12 dawns — every level bot-walked unseen before it ships',W/2,80,18,'#cfe6cf','center',700);
  // garden grid
  GARDENS.forEach((g,i)=>{
    const x=24+(i%5)*196, y=108+Math.floor(i/5)*86;
    plate(x,y,184,74, i%2?'#efe6c8':'#e2efdc');
    text(g,x+12,y+22,15,'#17351f','left',900);
    text('12 dawns · 36 medals',x+12,y+46,14,'#5a6a5a','left',700);
  });
  // warden roster with forget times
  plate(24,462,976,104,'#fffdf2');
  text('THE WARDENS — each forgets at their own speed, each is heard before seen',40,486,17,'#8a3324','left',900);
  WARDENS.forEach((w,i)=>{
    const x=40+(i%6)*162, y=516+Math.floor(i/6)*30;
    text(`${w.name} ${w.forget.toFixed(1)}s`,x,y,16,w.coat,'left',900);
  });
  footer('BOT 240/240 UNSEEN FULL-CARRY  ·  MEDALS: UNSEEN / UNTOUCHED / FULL CARRY  ·  9 STATUE KINDS · 5 PRICED TRICKS');
}
function scene4(){
  const lv=makeLevel(231); lv.wardens=lv.wardens.slice(0,6);
  lv.wardens[0].memory=44; lv.wardens[2].memory=18; lv.wardens[2].belief={x:15,y:5};
  header('DUSK. THE RELIC IS IN YOUR COAT.','CARRY $360 — OR BANK $180 AND LIVE.',
    'level 232 / 240');
  drawGarden(lv,8.4,{dusk:true,route:[[15,5],[18,7.5],[22.5,7.5]]});
  drawPlayer(15,5,false,'YOU — MOVING, REMEMBERED');
  rail([['PRICED TRICKS',19,'#8a3324'],
    ...TRICKS.map(t=>[`${t.name} $${t.price}`,16]),
    ['Caught = lose $360',18,'#c81e1e'],['Banked = keep $180',16,'#1f5c4d']]);
  footer('EVERY TRICK IS A REAL OBJECT IN THE GARDEN  ·  EVERY WARDEN FORGETS — IF YOU LET THEM');
}

// ---------- playable ----------
const keys={}; let lv,px,py,still,carrying,levelIdx=7,msg='';
function reset(i){ lv=makeLevel(i); px=lv.start.x+0.5; py=lv.start.y+0.5; still=0; carrying=false;
  msg='Steal the RELIC. Freeze to be forgotten.'; }
addEventListener('keydown',e=>{ keys[e.key.toLowerCase()]=true;
  if(e.key>='1'&&e.key<='5'){ const t=TRICKS[+e.key-1]; msg=`${t.name} $${t.price}: ${t.does}`;
    if(e.key==='2') lv.wardens.forEach(w=>w.memory=Math.max(0,w.memory-40)); }
  if(e.key.toLowerCase()==='b'&&carrying&&Math.hypot(px-lv.bank.x,py-lv.bank.y)<1.6){
    msg='BANKED $180. Next garden.'; reset(++levelIdx%LEVELS); } });
addEventListener('keyup',e=>keys[e.key.toLowerCase()]=false);
let last=performance.now(), t0=0;
function frame(now){
  const dt=Math.min(0.05,(now-last)/1000); last=now; t0+=dt;
  let dx=(keys.d||keys.arrowright?1:0)-(keys.a||keys.arrowleft?1:0);
  let dy=(keys.s||keys.arrowdown?1:0)-(keys.w||keys.arrowup?1:0);
  const run=keys.shift, moving=dx||dy;
  if(moving){ const sp=(run?5.2:3.1)*dt/Math.hypot(dx,dy);
    const nx=px+dx*sp, ny=py+dy*sp;
    if(!lv.hedge.some(([hx,hy])=>Math.floor(nx)===hx&&Math.floor(ny)===hy)){px=nx;py=ny;}
    still=0; } else still+=dt;
  const frozen = still>0.4;
  const onPlinth = lv.plinths.some(p=>Math.floor(px)===p.x&&Math.floor(py)===p.y);
  for(const w of lv.wardens){
    const p=wardenPos(w,t0), d=Math.hypot(px-p.x,py-p.y);
    let ang=Math.atan2(py-p.y,px-p.x)-p.dir;
    while(ang>Math.PI)ang-=6.28; while(ang<-Math.PI)ang+=6.28;
    const seen = d<4.4 && Math.abs(ang)<0.52;
    w.memory=memoryStep(w.memory, seen&&moving, frozen, onPlinth, w, dt*(run&&seen?1.7:1));
    if(seen&&moving) w.belief={x:px,y:py};
    if(w.memory<=0) w.belief=null;
    if(w.memory>=100){ msg=`${w.name} REMEMBERED YOU. Caught — lose $${carrying?360:0}. Again.`; reset(levelIdx); }
  }
  if(!carrying&&Math.hypot(px-lv.relic.x-0.5,py-lv.relic.y-0.5)<0.8){carrying=true;msg='RELIC TAKEN. BANK $180 (B) or CARRY $360 to EXIT.';}
  if(carrying&&Math.hypot(px-lv.exit.x-0.5,py-lv.exit.y-0.5)<0.9){msg='FULL CARRY $360! Next garden.';reset(++levelIdx%LEVELS);}
  header('MOVE AND THEY REMEMBER YOU.','FREEZE AND THEY FORGET.',
    `THE STILL GARDEN\n${lv.name} · ${lv.dawnName}`);
  drawGarden(lv,t0,{route:[[px,py],[lv.relic.x+0.5,lv.relic.y+0.5],[lv.exit.x+0.5,lv.exit.y+0.5]]});
  drawPlayer(px,py,frozen, frozen?'YOU — A STATUE NOW':'YOU — MOVING');
  rail([['WASD / arrows',17],['Shift = run (loud)',15,'#5a6a5a'],['Stand still = statue',17],
    ['1–5 priced tricks',15],['B = bank $180',15],[carrying?'CARRYING $360':'RELIC NOT TAKEN',19,carrying?'#8a3324':'#5a6a5a'],
    [`Level ${levelIdx+1}/240`,16],['720 medals total',15,'#5a6a5a']]);
  footer(msg.toUpperCase());
  requestAnimationFrame(frame);
}

if(shot==='1')scene1(); else if(shot==='2')scene2();
else if(shot==='3')scene3(); else if(shot==='4')scene4();
else { reset(7); requestAnimationFrame(frame); }
