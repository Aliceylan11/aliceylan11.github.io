const tau = Math.PI * 2;
const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)");
const motionButton = document.querySelector(".motion");
const root = document.documentElement;
let paused = reducedMotion.matches;

// Both canvases share a clock. Hidden canvases incur no per-frame drawing cost.
const scenes = [];
let frame = 0, lastFrame = null;
function tick(now) {
  frame = 0;
  if (paused || document.hidden) return;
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

function setPaused(value) {
  paused = value;
  root.dataset.motion = paused ? "off" : "on";
  const label = document.documentElement.lang === "en"
    ? (paused ? "Play animation" : "Pause animation")
    : (paused ? "Animasyonu oynat" : "Animasyonu duraklat");
  motionButton.setAttribute("aria-label",label);
  motionButton.title = label;
  motionButton.setAttribute("aria-pressed",String(paused));
  motionButton.firstElementChild.textContent = paused ? "▷" : "Ⅱ";
  schedule();
}
motionButton.addEventListener("click",() => setPaused(!paused));
reducedMotion.addEventListener("change",event => setPaused(event.matches));
document.addEventListener("visibilitychange",schedule);
setPaused(paused);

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
const buttons = [...document.querySelectorAll("[data-form]")];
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
    if (paused || event.button!==0) return;
    drag={x:event.clientX,y:event.clientY,yaw:targetYaw,pitch:targetPitch};
    copper.setPointerCapture(event.pointerId);
  });
  copper.addEventListener("pointermove",event => {
    if (paused) return;
    const box=copper.getBoundingClientRect();
    if (drag) {
      targetYaw=drag.yaw+(event.clientX-drag.x)/box.width*4;
      targetPitch=Math.max(-1,Math.min(1,drag.pitch+(event.clientY-drag.y)/box.height*2));
    } else if (event.pointerType==="mouse") {
      pointerOver=true;
      targetYaw=((event.clientX-box.left)/box.width-.5)*.95;
      targetPitch=((event.clientY-box.top)/box.height-.5)*.6;
    }
  });
  function release(){drag=null;pointerOver=false;}
  copper.addEventListener("lostpointercapture",release);
  copper.addEventListener("pointerleave",() => {
    if (!drag && pointerOver) {targetYaw=0;targetPitch=0;pointerOver=false;}
  });
}

let waveTime=0;
addScene(document.querySelector(".sound-art canvas"),(ctx,width,height,dt) => {
  waveTime+=dt;
  ctx.scale(width/600,height/340);
  for(let line=0;line<30;line++) {
    ctx.beginPath();
    ctx.strokeStyle=line%5===0 ? "#f6c9a7" : "#b88889";ctx.lineWidth=1.5;
    for(let x=0;x<=600;x+=4) {
      const t=x/600, envelope=Math.sin(t*Math.PI)**1.3;
      const y=110+line*3.1+Math.sin(t*14-line*.068-waveTime*1.6)*envelope*(62+12*Math.sin(waveTime*.73));
      if(x===0) ctx.moveTo(x,y);else ctx.lineTo(x,y);
    }
    ctx.stroke();
  }
});

const animatedItems=document.querySelectorAll(".project,.timeline>div,.contact-card,.about-grid>div:first-child");
if ("IntersectionObserver" in window) {
  const observer=new IntersectionObserver(entries => {
    for (const entry of entries) {
      entry.target.classList.toggle("in-view",entry.isIntersecting);
      if (entry.isIntersecting) entry.target.classList.add("arrive");
    }
  },{threshold:.12});
  animatedItems.forEach(el => observer.observe(el));
} else animatedItems.forEach(el => el.classList.add("in-view"));

// Only decorative layers follow the pointer. Links keep their hit targets.
for (const surface of document.querySelectorAll(".project-art,.contact-card")) {
  function follow(event) {
    if (paused) return;
    const box=surface.getBoundingClientRect();
    const x=(event.clientX-box.left)/box.width, y=(event.clientY-box.top)/box.height;
    surface.style.setProperty("--spot-x",(x*100)+"%");
    surface.style.setProperty("--spot-y",(y*100)+"%");
    surface.classList.add("lit");
  }
  surface.addEventListener("pointermove",follow);
  surface.addEventListener("pointerdown",follow);
  for (const event of ["pointerleave","pointercancel","pointerup"]) surface.addEventListener(event,() => surface.classList.remove("lit"));
}
