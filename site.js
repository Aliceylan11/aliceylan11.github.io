'use strict';
const $ = s => document.querySelector(s);
const all = s => [...document.querySelectorAll(s)];
const root = document.documentElement;
const t = (tr,en) => root.lang === 'en' ? en : tr;
const reduced = matchMedia('(prefers-reduced-motion: reduce)');
const active = () => !reduced.matches && root.dataset.motion !== 'off';
const motion = $('.motion');
let finishDelivery;
let transition;
function syncMotion(){
  motion.setAttribute('aria-pressed',String(!active()));
  motion.title = active()?t('Hareketi duraklat','Pause motion'):t('Hareketi sürdür','Resume motion');
  if (!active()) {
    finishDelivery?.();
    transition?.skipTransition();
    document.getAnimations().forEach(a=>a.cancel());
    if($('.scene')){
      all('.shot').forEach(el=>el.remove());
      all('[data-scene]').forEach(g=>g.style.display=g.dataset.scene===$('[data-form][aria-pressed=true]').dataset.form?'':'none');
    }
  }
}
try { root.dataset.motion = localStorage.getItem('portfolio-motion') || 'on'; } catch {}
motion.onclick = ()=>{
  root.dataset.motion = active() ? 'off' : 'on';
  try { localStorage.setItem('portfolio-motion',root.dataset.motion); } catch {}
  syncMotion();
};
reduced.addEventListener('change',syncMotion);
syncMotion();
// Keep the final layout usable even if an effect is interrupted or unsupported.
const running=new WeakMap();
function play(el,id,frames,duration=320,delay=0,easing='cubic-bezier(.18,.78,.22,1)'){
  if(!el?.animate || !active() || document.hidden)return;
  running.get(el)?.cancel();
  const anim=el.animate(frames,{id,duration,delay,fill:'backwards',easing});
  running.set(el,anim);
  return anim;
}
function reveal(el,delay=0){
  play(el,'copper-cut',[
    {clipPath:'inset(-8% 100% -18% -4%)',translate:'-8px 0'},
    {clipPath:'inset(-8% -4% -18% -4%)',translate:'0 0'}
  ],360,delay);
}
function trace(el,delay){
  const length=Math.ceil(el.getTotalLength())+1;
  play(el,'trace-line',[{strokeDasharray:String(length),strokeDashoffset:length},
    {strokeDasharray:String(length),strokeDashoffset:0}],430,delay);
}
const glide='cubic-bezier(.42,0,.15,1)';
const palette=['#ffb580','#8ed7fc','#9bdec3'];
function svgNode(tag,props,parent){
  const node=document.createElementNS('http://www.w3.org/2000/svg',tag);
  for(const [k,v] of Object.entries(props))node.setAttribute(k,v);
  parent.append(node);
  return node;
}
// Transient drawings have no hit targets and leave no timers or hidden panels.
function disposeAfter(node,anim){
  if(!anim){node.remove();return;}
  const remove=()=>node.remove();
  anim.finished.then(remove,remove);
}
function clearShot(){
  all('.shot').forEach(el=>el.remove());
  for(const el of all('.art [data-scene],.art [data-scene] *,.scene .tag,.curation')){
    running.get(el)?.cancel();
  }
  all('[data-scene]').forEach(g=>g.style.display=g.dataset.scene===$('[data-form][aria-pressed=true]').dataset.form?'':'none');
}
// Trace a single light path through the real logo, name and drawing positions.
function lightTrail(){
  const parent=$('.hero'), frame=parent.getBoundingClientRect();
  const logo=$('.brand svg').getBoundingClientRect(), name=$('#ad').getBoundingClientRect();
  const stop=$('.period').getBoundingClientRect(), art=$('.art').getBoundingClientRect();
  const sx=logo.left+logo.width/2-frame.left, sy=logo.bottom-frame.top;
  const x=stop.left+stop.width/2-frame.left, y=name.top+.78*name.height-frame.top;
  const cx=art.left+art.width/2-frame.left, cy=art.top+.47*art.height-frame.top;
  const bend=Math.max(8,name.left-frame.left-16), margin=frame.width-bend;
  const mobile=art.top>name.bottom;
  const exit=mobile?'Q'+margin+' '+y+' '+margin+' '+(y+32)+' V'+(cy-52)+' Q'+margin+' '+cy+' '+(margin-48)+' '+cy+' H'+cx:
    ' C'+(x+70)+' '+y+' '+(cx-120)+' '+cy+' '+cx+' '+cy;
  const under=name.bottom-frame.top+9;
  const d='M'+sx+' '+sy+' Q'+sx+' 0 '+bend+' 14 V'+(under-22)+' Q'+bend+' '+under+' '+(bend+22)+' '+under+
    ' H'+(x-46)+' C'+(x-6)+' '+under+' '+(x-22)+' '+y+' '+x+' '+y+exit;
  const overlay=svgNode('svg',{class:'shot trail-light','aria-hidden':true,width:'100%',height:'100%',
    viewBox:'0 0 '+frame.width+' '+frame.height,preserveAspectRatio:'none'},parent);
  const ray=svgNode('path',{d,fill:'none',stroke:'#ffd0a0','stroke-width':1.5,'stroke-linecap':'round'},overlay);
  const len=Math.ceil(ray.getTotalLength());
  ray.setAttribute('stroke-dasharray',len+' '+len);
  const draw=play(ray,'signature-light',[
    {strokeDashoffset:len,opacity:0},{strokeDashoffset:len*.9,opacity:1,offset:.08},
    {strokeDashoffset:0,opacity:1,offset:.8},{strokeDashoffset:-len,opacity:0}
  ],1040,80,'linear');
  const ember=svgNode('circle',{r:4,fill:'#fff6de'},overlay);
  ember.style.offsetPath='path("'+d+'")';
  if(ember.style.offsetPath){
    play(ember,'ember',[{offsetDistance:'0%',opacity:0},{offsetDistance:'10%',opacity:1,offset:.1},
      {offsetDistance:'100%',opacity:1}],832,80,'linear');
  }else ember.remove();
  disposeAfter(overlay,draw);
}
// The same two outlines bend from shelf edges into phones or orbital rings.
function silhouette(project,side){
  const pts=[];
  for(let k=0;k<64;k++){
    const a=k*Math.PI/32, u=Math.cos(a),v=Math.sin(a);
    let x,y;
    if(project===0){
      const edge=Math.abs(u)+Math.abs(v);
      x=165*u/edge;y=84*v/edge+side*101;
    }else if(project===1){
      const round=n=>Math.sign(n)*Math.pow(Math.abs(n),.22);
      x=132*side+71*round(u);y=132*round(v)-side*(22*round(u)+16)-31;
    }else{
      x=u*155-v*side*51;y=u*side*93+v*83-6;
    }
    pts.push((k?'L':'M')+(330+x).toFixed(1)+' '+(217+y).toFixed(1));
  }
  return pts.join('')+'Z';
}
function bridge(from,to){
  const group=svgNode('g',{class:'shot contours',fill:'none'},$('.art'));
  let last;
  for(const side of [-1,1]){
    const a=silhouette(from,side), b=silhouette(to,side);
    const ring=svgNode('path',{d:b,stroke:palette[to],'stroke-width':2},group);
    const start={d:'path("'+a+'")',stroke:palette[from]};
    const end={d:'path("'+b+'")',stroke:palette[to]};
    last=play(ring,'reshape',[
      {...start,opacity:0},{...start,opacity:1,offset:.12},
      {...end,opacity:1,offset:.74},{...end,opacity:0}
    ],620,side===1?35:0,glide);
  }
  disposeAfter(group,last);
}
function focusLight(index,base,opening){
  const art=$('.art'), fx=svgNode('g',{class:'shot optics',color:palette[index]},art);
  art.insertBefore(fx,art.querySelector('[data-scene]'));
  const halo=svgNode('ellipse',{cx:330,cy:216,rx:275,ry:202,fill:'url(#lens)'},fx);
  const defs=svgNode('radialGradient',{id:'lens'},fx);
  svgNode('stop',{'stop-color':palette[index],'stop-opacity':.66},defs);
  svgNode('stop',{offset:1,'stop-color':palette[index],'stop-opacity':0},defs);
  const speed=opening?810:540;
  play(halo,'exposure',[{scale:'.1',opacity:0},{scale:'.77',opacity:1,offset:.34},{scale:'1.18',opacity:0}],speed,base,glide);
  for(const side of [-1,1]){
    const dial=svgNode('circle',{cx:330,cy:216,r:side>0?180:190,stroke:'currentColor',
      'stroke-dasharray':side>0?'96 6 8 6 16 124':'1 9',fill:'none','stroke-width':1.6},fx);
    play(dial,'aperture',[{rotate:(side*40)+'deg',scale:'.36',opacity:0},
      {opacity:.88,offset:.3},{rotate:(side*-18)+'deg',scale:'1.14',opacity:0}],speed,base,glide);
  }
  const flare=svgNode('path',{d:'M28 216H632',stroke:'currentColor','stroke-width':2},fx);
  disposeAfter(fx,play(flare,'flare',[{scale:'0 1',opacity:0},{scale:'1 1',opacity:.86,offset:.32},
    {scale:'.1 1',opacity:0}],speed,base,glide));
}
function openingMark(){
  const art=$('.art');
  const seal=svgNode('g',{class:'shot monogram'},art);
  const mark=$('.brand svg').cloneNode(true);
  mark.setAttribute('x','205');mark.setAttribute('y','109');
  mark.setAttribute('width','250');mark.setAttribute('height','214');
  mark.setAttribute('stroke-width','1.4');
  seal.append(mark);
  const path=mark.querySelector('path');
  const len=Math.ceil(path.getTotalLength());
  path.setAttribute('stroke-dasharray',len+' '+len);
  play(path,'copper-engraving',[{strokeDashoffset:len},{strokeDashoffset:0}],515,65,'cubic-bezier(.35,0,.2,1)');
  disposeAfter(seal,play(seal,'monogram',[{scale:'1.22',opacity:0},{scale:'1',opacity:1,offset:.22},
    {scale:'.92',opacity:1,offset:.72},{scale:'.14',opacity:0}],925,0,glide));
}
function showDiagram(index,base=0,opening=false){
  if(!active() || document.hidden)return;
  const group=$('[data-scene="'+index+'"]');
  const dir=index===1?-1:1;
  focusLight(index,Math.max(0,base-110),opening);
  play(group,'focus',[
    {opacity:0,scale:'.39',rotate:(dir*-11)+'deg'},
    {opacity:1,scale:'1.035',rotate:(dir*.9)+'deg',offset:.71},
    {opacity:1,scale:'1',rotate:'0deg'}
  ],opening?720:520,base,glide);
  group.querySelectorAll('.slab').forEach((el,i)=>{
    // The database supports the upper sheets. The phones flank the hub.
    const start=index===0?'0 '+(i-1)*99+'px':(i?-122:122)+'px 0';
    play(el,'assemble',[{translate:start,opacity:.12},{translate:'0 0',opacity:1}],opening?560:420,base+i*53,glide);
  });
  group.querySelectorAll('.wire,.edge').forEach((el,i)=>trace(el,base+65+i*28));
  if(index===2){
    play(group.querySelector('.orbit'),'word-space',[{scale:'1 .08',rotate:'-38deg'},{scale:'1 1',rotate:'0deg'}],560,base,glide);
    group.querySelectorAll('.neighbor').forEach((el,i)=>{
      play(el,'word-branch',[{scale:'.23',opacity:0},{scale:'1',opacity:1}],340,base+125+i*44);
    });
  }
  all('[data-caption="'+index+'"] .tag,[data-caption="'+index+'"] .curation').forEach((el,i)=>reveal(el,base+225+i*45));
}
function intro(replay=false){
  if(!active() || document.hidden || !$('.intro'))return;
  if(!replay && location.hash && location.hash!=='#semanticsantra')return;
  if(!replay)try{
    if(sessionStorage.getItem('ali-intro-v2'))return;
    sessionStorage.setItem('ali-intro-v2','1');
  }catch{return;}
  clearShot();
  trace($('.brand path'),0);
  lightTrail();
  openingMark();
  reveal($('.intro .kicker'),105);
  for(const [i,el] of all('#ad .given,#ad .family').entries()){
    play(el,'signature',[
      {transform:'perspective(520px) translateY(.42em) rotateX(-58deg)',clipPath:'inset(-15% 100% -25% -10%)',color:'#ffad77'},
      {transform:'perspective(520px) translateY(-.025em) rotateX(4deg)',clipPath:'inset(-15% -10% -25% -10%)',color:'#ffe2bf',offset:.72},
      {transform:'perspective(520px) translateY(0) rotateX(0deg)',clipPath:'inset(-15% -10% -25% -10%)',color:'#f7f3ed'}
    ],595,155+i*135,glide);
  }
  play($('#ad .period'),'copper-point',[{scale:'0'},{scale:'1.65',textShadow:'0 0 18px #ff9560',offset:.53},{scale:'1',textShadow:'none'}],360,610);
  play($('.lead'),'byline',[{translate:'0 .55em',opacity:.45},{translate:'0 0',opacity:1}],490,295);
  showDiagram(Number($('[data-form][aria-pressed=true]').dataset.form),790,true);
}
// Native page transitions are optional. Do not route or delay link clicks.
function onNavigation(e){
  transition=e.viewTransition;
  if(!transition)return;
  // Chrome rejects ready if a media change or another navigation cancels the swap.
  transition.ready.catch(()=>{});
  const current=transition;
  const done=()=>{if(current===transition)transition=null;};
  current.finished.then(done,done);
  if(!active()){transition.skipTransition();return;}
  const url=e.type==='pageswap'?e.activation?.entry?.url:window.navigation?.activation?.from?.url;
  if(!url || !$('.projects'))return;
  const heading=all('.summary h3 a').find(a=>a.pathname===new URL(url).pathname)?.parentElement;
  if(!heading)return;
  const rect=heading.getBoundingClientRect();
  if(rect.top<0 || rect.bottom>innerHeight)return;
  heading.style.viewTransitionName='case-title';
  const clear=()=>heading.style.removeProperty('view-transition-name');
  current.finished.then(clear,clear);
}
window.addEventListener('pageswap',onNavigation);
window.addEventListener('pagereveal',onNavigation);
// Reveal details once, just as their containing section comes into view.
function whenVisible(selector,fn){
  const el=$(selector);
  if(!el || !active() || !('IntersectionObserver' in window))return;
  const observer=new IntersectionObserver(([entry])=>{
    if(!entry.isIntersecting)return;
    observer.disconnect();
    if(active()&&!el.matches(':focus-within'))fn(el);
  },{rootMargin:'0px 0px -6%'});
  observer.observe(el);
}
function projectMotion(){
  all('.papers b').forEach((el,i)=>play(el,'unfold',[{translate:[40,-40,0][i]+'% 12%',rotate:[16,-17,0][i]+'deg'},{translate:'0 0',rotate:'0deg'}],400,i*55));
  all('.bubbles b').forEach((el,i)=>bubbleMotion(el,i,90+120*i));
  all('.words b').forEach((el,i)=>play(el,'word-link',[{translate:'-45% '+(i?-20:20)+'px',opacity:0},{translate:'0 0',opacity:1}],340,120+i*85));
}
function bubbleMotion(el,mine,delay=0){
  play(el,'bubble',[{translate:(mine?12:-12)+'px 8px',scale:'.88',opacity:.3},{translate:'0 0',scale:'1',opacity:1}],230,delay);
}
function turnPage(direction=1){
  play($('.reader'),'sheet',[{transform:'perspective(700px) translateX('+direction*14+'px) rotateY('+direction*14+'deg) rotate('+direction*2+'deg)'},
    {transform:'perspective(700px) translateX(0) rotateY(0deg) rotate(0deg)'}],340);
  reveal($('.reader [data-sheet]:not([hidden]) pre'),45);
}
whenVisible('.projects',projectMotion);
whenVisible('.timeline',el=>el.querySelectorAll(':scope > div').forEach((row,i)=>reveal(row.firstElementChild,i*75)));
whenVisible('.cert-grid',el=>el.querySelectorAll('img').forEach((img,i)=>play(img,'certificates',
  [{translate:'0 18px',rotate:'-2deg'},{translate:'0 0',rotate:'0deg'}],350,i*65)));
