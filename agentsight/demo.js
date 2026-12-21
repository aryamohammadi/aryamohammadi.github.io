"use strict";
const $=s=>document.querySelector(s), $$=s=>Array.from(document.querySelectorAll(s));
const glyph={
film:'<rect x="2" y="4" width="20" height="16" rx="3"/><path d="m10 9 5 3-5 3Z" fill="currentColor"/>',
cursor:'<path stroke="none" fill="currentColor" fill-rule="evenodd" d="M12 .7 22.3 6.5v11L12 23.4 1.7 17.5v-11L12 .7Zm0 2.6L5 7.25h14L12 3.3ZM4 8.9V16l6.9 4V13L4 8.9Zm9.1 4.1v7l7-11.1-7 4.1Z"/>',
github:'<path fill="currentColor" stroke="none" d="M12 .8a11.45 11.45 0 0 0-3.62 22.3c.57.1.78-.25.78-.55v-2.14c-3.19.69-3.86-1.36-3.86-1.36-.52-1.32-1.27-1.67-1.27-1.67-1.04-.72.08-.7.08-.7 1.15.08 1.75 1.18 1.75 1.18 1.02 1.75 2.68 1.24 3.34.95.11-.74.4-1.24.73-1.53-2.55-.29-5.23-1.28-5.23-5.67 0-1.26.45-2.29 1.18-3.09-.12-.29-.51-1.46.12-3.05 0 0 .96-.31 3.15 1.18 1.79-.5 3.89-.5 5.7 0 2.19-1.49 3.15-1.18 3.15-1.18.63 1.59.24 2.76.12 3.05.73.8 1.18 1.83 1.18 3.09 0 4.4-2.69 5.37-5.24 5.66.41.36.77 1.06.77 2.13v3.16c0 .3.2.66.79.55A11.45 11.45 0 0 0 12 .8Z"/>',
merge:'<circle cx="6" cy="5" r="2.5"/><circle cx="6" cy="19" r="2.5"/><circle cx="18" cy="15" r="2.5"/><path d="M6 7.5v9M6 7.5c2 5 5 7.5 9.5 7.5"/>',
play:'<path fill="currentColor" stroke="none" d="M5 4.4c0-1.25 1.35-2.02 2.44-1.4l13.05 7.6a1.62 1.62 0 0 1 0 2.8L7.44 21A1.62 1.62 0 0 1 5 19.6Z"/>',
pause:'<path fill="currentColor" stroke="none" d="M5 4h5v16H5zm9 0h5v16h-5z"/>',
restart:'<path d="M3 11a9 9 0 1 1 2.3 7M3 5v6h6"/>',
doc:'<path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8ZM14 2v6h6M8 12h8M8 16h6"/>',
branch:'<circle cx="6" cy="5" r="2.5"/><circle cx="6" cy="19" r="2.5"/><circle cx="18" cy="19" r="2.5"/><path d="M6 7.5v9M6 8c0 6 12 1 12 8.5"/>',
database:'<ellipse cx="12" cy="5" rx="8.5" ry="3.3"/><path d="M3.5 5v14a8.5 3.3 0 0 0 17 0V5M3.5 12a8.5 3.3 0 0 0 17 0"/>',
terminal:'<path d="m4 5 7 7-7 7M12 19h8"/>',
expand:'<path d="M14.5 3H21v6.5M3 9.5V3h6.5m0 18H3v-6.5m18 0V21h-6.5"/>',
scan:'<path d="M4 8V5q0-2 2-2h3m6 0h3q2 0 2 2v3M4 16v3q0 2 2 2h3m6 0h3q2 0 2-2v-3M2 12h20"/>',
copy:'<rect x="8" y="8" width="13" height="13" rx="2.3"/><path d="M15 5a2 2 0 0 0-2-2H5a2 2 0 0 0-2 2v8a2 2 0 0 0 2 2"/>',
offline:'<path d="m2 2 20 20M3.5 6v13a8.5 3.3 0 0 0 15 2M20.5 16V5M4 12a8 3 0 0 0 8.5 3M8 2.3Q10 1.5 12 1.8A8.5 3.3 0 1 1 12 8.3M20.5 12Q20 13 19 13"/>',
code:'<path d="m7 7-5 5 5 5m10-10 5 5-5 5M14 4l-4 16"/>',
flask:'<path d="M9 3h6M10 3v7L4 19q-1 2 2 2h12q3 0 2-2l-6-9V3M8 14h8"/>',
contribution:'<circle cx="12" cy="12" r="4.6"/><path d="M2 12h5m10 0h5"/>',close:'<path d="m5 5 14 14M5 19 19 5"/>'};
const icon=name=>'<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round" stroke-linecap="round">'+glyph[name]+'</svg>';
$$('[data-icon]').forEach(i=>i.innerHTML=icon(i.dataset.icon));
const scenes=[
  {title:'Two transcripts, one session',desc:'Cursor writes a separate file for each subagent. Arya’s discovery logic counts only the parent, so delegated work stays in the same session.',tag:'',target:0,ms:6100},
  {title:'A subagent update refreshes the session',desc:'Only the subagent file changes, 120 seconds later. AgentSight uses the newest file time to refresh the cached session. The session count stays at one.',tag:'Cache refreshed',target:1,ms:6300},
  {title:'One ID across two workspaces',desc:'Cursor saved the same session ID under both repo and empty-window. AgentSight keeps the project copy even when the empty-window file is newer.',tag:'2 copies · 1 kept',target:0,ms:6400},
  {title:'A read-only lookup adds session details',desc:'Arya’s code matches the transcript ID to Cursor’s SQLite records. That gives AgentSight the model, working directory and exact session duration.',tag:'Read-only lookup',target:2,ms:6400},
  {title:'The database goes offline',desc:'When Cursor’s database is missing or locked, AgentSight still shows the prompt and delegated work. The fields that depend on SQLite stay empty.',tag:'Transcript only',target:2,ms:6200}
];
const controls=$$('.steps button'), nodes=$$('.node'), wires=$('#wires'), stage=$('.stage'), hero=$('#theater');
const motion=matchMedia('(prefers-reduced-motion: reduce)');
const mobile=matchMedia('(max-width:820px)');
const reset=$('#reset'),play=$('#play'), core=$('#core');
let scene=0,playing=false,paused=false,complete=false,elapsed=0,start=0,raf=0,stepTimer=0;
let active=runCase(0),beforePR=false;
const introLength=4700;
const startPositions=[.61,.13,.82,.29];
function draw(){
  const {width:w,height:h,left,top}=stage.getBoundingClientRect();
  function box(node){const b=node.getBoundingClientRect();return {x:b.left-left+b.width/2,y:b.top-top+b.height/2,w:b.width,h:b.height}}
  const c=box(core),out=box($('.report')),vertical=mobile.matches;
  let art='<defs><filter id="bloom" x="-200%" y="-200%" width="500%" height="500%" color-interpolation-filters="sRGB"><feGaussianBlur stdDeviation="4.2"/></filter><radialGradient id="glint"><stop stop-color="#fff"/><stop stop-color="#568fff" offset=".22" stop-opacity=".74"/><stop stop-color="#164bff" offset="1" stop-opacity="0"/></radialGradient></defs>';
  const r=c.w;
  const pt=(x,y)=>x.toFixed(1)+' '+y.toFixed(1);
  let seed=99;
  const prng=()=>{seed=seed*16807%2147483647;return seed/2147483647};
  for(let i=0;i<3;i++){
    const rx=r*(.577+i*.128),ry=rx*.525;
    art+='<ellipse cx="'+c.x+'" cy="'+(c.y+r*.09)+'" rx="'+rx+'" ry="'+ry+'" stroke="#668fff" stroke-opacity="'+(.19-i*.03)+'" stroke-width=".8" fill="none" '+(i===2?'stroke-dasharray="3 6"':'')+'/>';
    for(let j=0;j<6;j++){
      const a=prng()*Math.PI*2;
      const x=c.x+Math.cos(a)*rx, y=c.y+r*.09+Math.sin(a)*ry;
      art+='<circle cx="'+x+'" cy="'+y+'" r="'+(j===0?2.15:1.4)+'" fill="#77adff" opacity="'+(j===0?.88:.45)+'"/>';
      if(!j) art+='<circle cx="'+x+'" cy="'+y+'" r="11" fill="url(#glint)"/>';
    }
  }
  for(let i=0;i<100;i++){
    const x=c.x+(prng()-.5)*r*2.15, y=c.y+(prng()-.5)*r*1.31;
    art+='<circle cx="'+x+'" cy="'+y+'" r="'+(.5+prng())+'" opacity="'+(.1+prng()*.45)+'" fill="#76a6ff"/>';
  }
  if(!vertical)for(const dx of [-1,1])for(const dy of [-1,1]){
    const x=c.x+dx*r*.64,y=c.y+dy*r*.52;
    art+='<path d="M'+pt(x-4,y)+'h8m-4 -4v8" stroke="#697fb1" stroke-opacity=".6"/>';
  }
  let paths=[];
  nodes.forEach((node,i)=>{
    const b=box(node);
    let d;
    if(vertical){
      const sx=b.x,sy=b.y+b.h/2,ex=c.x+(i-1)*r*.26,ey=c.y-r*.095;
      d='M'+pt(sx,sy)+' C'+pt(sx,sy+(ey-sy)*.72)+' '+pt(ex,ey-(ey-sy)*.68)+' '+pt(ex,ey);
    }else{
      const sx=b.x+b.w/2,sy=b.y,ex=c.x-.245*r,ey=c.y+(i-1)*.13*r;
      d='M'+pt(sx,sy)+' C'+pt(sx+(ex-sx)*.56,sy)+' '+pt(ex-(ex-sx)*.46,ey)+' '+pt(ex,ey);
    }
    paths.push(d);
  });
  paths.push(vertical?'M'+pt(c.x,c.y+r*.26)+' L'+pt(out.x,out.y-out.h/2):'M'+pt(c.x+r*.26,c.y)+' L'+pt(out.x-out.w/2,out.y));
  paths.forEach((d,i)=>{
    const color=['#5a92ff','#54cffa','#ae83ff','#56e4cb'][i],dark=scene===4&&i===2,hi=i===3||scenes[scene].target===i;
    art+='<g class="route route'+i+'" fill="none" stroke="'+color+'" stroke-linecap="round">';
    if(dark){art+='<path d="'+d+'" stroke="#d1926b" stroke-opacity=".54" stroke-dasharray="4 7"/></g>';return}
    art+='<path d="'+d+'" stroke-width="8" stroke-opacity=".05"/><path d="'+d+'" stroke-width="4" stroke-opacity=".12"/><path d="'+d+'" stroke-width="1.35" stroke-opacity="'+(hi?.95:.69)+'"/>';
    if(!motion.matches){
      const dur=(i===3?1.96:2.6+i*.23),begin=-dur*startPositions[i];
      art+='<g class="pulse"><circle r="9" fill="'+color+'" opacity=".50" filter="url(#bloom)" stroke="none"/><circle r="3.1" fill="'+color+'" stroke="none"/><circle r="2.15" fill="#fff" stroke="none"/><animateMotion dur="'+dur+'s" begin="'+begin+'s" path="'+d+'" repeatCount="indefinite"/></g>';
      for(let t=1;t<=5;t++)art+='<circle class="pulse" r="'+(2.35-.24*t)+'" fill="'+color+'" stroke="none" opacity="'+(.81-.13*t)+'"><animateMotion dur="'+dur+'s" begin="'+(begin+.031*t)+'s" path="'+d+'" repeatCount="indefinite"/></circle>';
    }
    art+='</g>';
  });
  wires.setAttribute('viewBox','0 0 '+w+' '+h);
  wires.innerHTML=art;
}
const formatDuration=ms=>Math.floor(ms/60000)+'m '+Math.floor(ms/1000%60)+'s';
const shorten=id=>id.slice(0,3)+'…'+id.slice(-3);
function populate(){
 const s=active.session;
 if(beforePR){
   $('#count').textContent='0 sessions';
   $('#prompt').textContent='No Cursor activity found';
   for(const key of ['model','duration','workspace']){
     $('#'+key).textContent='—';$('#'+key).classList.add('unset');
   }
   return;
 }
 $('#count').textContent=active.count+' session'+(active.count===1?'':'s');
 $('#prompt').textContent='“'+s.prompt+'”';
 const data={model:s.model==='claude-sonnet-4-6'?'Claude Sonnet 4.6':s.model,duration:s.ms==null?null:formatDuration(s.ms),workspace:s.path};
 for(const [key,value] of Object.entries(data)){
   const el=$('#'+key);
   el.textContent=value||'—';
   el.classList.toggle('unset',!value);
 }
}
function animate(el,cls='enter'){
 el.classList.remove(cls);void el.offsetWidth;el.classList.add(cls);
}
function show(index,{guided=false,finish=false,initial=false,intro=false}={}){
 beforePR=intro;

 hero.classList.toggle('before',intro);
 hero.classList.toggle('prelookup',guided&&index<3&&!intro);
 clearTimeout(stepTimer);
 scene=index;const data=scenes[index];
 hero.dataset.scene=index;
 const waiting=(guided&&index<3)||index===3;
 active=runCase(index,waiting);
 controls.forEach((btn,i)=>btn.setAttribute('aria-pressed',String(index===i)));
 const s=active.session;
 nodes.forEach((node,i)=>node.classList.toggle('lit',!initial&&!finish&&i===data.target));
 $('.report').classList.toggle('lit',finish||index===3);
 $('.db').classList.toggle('offline',index===4);
 $('.db .tile').innerHTML=icon(index===4?'offline':'database');
 $('#dbLabel').textContent=index===4?'Database offline':'State database';
 $('#dbFile').textContent=index===4?'Unavailable':index===3?'Read-only':'state.vscdb';
 $('#fileParent').textContent=index===2?'2 workspaces':shorten(s.id)+'.jsonl';
 $('#fileChild').textContent=index===1?'Modified +'+s.updated+'s':shorten(childID)+'.jsonl';
 $('#tag').textContent=intro?'Before PR #149':finish?'Session restored':data.tag;
 $('#tag').classList.toggle('warn',index===4);
 $('#summary').textContent=intro?'Why Cursor sessions were missing':finish?'One session, ready to inspect':data.title;
 $('#desc').textContent=intro?'AgentSight couldn’t read Cursor’s network messages. Arya and Alec made existing sessions visible by reading the files Cursor already saved.':finish?'With the database back online, AgentSight can show the model, duration and workspace again. Arya’s discovery and enrichment work shipped in PR #149 with Alec Asdourian.':data.desc;
 populate();
 if(!initial){animate($('.copy'));animate($('#tag'));animate($('.report-content'));animate(core,'lightup')}
 if(index===3&&!guided)stepTimer=setTimeout(finishLookup,motion.matches?0:970);
 draw();
}
function finishLookup(){
  active=runCase(3);populate();animate($('.metrics'));$('#dbFile').textContent='state.vscdb';
}
function syncControls(){
  hero.classList.toggle('paused',paused);
  if(paused)wires.pauseAnimations?.();else wires.unpauseAnimations?.();
  hero.classList.toggle('running',playing||paused);
  const state=playing?'pause':complete?'restart':'play';
  play.innerHTML='<i>'+icon(state)+'</i>'+(playing?'Pause':complete?'Replay':paused?'Resume':'Play demo');
}
function tick(time){
  if(!playing)return;
  elapsed=Math.max(0,time-start);
  if(beforePR&&elapsed>=introLength){
   start=time;elapsed=0;show(0,{guided:true});
  }
  if(scene===3&&active.waiting&&elapsed>950)finishLookup();
  if(!beforePR&&elapsed>=scenes[scene].ms){
    if(scene===scenes.length-1){
      stop();complete=true;show(0,{finish:true});syncControls();return;
    }
    start=time;elapsed=0;show(scene+1,{guided:true});
  }
  hero.style.setProperty('--progress',scene===0?((beforePR?0:introLength)+elapsed)/(introLength+scenes[0].ms):elapsed/scenes[scene].ms);
  raf=requestAnimationFrame(tick);
}
function stop(pause=false){
  cancelAnimationFrame(raf);
  playing=false;paused=pause;complete=false;
  if(!pause)elapsed=0;
  syncControls();
}
function playDemo(){
  if(playing){stop(true);return}
  if(!paused){show(0,{guided:true,intro:true});elapsed=0}
  playing=true;paused=false;complete=false;
  start=performance.now()-elapsed;syncControls();
  if(mobile.matches||hero.getBoundingClientRect().bottom>window.innerHeight){
    const y=Math.max(0,stage.getBoundingClientRect().top+window.scrollY-(mobile.matches?72:Math.max(94,window.innerHeight-hero.offsetHeight-26)));
    window.scrollTo({top:y,behavior:motion.matches?'instant':'smooth'});
  }
  raf=requestAnimationFrame(tick);
}
play.addEventListener('click',playDemo);
reset.addEventListener('click',()=>{stop();show(0,{initial:true});animate(core,'lightup')});
controls.forEach((btn,i)=>btn.addEventListener('click',()=>{stop();show(i)}));
document.addEventListener('visibilitychange',()=>{if(document.hidden&&playing)stop(true)});
new ResizeObserver(draw).observe(stage);
document.fonts.ready.then(draw);
motion.addEventListener('change',draw);
mobile.addEventListener('change',draw);
show(0,{initial:true});
