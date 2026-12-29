"use strict";
(() => {
  const canvas=document.getElementById("tides");
  const ctx=canvas?.getContext("2d");
  if(!ctx)return;
  const {sin,cos,PI}=Math;
  let w,h,cols,rows,stride,land,points,ink,signal,compact;
  let accent="";
  let visible=false,paused=true,dirty=true,clock=0,stamp=0,frame=0;

  function resize(){
    w=canvas.clientWidth;h=canvas.clientHeight;
    if(!w||!h)return;
    const dpr=Math.min(devicePixelRatio||1,2.2,Math.sqrt(3200000/(w*h)));
    canvas.width=Math.round(w*dpr);canvas.height=Math.round(h*dpr);
    ctx.setTransform(canvas.width/w,0,0,canvas.height/h,0,0);
    compact=w<740||w/h<.85;
    cols=Math.max(88,Math.min(228,Math.ceil(w/8)));
    rows=compact?36:56;
    stride=cols+1;
    points=new Float32Array(stride*(rows+1));
    // The ridge rises from the lower margin to the seaward edge.
    land=Array.from({length:stride},(_,i)=>{
      const u=i/cols;
      const s=Math.max(0,Math.min(1,(u-.37)/.66));
      const ridge=s*s*(3-2*s);
      return {u,ridge,base:.833-.673*ridge+.032*cos(14*u),depth:.26+.42*ridge,
        x:u*w,skew:.35*u*(1-u)*w/rows};
    });
    // Fade the mesh in the two reading columns, leaving the edges and gutter lit.
    function ramp(rgb){
      const grad=ctx.createLinearGradient(0,0,w,0);
      const stops=compact?[[0,.63],[.12,.19],[.6,.13],[.85,.2],[1,.69]]:
        [[0,.96],[.18,.62],[.36,.31],[.43,.29],[.53,.81],[.63,.19],[.8,.21],[.91,.87],[1,1]];
      for(const [offset,alpha] of stops)grad.addColorStop(offset,'rgba('+rgb+','+alpha+')');
      return grad;
    }
    ink=ramp('168,204,224');signal=ramp(accent);
    dirty=false;
  }
  function stroke(style,weight,alpha){
    ctx.strokeStyle=style;ctx.globalAlpha=alpha;ctx.lineWidth=weight;ctx.stroke();
  }
  function mark(x,y,phase,bright){
    const pulse=.5+.5*sin(phase);
    ctx.beginPath();
    ctx.moveTo(x-11,y);ctx.lineTo(x+11,y);ctx.moveTo(x,y-11);ctx.lineTo(x,y+11);
    ctx.moveTo(x+6+2*pulse,y);ctx.arc(x,y,6+2*pulse,0,2*PI);
    stroke(bright?signal:ink,.85,.53+.2*pulse);
    ctx.fillStyle=bright?signal:ink;ctx.globalAlpha=.96;
    ctx.fillRect(x-1.7,y-1.7,3.4,3.4);
  }
  function paint(){
    const t=clock;
    ctx.clearRect(0,0,w,h);
    ctx.fillStyle=ink;ctx.globalAlpha=.27;
    const step=compact?28:36;
    for(let y=step/2;y<h;y+=step)for(let x=step/2;x<w;x+=step)ctx.fillRect(x,y,1.2,1.2);

    // Thin ripples above the horizon. Keep the navigation area quiet.
    ctx.beginPath();
    for(let k=0;k<18;k++){
      const v=k/17;
      for(let i=0;i<=cols;i+=2){
        const u=land[i].u;
        const y=h*(.045+.2*v*v*u+.055*sin(7*u+.35*t+v)+.03*cos(12*u-.5*t+2*v));
        if(!i)ctx.moveTo(0,y);else ctx.lineTo(w*u,y);
      }
    }
    stroke(ink,.72,compact?.11:.19);

    // Interference between two wave trains bends the projected survey grid.
    // Sample each vertex once and reuse it for both directions and the beacons.
    for(let i=0;i<=cols;i++){
      const {u,base,depth,ridge}=land[i];
      const a=12*u-t*.67, b=23*u+t*.47;
      for(let j=0;j<=rows;j++){
        const z=j/rows;
        const swell=(.052+.061*ridge)*sin(a+z*5.4)+.029*cos(b-z*6.2)+.017*sin(38*u-3*z-.83*t);
        points[j*stride+i]=h*(base+z*(.65+.35*z)*depth+swell*(1-.29*z));
      }
    }
    ctx.beginPath();
    for(let i=0;i<=cols;i+=compact?6:4){
      const {x,skew}=land[i];
      ctx.moveTo(x,points[i]);
      for(let j=1;j<=rows;j++){
        const k=i+j*stride;
        ctx.lineTo(x+j*skew,points[k]);
      }
    }
    stroke(ink,.7,.27);
    for(let j=0;j<=rows;j++){
      const row=stride*j,highlight=j===5||j===rows-13,major=j%8===0;
      ctx.beginPath();
      ctx.moveTo(0,points[row]);
      for(let i=1;i<=cols;i++)ctx.lineTo(land[i].x+j*land[i].skew,points[row+i]);
      stroke(highlight?signal:ink,highlight?1.1:major?.97:.7,highlight?.88:major?.63:.36);
    }
    for(const [u,j] of [[.046,5],[.482,9],[.837,rows-13],[.957,5]]){
      const i=Math.round(u*cols);
      mark(land[i].x+j*land[i].skew,points[j*stride+i],t*2+u*11,j===5);
    }
    ctx.globalAlpha=1;
  }

  function render(now){
    frame=0;
    if(dirty)resize();
    if(!w||!h)return;
    if(stamp)clock+=Math.min(100,now-stamp)*.001;
    stamp=now;paint();
    if(!paused)frame=requestAnimationFrame(render);
  }
  function sync(){
    cancelAnimationFrame(frame);frame=stamp=0;
    const view=window.aoiView?.()||{};
    if(view.screen!=="contact"||!visible||document.hidden||view.covered)return;
    const color=getComputedStyle(document.documentElement).getPropertyValue("--yellow").trim();
    const rgb=/^#[0-9a-f]{6}$/i.test(color)?color.slice(1).match(/../g).map(hex=>parseInt(hex,16)).join(","):"255,235,0";
    if(accent!==rgb){accent=rgb;dirty=true}
    paused=document.documentElement.classList.contains('paused')||view.paused;
    frame=requestAnimationFrame(render);
  }
  new IntersectionObserver(entries=>{
    visible=entries.at(-1).intersectionRatio>0;
    sync();
  },{threshold:[0,.001]}).observe(canvas);
  new ResizeObserver(()=>{dirty=true;sync()}).observe(canvas);
  document.addEventListener('visibilitychange',sync);
  window.addEventListener('viewchange',sync);
})();