whenVisible('#iletisim .kicker',el=>reveal(el));
whenVisible('.reader',()=>turnPage());
whenVisible('.network',el=>el.querySelectorAll('.phone').forEach((phone,i)=>play(phone,'handshake',
  [{translate:(i?18:-18)+'px 0',rotate:(i?3:-3)+'deg'},{translate:'0 0',rotate:'0deg'}],380,i*60)));
whenVisible('.boards',el=>el.querySelectorAll('.bars i').forEach((bar,i)=>play(bar,'measure',
  [{scale:'0 1'},{scale:'1 1'}],340,(i%5)*42)));
whenVisible('.resume header',el=>reveal(el.querySelector('.kicker')));
function selectOne(selector,b){
  all(selector).forEach(item=>item.setAttribute('aria-pressed',String(item===b)));
}
const menu=$('.menu'), nav=$('nav');
function toggleMenu(open){
  menu.setAttribute('aria-expanded',String(open));
  nav.classList.toggle('open',open);
  if(open) nav.querySelector('a').focus();
}
menu.onclick = ()=>toggleMenu(!nav.classList.contains('open'));
document.addEventListener('keydown',e=>{
  if (e.key==='Escape' && nav.classList.contains('open')) {toggleMenu(false);menu.focus();}
});
document.addEventListener('click',e=>{if(!menu.contains(e.target)) toggleMenu(false);});
document.addEventListener('focusin',e=>{if(!e.target.closest('.mast'))toggleMenu(false);});
const language=$('.language'), other=language.getAttribute('href');
function localize(){language.href=other+location.hash;}
localize();
window.addEventListener('hashchange',localize);
$('.print')?.addEventListener('click',()=>window.print());

