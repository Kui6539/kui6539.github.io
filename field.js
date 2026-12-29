"use strict";
(() => {
  const $=id=>document.getElementById(id);
  const world=$("world"), view=window.aoiView;
  const compact=matchMedia("(max-width:700px),(max-aspect-ratio:4/5)");
  const SVG="http://www.w3.org/2000/svg";
  const path=(parent,d,width=1)=>{
    const item=document.createElementNS(SVG,"path");item.setAttribute("d",d);
    item.setAttribute("stroke-width",width);parent.append(item);
  };
  for (let i=0;i<180;i++){
    const a=i*Math.PI/90, r=i%15===0?226:i%5===0?232:238;
    const ray=n=>(n*Math.cos(a)).toFixed(1)+" "+(n*Math.sin(a)).toFixed(1);
    path($("radial"),"M"+ray(r)+"L"+ray(243),i%15===0?1.6:.7);
  }
  // Distorted survey contours. The sky and the instrument dial remain vector layers.
  for(const [cx,cy,start] of [[108,-60,30],[-105,902,150]]){
    for(let i=0;i<29;i++){
      let command="";
      for(let j=0;j<=176;j++){
        const a=j/176*Math.PI*2;
        const r=start+11*i+17*Math.sin(i*.25+a*3)+15*Math.sin(a*5+i*.15)+10*Math.sin(a*9-.3*i)+5*Math.sin(21*a+i*.21);
        command+=(j?"L":"M")+(cx+1.13*r*Math.cos(a)).toFixed(1)+" "+(cy+r*Math.sin(a)).toFixed(1);
      }
      path($("contours"),command+"Z",i%6===0?1.5:.65);
    }
  }
  const home=$("home"),far=$("far");
  let sat=$("satellite");
  let coast,orbiter,flat=false;
  const bounds=home.getBoundingClientRect();
  let homeVisible=bounds.bottom>0&&bounds.top<innerHeight;
  let w=0,h=0,sky=0,canvas=$("terrain");
  let elapsed=0,stamp=0,raf=0;

  function paintOrbit(){
    const a=2.46+elapsed*.134,tilt=-16*Math.PI/180;
    const x=Math.cos(a)*.467725*sky,y=Math.sin(a)*.09275*sky;
    const dx=x*Math.cos(tilt)-y*Math.sin(tilt);
    const dy=x*Math.sin(tilt)+y*Math.cos(tilt);
    far.style.transform="translate3d(calc(-50% + "+dx+"px),calc(-50% + "+dy+"px),0)";
    orbiter.draw(elapsed);
  }
  function travel(time){
    if(stamp)elapsed+=Math.min(100,time-stamp)*.001;
    stamp=time;
    paintOrbit();
    raf=requestAnimationFrame(travel);
  }
  function sync(){
    const {paused,covered,screen}=view();
    const active=screen==="home"&&!document.hidden&&!covered&&homeVisible;
    home.classList.toggle("idle",!active);
    coast.activate(active,paused);
    cancelAnimationFrame(raf);raf=stamp=0;
    if(!orbiter||!active)return;
    paintOrbit();
    if(!paused)raf=requestAnimationFrame(travel);
  }
  function size(){
    w=home.clientWidth;h=home.clientHeight;sky=$("sky").offsetWidth;
    const dpr=Math.min(Math.max(devicePixelRatio,1.35),compact.matches?2.75:2.1,Math.sqrt(4900000/(w*h)));
    coast.resize(w,h,dpr,compact.matches);
    if(orbiter)orbiter.resize(far.offsetWidth);
    sync();
  }
  function fallback(error){
    if(flat)return;
    console.warn("Using Canvas coast renderer",error);
    flat=true;
    const fresh=canvas.cloneNode(false);canvas.replaceWith(fresh);canvas=fresh;
    coast=window.createFallback(canvas);
    world.dataset.renderer="canvas";
    if(w)size();
  }
  try{
    coast=Topo.createCoast(canvas,fallback);
    world.dataset.renderer="webgl";
  }catch(error){fallback(error)}
  function softOrbit(){
    const fresh=sat.cloneNode(false);sat.replaceWith(fresh);sat=fresh;
    orbiter=Topo.createSoftOrbiter(sat);
    if(w)size();
  }
  if(!window.Topo){
    far.hidden=true;
  }else if(flat)softOrbit();
  else{
    try{
      orbiter=Topo.createOrbiter(sat);
      sat.addEventListener("webglcontextlost",softOrbit,{once:true});
    }catch{softOrbit()}
  }
  size();
  const watch=new IntersectionObserver(entries=>{
    homeVisible=entries.at(-1).intersectionRatio>0;
    sync();
  },{threshold:[0,.001]});
  watch.observe(home);
  document.addEventListener("visibilitychange",sync);
  window.addEventListener("viewchange",sync);
  let pending;
  new ResizeObserver(()=>{
    if(w===home.clientWidth&&h===home.clientHeight)return;
    clearTimeout(pending);pending=setTimeout(size,125);
  }).observe(home);
  window.addEventListener("resize",()=>{
    clearTimeout(pending);pending=setTimeout(size,125);
  });
})();