if($('.scene')){
  const art=$('.art');
  if('IntersectionObserver' in window) new IntersectionObserver(([e])=>art.classList.toggle('away',!e.isIntersecting)).observe(art);
  const tilt=(x,y)=>{
    art.style.setProperty('--rx',(-y*10)+'deg');
    art.style.setProperty('--ry',(x*14)+'deg');
  };
  art.onpointermove=e=>{
    if(!active() || e.pointerType!=='mouse')return;
    const r=art.parentElement.getBoundingClientRect();
    tilt((e.clientX-r.left)/r.width-.5,(e.clientY-r.top)/art.clientHeight-.5);
  };
  art.onpointerleave=()=>tilt(0,0);
  function chooseProject(b,animate=true){
    if(b.getAttribute('aria-pressed')==='true')return;
    const before=$('[data-form][aria-pressed=true]');
    const from=Number(before.dataset.form), to=Number(b.dataset.form);
    const outgoing=$('[data-scene="'+from+'"]');
    clearShot();
    selectOne('[data-form]',b);
    all('[data-scene]').forEach(g=>{
      const shown=g.dataset.scene===b.dataset.form;
      g.style.display=shown?'':'none';
    });
    all('[data-caption]').forEach(c=>c.hidden=c.dataset.caption!==b.dataset.form);
    $('.scene').style.setProperty('--light',palette[to]);
    if(!animate || !active() || document.hidden)return;
    outgoing.style.display='';
    const shift=from<to?-1:1;
    const exit=play(outgoing,'fold',[
      {scale:'1',opacity:1,rotate:'0deg'},
      {scale:'.86',opacity:.6,rotate:(shift*4)+'deg',offset:.44},
      {scale:'.25',opacity:0,rotate:(shift*18)+'deg'}
    ],320,0,glide);
    const retire=()=>{
      if(running.get(outgoing)===exit && before.getAttribute('aria-pressed')!=='true')outgoing.style.display='none';
    };
    if(exit)exit.finished.then(retire,retire);
    else retire();
    bridge(from,to);
    showDiagram(to,168);
    const start=before.getBoundingClientRect(), end=b.getBoundingClientRect();
    const bar=document.createElement('i');
    bar.className='shot traveller';
    bar.setAttribute('aria-hidden','true');
    b.append(bar);
    disposeAfter(bar,play(bar,'selector',[
      {translate:(start.left-end.left)+'px 0',scale:(start.width/end.width)+' 1',background:palette[from],opacity:1},
      {translate:'0 0',scale:'1 1',background:palette[to],opacity:1,offset:.81},
      {translate:'0 0',opacity:0}
    ],440,0,glide));
    play($('[data-caption="'+to+'"] a'),'new-action',
      [{translate:(-shift*16)+'px 0',opacity:.4},{translate:'0 0',opacity:1}],300,95);
  }
  all('[data-form]').forEach(b=>b.onclick=()=>chooseProject(b));
  if(location.hash==='#semanticsantra')chooseProject($('[data-form="2"]'),false);
  $('.replay').onclick=()=>intro(true);
  intro();
  all('[data-layout]').forEach(b=>b.onclick=()=>{
    selectOne('[data-layout]',b);
    const titles=all('.projects h3');
    const old=titles.map(el=>el.getBoundingClientRect());
    $('.projects').dataset.layout=b.dataset.layout;
    const next=titles.map(el=>el.getBoundingClientRect());
    titles.forEach((el,i)=>{
      const dx=Math.max(-72,Math.min(72,old[i].left-next[i].left));
      const dy=Math.max(-30,Math.min(30,old[i].top-next[i].top));
      play(el,'layout',[{translate:dx+'px '+dy+'px'},{translate:'0 0'}],265,i*36);
    });
    if(b.dataset.layout==='gallery')projectMotion();
  });
  $('#copy').onclick=async()=>{
    try {
      await navigator.clipboard.writeText($('.mail').textContent);
      $('#iletisim [role=status]').textContent=t('Adres kopyalandı.','Address copied.');
    } catch {
      const range=document.createRange();
      range.selectNodeContents($('.mail'));
      getSelection().removeAllRanges();
      getSelection().addRange(range);
      $('#iletisim [role=status]').textContent=t('Adres seçildi. Kopyalamak için Ctrl+C kullan.','Address selected. Press Ctrl+C to copy.');
    }
  };
}
if($('.catalog')){
  const input=$('#search'), items=all('[data-page]');
  let chosen=items[0];
  function show(b){
    const previous=chosen;
    chosen=b;
    selectOne('[data-page]',b);
    all('[data-sheet]').forEach(p=>{
      p.hidden=p.dataset.sheet!==b?.dataset.page;
    });
    $('.empty').hidden=!!b;
    if(b && previous!==b)turnPage(items.indexOf(b)<items.indexOf(previous)?-1:1);
    $('.count').textContent=items.filter(i=>!i.hidden).length+t(' materyal',' resources')+(b?' · '+b.lastChild.textContent:'');
  }
  function filter(){
    const type=$('[data-filter][aria-pressed=true]').dataset.filter;
    const old=items.map(b=>b.hidden?null:b.offsetTop);
    const norm=str=>str.toLocaleLowerCase(root.lang).normalize('NFD').replace(/[\u0300-\u036f]/g,'').replaceAll('ı','i');
    for(const b of items) b.hidden=(type!=='all' && b.dataset.type!==type) || !norm(b.lastChild.textContent).includes(norm(input.value.trim()));
    show(chosen && !chosen.hidden ? chosen : items.find(b=>!b.hidden));
    items.forEach((b,i)=>{
      if(b.hidden)return;
      const dy=old[i]===null?12:Math.min(32,Math.max(-32,old[i]-b.offsetTop));
      if(dy)play(b,'shelf',[{translate:'0 '+dy+'px'},{translate:'0 0'}],230);
    });
  }
  all('[data-filter]').forEach(b=>b.onclick=()=>{selectOne('[data-filter]',b);filter();});
  items.forEach(b=>b.onclick=()=>show(b));
  input.oninput=filter;
  $('#clear').onclick=()=>{input.value='';$('[data-filter]').click();input.focus();};
  const form=$('.add form');
  form.onsubmit=e=>{
    e.preventDefault();
    const data=new FormData(form);
    const key=String(items.length);
    const b=document.createElement('button');
    const sheet=document.createElement('section');
    b.dataset.page=sheet.dataset.sheet=key;
    b.dataset.type=data.get('type');
    const type=document.createElement('small');
    type.textContent=b.dataset.type;
    b.append(type,data.get('title').trim());
    sheet.innerHTML='<div class="kicker"></div><h3></h3><p></p><button class="remove"></button>';
    sheet.querySelector('.kicker').textContent=t('Yerel örnek · ','Local sample · ')+b.dataset.type;
    sheet.querySelector('h3').textContent=data.get('title');
    sheet.querySelector('p').textContent=data.get('note');
    const remove=sheet.querySelector('.remove');
    remove.textContent=t('Örneği kaldır','Remove sample');
    remove.onclick=()=>{
      items.splice(items.indexOf(b),1);
      sheet.remove();b.remove();chosen=null;filter();input.focus();
    };
    items.push(b);
    $('.resources').append(b);
    $('.reader').append(sheet);
    b.onclick=()=>show(b);
    input.value='';
    $('[data-filter]').click();
    show(b);
    form.reset();$('.add').open=false;b.focus();
  };
  filter();
}
if($('.chat')){
  const input=$('#message'), sender=$('#from'), screens=all('.messages'), status=$('.chat [role=status]');
  const send=$('.composer button'), packet=$('.track i');
  let transit;
  function append(i,from,text){
    const bubble=document.createElement('span');
    bubble.textContent=text;
    if(i===from) bubble.className='mine';
    screens[i].append(bubble);
    screens[i].scrollTop=screens[i].scrollHeight;
    bubbleMotion(bubble,i===from);
  }
  $('.composer').onsubmit=e=>{
    e.preventDefault();
    const text=input.value.trim(), from=sender.selectedIndex;
    if(!text || send.disabled){input.focus();return;}
    input.value='';input.focus();
    send.disabled=true;
    append(from,from,text);
    const role=i=>sender.options[i].text;
    const route=role(from)+' → SignalR → '+role(1-from);
    status.textContent=route;
    finishDelivery=()=>{
      finishDelivery=null;
      transit?.cancel();
      append(1-from,from,text);
      status.textContent=route+t(' · İki ekranda da görünüyor.',' · Visible on both screens.');
      send.disabled=false;
    };
    if(!active() || !packet.animate) return finishDelivery();
    const travel=packet.parentElement.clientWidth-packet.offsetWidth;
    transit=packet.animate([{transform:'translateX(0)',opacity:1},
      {transform:'translateX('+travel/2+'px) scale(1.65)',opacity:1},
      {transform:'translateX('+travel+'px)',opacity:1}],
      {duration:720,direction:from?'reverse':'normal',easing:'ease-in-out'});
    play($('.path b'),'relay',[{color:'#ffe2ac',textShadow:'0 0 14px #ffbd7f'},{color:'var(--accent)',textShadow:'none'}],310,300);
    transit.onfinish=()=>finishDelivery?.();
  };
  $('.reset').onclick=()=>{
    transit?.cancel();finishDelivery=null;
    screens.forEach(el=>el.replaceChildren(el.firstElementChild));
    input.value='';sender.selectedIndex=0;send.disabled=false;
    status.textContent=t('Başlangıç konuşmasına dönüldü.','Conversation reset.');
    input.focus();
  };
}
if($('#results')){
  const rows=JSON.parse($('#results').textContent);
  const fields=all('fieldset').map(s=>[...s.querySelectorAll('select')]);
  const lists=all('.bars');
  function render(){
    const pair=fields.map(f=>rows.find(m=>f.every(s=>String(m[s.name])===s.value)));
    const common=pair[0].scores.map(([word])=>word).filter(word=>pair[1].scores.some(([w])=>w===word));
    pair.forEach(({scores},side)=>{
      const list=lists[side];
      const prev=new Map([...list.children].map(row=>[row.firstChild.textContent,row.offsetTop]));
      scores.forEach(([word,value],i)=>{
        let row=list.children[i];
        if(!row){
          row=document.createElement('li');
          row.innerHTML='<b></b><i aria-hidden="true"></i><output></output>';
          list.append(row);
        }
        row.firstChild.textContent=word;
        row.lastChild.textContent=value.toLocaleString(root.lang,{minimumFractionDigits:4,maximumFractionDigits:4});
        row.classList.toggle('shared',common.includes(word));
        row.style.setProperty('--value',String(value));
        const old=prev.get(word);
        if(prev.size && old===undefined){
          play(row,'new-word',[{translate:'-12px 0',opacity:.3},{translate:'0 0',opacity:1}],260,25*i);
        }else if(old!==undefined && old!==row.offsetTop){
          play(row,'rank-change',[{translate:'0 '+(old-row.offsetTop)+'px'},{translate:'0 0'}],350);
        }
      });
    });
    const ranks=$('.ranks');
    ranks.replaceChildren();
    if(common.length){
      const table=document.createElement('table');
      const heading=table.insertRow();
      for(const title of [t('Kelime','Word'),t('A sırası','Rank A'),t('B sırası','Rank B'),t('Skor farkı','Score change')+' (B − A)']){
        const th=document.createElement('th');th.scope='col';th.textContent=title;heading.append(th);
      }
      for(const word of common){
        const row=table.insertRow();
        const [a,b]=pair.map(m=>m.scores.findIndex(([w])=>w===word));
        const diff=pair[1].scores[b][1]-pair[0].scores[a][1];
        const delta=diff.toLocaleString(root.lang,{signDisplay:'exceptZero',minimumFractionDigits:4,maximumFractionDigits:4});
        for(const label of [word,a+1,b+1,delta]) row.insertCell().textContent=label;
      }
      ranks.append(table);
    }
    $('.report').textContent=(pair[0]===pair[1]?t('Aynı model seçili. ','Same model selected. '):'')+
      t('İlk beşte ortak kelime sayısı ','Words in common ')+common.length+' / 5'+(common.length?' · '+common.join(', '):'');
  }
  all('.selectors select').forEach(el=>el.onchange=render);
  all('[data-diff]').forEach(b=>b.onclick=()=>{
    fields[1].forEach((s,i)=>{
      const a=fields[0][i].selectedIndex;
      s.selectedIndex=i===Number(b.dataset.diff)?1-a:a;
    });
    render();
  });
  $('.reset').onclick=()=>{
    fields.flat().forEach(s=>s.selectedIndex=Math.max(0,[...s.options].findIndex(o=>o.defaultSelected)));
    render();
  };
  render();
}

// Optional canvas scene, initialized only on the first request.
if($('#studio')){
  const dialog=$('#studio');
  let initialized=false;
  $('.open3d').onclick=()=>{
    dialog.showModal();
    if(!initialized){initStudio(dialog);initialized=true;}
    dialog.dispatchEvent(new Event('resume'));
  };
  $('.close').onclick=()=>dialog.close();
}
function initStudio(dialog){
const tau = Math.PI * 2;
let paused=!active();
const scenes = [];
let frame = 0, lastFrame = null;
function tick(now) {
  frame = 0;
  if (paused || document.hidden || !dialog.open) return;
  if (lastFrame === null || now - lastFrame >= 1000 / 40 - 1) {
    const dt = lastFrame === null ? 0 : Math.min((now - lastFrame) / 1000, .08);
    lastFrame = now;
    for (const scene of scenes) if (scene.visible) scene.draw(dt);
  }
  if (scenes.some(scene => scene.visible)) frame = requestAnimationFrame(tick);
}
function schedule() {
  if (frame) cancelAnimationFrame(frame);
  lastFrame = null;
  frame = requestAnimationFrame(tick);
}
function addScene(canvas, render) {
  const ctx = canvas.getContext("2d");
  if (!ctx) return;
  let width = 1, height = 1, scale = 1;
  const scene = { visible:true, draw(dt) {
    ctx.setTransform(scale,0,0,scale,0,0);
    ctx.clearRect(0,0,width,height);
    render(ctx,width,height,dt);
  }};
  scenes.push(scene);
  function resize() {
    const box = canvas.getBoundingClientRect();
    width = box.width; height = box.height;
    scale = Math.min(devicePixelRatio || 1, 1.65);
    canvas.width = Math.round(width * scale);
    canvas.height = Math.round(height * scale);
    scene.draw(0);
  }
  resize();
  if ("ResizeObserver" in window) new ResizeObserver(resize).observe(canvas);
  else window.addEventListener("resize",resize);
  if ("IntersectionObserver" in window) new IntersectionObserver(([entry]) => {
    scene.visible = entry.isIntersecting;
    schedule();
  }).observe(canvas);
  return scene;
}

// Each form has matching threads and vertices so the same strand can travel
// continuously from the knot to a globe or a folded sheet.
const threads = 104, samples = 56;
const vertexCount = threads * samples;
const forms = Array.from({length:3},() => new Float32Array(vertexCount * 3));
function knotAt(t) {
  const radius = 1.42 + .55*Math.cos(3*t);
  return [radius*Math.cos(2*t),radius*Math.sin(2*t),.82*Math.sin(3*t)];
}
for (let i = 0; i < threads; i++) {
  const t = tau*i/threads;
  const center = knotAt(t), ahead = knotAt(t+.001);
  const tangent = ahead.map((v,k) => v-center[k]);
  const length = Math.hypot(...tangent);
  const [tx,ty,tz] = tangent.map(v => v/length);
  const flat = Math.hypot(tx,ty), nx = ty/flat, ny = -tx/flat;
  const latitude = Math.PI*((i+.5)/threads-.5);
  for (let j=0; j<samples; j++) {
    const v=tau*j/(samples-1), c=Math.cos(v), s=Math.sin(v);
    const k=(i*samples+j)*3;
    forms[0].set([center[0]+.45*(c*nx-s*tz*ny),center[1]+.45*(c*ny+s*tz*nx),center[2]+.45*s*(tx*ny-ty*nx)],k);
    const ribs = 1+.065*Math.sin(6*v+3*latitude);
    const radius = 1.86*ribs*Math.cos(latitude);
    forms[1].set([radius*c,2*Math.sin(latitude),radius*s],k);
    const u=i/(threads-1)*2-1, w=j/(samples-1)*2-1;
    forms[2].set([w*2.05,.78*Math.sin(3.1*w+2.6*u)+.22*Math.cos(4*u)+u*.47,u*1.66+.28*Math.cos(3*w)],k);
  }
}

const copper = document.querySelector("#copper");
const buttons = [...document.querySelectorAll("[data-shape]")];
const current = forms[0].slice(), origin = current.slice();
const screen = new Float32Array(vertexCount * 3);
let selected = 0, blend = 1, age = 0, autoCycle = true, elapsed = 0;
let assembly = paused ? 1 : 0;
let yaw = 0, pitch = 0, targetYaw = 0, targetPitch = 0;
let drag = null, pointerOver = false;
const inks = Array.from({length:24},(_,index) => {
  const f=index/23;
  return 'rgb('+Math.round(69+181*f)+','+Math.round(64+143*f)+','+Math.round(76+91*f)+')';
});
function chooseForm(index, manual) {
  if (manual) autoCycle=false;
  if (index===selected) return;
  origin.set(current);
  selected=index; age=0; blend=paused ? 1 : 0;
  buttons.forEach((button,i) => button.setAttribute("aria-pressed",String(i===selected)));
  if (paused) sculpture.draw(0);
}
buttons.forEach((button,i) => button.addEventListener("click",() => chooseForm(i,true)));

const sculpture = addScene(copper,(ctx,width,height,dt) => {
  elapsed+=dt; age+=dt;
  assembly = paused ? 1 : Math.min(1,assembly+dt/.95);
  if (autoCycle && age>8) chooseForm((selected+1)%forms.length,false);
  blend=Math.min(1,blend+dt/1.45);
  const smooth=blend*blend*(3-2*blend);
  const ease=1-Math.exp(-dt*8);
  yaw+=(targetYaw-yaw)*ease; pitch+=(targetPitch-pitch)*ease;
  const turn=.16+elapsed*.20+yaw, tilt=-.34+Math.sin(elapsed*.44)*.14+pitch;
  const sy=Math.sin(turn), cy=Math.cos(turn), sx=Math.sin(tilt), cx=Math.cos(tilt);
  const size=Math.min(width/5.32,height/5.1), midX=width*.5, midY=height*.5;
  const paths=Array.from({length:24},() => new Path2D());
  const target=forms[selected];
  for (let i=0;i<vertexCount;i++) {
    const k=3*i;
    for (let n=k;n<k+3;n++) current[n]=origin[n]+(target[n]-origin[n])*smooth;
    const x=current[k], y=current[k+1], z=current[k+2];
    const xx=cy*x+sy*z, zz=-sy*x+cy*z, yy=cx*y-sx*zz, depth=sx*y+cx*zz;
    const lens=7.3/(7.3-depth*.32);
    // Unroll the latitude rings from a flat sheet as the scene opens.
    let projectedX = (xx*.97+yy*.22)*lens, projectedY = (yy*.97-xx*.22)*lens;
    if (assembly<1) {
      const ring = Math.floor(i/samples)/(threads-1);
      const unfold = Math.min(1,Math.max(0,(assembly-ring*.22)/.78));
      const remaining = (1-unfold)**3;
      const flatX = (i%samples/(samples-1)-.5)*3.9;
      const flatY = (ring-.5)*1.8+.25*Math.sin(flatX*2+ring*5);
      projectedX += remaining*(flatX-projectedX);
      projectedY += remaining*(flatY-projectedY);
    }
    screen[k]=midX+projectedX*size;
    screen[k+1]=midY+projectedY*size;
    screen[k+2]=depth;
    if (i%samples===0) continue;
    const glint=.15*Math.cos(i%samples/samples*tau-elapsed*1.2);
    const bin=Math.max(0,Math.min(23,Math.floor((depth*.205+.53+glint)*23)));
    paths[bin].moveTo(screen[k-3],screen[k-2]);
    paths[bin].lineTo(screen[k],screen[k+1]);
  }
  // The outer hairline and its satellites stay in a separate orbital plane.
  ctx.save();ctx.translate(midX,midY);ctx.rotate(-.48);
  ctx.lineWidth=.8;ctx.strokeStyle="rgba(202,159,138,.27)";
  ctx.beginPath();ctx.ellipse(0,0,size*2.56,size*1.35,0,0,tau);ctx.stroke();
  for (let i=0;i<3;i++) {
    const t=elapsed*.38+i*tau/3;
    ctx.beginPath();ctx.fillStyle=i===0 ? "#ffcea7" : "#a78474";
    ctx.arc(Math.cos(t)*size*2.56,Math.sin(t)*size*1.35,i===0 ? 2.8 : 1.8,0,tau);ctx.fill();
  }
  ctx.restore();
  for (let i=0;i<paths.length;i++) {
    ctx.lineWidth=.6+i*.026;ctx.strokeStyle=inks[i];ctx.stroke(paths[i]);
  }
  // A handful of highlights travels along the surface, following the morph.
  ctx.fillStyle="#ffdfbc";
  for(let i=0;i<16;i++) {
    const point=((i*37%threads)*samples+Math.floor((elapsed*7+i*13)%(samples-1)))*3;
    if(screen[point+2]<.1) continue;
    ctx.beginPath();ctx.arc(screen[point],screen[point+1],1.35,0,tau);ctx.fill();
  }
});

if (sculpture) {
  document.querySelector(".studio-controls").hidden=false;
  copper.addEventListener("pointerdown",event => {
    if (event.button!==0) return;
    drag={x:event.clientX,y:event.clientY,yaw:targetYaw,pitch:targetPitch};
    copper.setPointerCapture(event.pointerId);
  });
  copper.addEventListener("pointermove",event => {

    const box=copper.getBoundingClientRect();
    if (drag) {
      targetYaw=drag.yaw+(event.clientX-drag.x)/box.width*4;
      targetPitch=Math.max(-1,Math.min(1,drag.pitch+(event.clientY-drag.y)/box.height*2));
    } else if (!paused && event.pointerType==="mouse") {
      pointerOver=true;
      targetYaw=((event.clientX-box.left)/box.width-.5)*.95;
      targetPitch=((event.clientY-box.top)/box.height-.5)*.6;
    }
    if(paused){yaw=targetYaw;pitch=targetPitch;sculpture.draw(0);}
  });
  function release(){drag=null;pointerOver=false;}
  copper.addEventListener("lostpointercapture",release);
  copper.addEventListener("pointerleave",() => {
    if (!drag && pointerOver) {targetYaw=0;targetPitch=0;pointerOver=false;}
  });
}


  const stop=$('.stop3d');
  function refresh(){
    paused=!active();
    stop.hidden=reduced.matches;
    stop.textContent=motion.title;
    if(paused){blend=1;sculpture.draw(0);}
    schedule();
  }
  stop.onclick=()=>motion.click();
  motion.addEventListener('click',refresh);
  reduced.addEventListener('change',refresh);
  document.addEventListener('visibilitychange',schedule);
  dialog.addEventListener('resume',refresh);
  dialog.addEventListener('close',schedule);
  copper.addEventListener('keydown',event=>{
    const move={ArrowLeft:[-.25,0],ArrowRight:[.25,0],ArrowUp:[0,-.22],ArrowDown:[0,.22]}[event.key];
    if(!move)return;
    event.preventDefault();
    targetYaw+=move[0];targetPitch=Math.max(-1,Math.min(1,targetPitch+move[1]));
    if(paused){yaw=targetYaw;pitch=targetPitch;sculpture.draw(0);}
  });
}
