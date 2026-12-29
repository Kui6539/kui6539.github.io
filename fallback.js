// Canvas 2D terrain for browsers without WebGL. All coordinates are in drawing units.
(() => {
  "use strict";
  window.createFallback = canvas => {
    const out = canvas.getContext("2d");
    const relief = document.createElement("canvas");
    const art = relief.getContext("2d");
    const {sin,cos,exp,PI} = Math;
    const still = window.matchMedia?.("(prefers-reduced-motion: reduce)");
    const w = 1470, h = 765;
    const ink = "#303941", shade = "#67737d", chalk = "#e6e8e6", signal = "#ffdb0b";
    let g = art, width = 0, height = 0, dpi = 1, scale = 1, mobile = false;
    let tx = 0, ty = 0, time = 0, last = 0, frame = 0;
    let on = false, reduced = !!still?.matches, dirty = true;

    function grad(x,y,u,v,...colors) {
      const paint = g.createLinearGradient(x,y,u,v);
      colors.forEach((c,i) => paint.addColorStop(i/(colors.length-1),c));
      return paint;
    }
    function rect(x,y,a,b,c) { g.fillStyle = c; g.fillRect(x,y,a,b) }
    function path(c,points,line = 0) {
      g.beginPath();
      g.moveTo(points[0],points[1]);
      for(let k=2;k<points.length;k+=2) g.lineTo(points[k],points[k+1]);
      if (line) { g.strokeStyle=c; g.lineWidth=line; g.stroke() }
      else { g.fillStyle=c; g.fill() }
    }
    function oval(x,y,rx,ry,c,line=0) {
      g.beginPath(); g.ellipse(x,y,rx,ry,0,0,2*PI);
      if(line) { g.strokeStyle=c; g.lineWidth=line; g.stroke() }
      else { g.fillStyle=c; g.fill() }
    }
    function metal(x,y,a,b) {
      rect(x,y,a,b,grad(x,y,x+a,y,"#a7b0b5","#fff",chalk,"#9aa4ae","#5d6875"));
      rect(x,y,a,1,ink);
      rect(x,y+b-1,a,1,ink);
    }
    const noise = (x,z) => sin(.029*x+.013*z)*17+sin(.059*x-.044*z)*7+
      cos(.17*x+.103*z)*3+sin(x*.267-z*.302)*1.5+cos(.475*x+.61*z);
    const peak = (x,center,radius) => exp(-(((x-center)/radius)**2));
    function mountain(x,z) {
      const row = z/420;
      const ridge = x + sin(.013*z+.003*x)*31;
      const mass = 118*peak(ridge,946,182)+172*peak(ridge,1255,213)+24;
      const rough = noise(x+z*.22,z)*1.2+noise(ridge*.43,z*.47)*1.35;
      return 556+row*76 - (mass+rough)*Math.min(1,1.28-row*1.21);
    }
    // Shaded triangles, drawn ridge by ridge. The fine contour strokes only
    // cross the rock faces, not the instruments or the track.
    function drawTerrain() {
      const grey = Array.from({length:256},(_,n)=>'rgb('+n+','+(n+2)+','+(n+5)+')');
      for(let i=0;i<4;i++) {
        const p=[120,675];
        for(let x=120;x<w+2;x+=3) p.push(x,352+i*38-45*cos(x*.012+i)+noise(x*.9,i*112));
        p.push(w,675);
        g.globalAlpha=.6+i*.1;
        path(grad(0,260,0,595,"#b5bec7","#eff2f4","#fff"),p);
      }
      g.globalAlpha=1;
      let prev;
      for(let z=0;z<=420;z+=6) {
        const row = [];
        for(let x=144;x<=w+5;x+=7) row.push(mountain(x,z));
        if (prev) for(let j=1;j<row.length;j++) {
          const x=144+7*j, a=prev[j-1],b=prev[j],c=row[j],d=row[j-1];
          const tone=(u,v)=>grey[Math.round(Math.max(98,Math.min(250,212-64*Math.tanh(u*.12)+24*Math.tanh((v-3)*.14))))];
          path(tone(a-b,d-a),[x-7.4,a-.6,x+.45,b-.6,x-7.4,d+.6]);
          path(tone(d-c,c-b),[x+.42,b-.55,x+.42,c+.59,x-7.42,d+.59]);
        }
        if (z%24===0) path("#49596749",row.flatMap((y,j)=>[144+7*j,y]),.6);
        prev=row;
      }
    }
    function mast(x,y,b) {
      rect(x-2,y-b,4,b,shade);
      rect(x-1,y-b,1,b,chalk);
      rect(x-.5,y-b-24,1,26,ink);
      for(let k=0;k<4;k++){
        rect(x-8,y-b+6+k*10,16,1,ink);
        rect(x-9,y-b+k*10,3,9,k===2?signal:shade);
      }
      path("#54596091",[x-34,y,x,y-b+12,x+44,y],.93);
      oval(x,y-b-24,1.7,1.7,signal);
    }
    function tower(x,y,a,b) {
      rect(x,y,a,b,grad(x,y,x+a,y,"#edf0f2","#b8bfc4","#909aa4"));
      rect(x+a*.7,y,a*.3,b,shade);
      rect(x+a*.78,y,a*.14,b,ink);
      for(let u=y+9;u<=y+b-10;u+=15) {
        rect(x+3,u,a*.58,6,ink);
        rect(x,u+9,a,.8,"#505c6c");
        rect(x+a*.42,u,2,6,chalk);
      }
      rect(x-4,y-5,a+8,7,ink);rect(x-5,y-6,a+10,2.5,chalk);
      rect(x+a*.78,y+9,a*.14,13,signal);
      rect(x+1,y+3,2,b-8,chalk);
    }
    function harbor() {
      for(let k=0;k<24;k++){
        const x=674+31*k, y=470+37*sin(k*1.7)+34*cos(k);
        tower(x,y,26+13*cos(k),592-y);
      }
      tower(959,312,54,153); tower(1010,286,114,173);
      tower(1069,214,27,138); tower(1125,332,34,107);
      rect(1020,306,46,96,ink);rect(1022,306,2,96,signal);
      mast(1082,216,48);mast(1140,329,64);mast(972,307,28);
      path(ink,[1020,378,1066,378,997,442,906,442]);
      path(signal,[1025,378,923,442,930,442,1029,378]);
      for(let x=977;x<1166;x+=8) rect(x,343,1,12,ink);
      rect(977,343,191,1,ink);
    }
    function trainTrack() {
      const line=481, angle=-.068, end=1327, start=344;
      for(let x=start+75;x<end;x+=125){
        const top=line+(x-800)*angle;
        const b = 604-top;
        metal(x,top,29,b);
        path(shade,[x-14,top+2,x+43,top+2,x+27,top+34,x+1,top+34]);
        path(chalk,[x-12,top+2,x+10,top+2,x+8,top+34,x+1,top+34]);
        metal(x-8,top+b-7,45,8);rect(x-11,top+b,51,3,ink);
      }
      g.save();g.translate(800,line);g.rotate(angle);g.translate(-800,0);
      rect(start,-5,end-start,16,shade);rect(start,-4,end-start,6,chalk);
      rect(start,8,end-start,4,ink);rect(start,3,end-start,2,signal);
      rect(start,-11,end-start,1,ink);
      for(let u=start;u<end;u+=9) rect(u,-11,1,8,shade);
      g.restore();
    }
    function train() {
      const end=1323;
      g.save(); g.translate(800,481);g.rotate(-.068);g.translate(-800,0);
      g.beginPath();g.rect(344,-56,end-(344),53);g.clip();
      const t=(time+8.54)%20.5;
      g.translate(end-69*t,-6);
      for(let i=0;i<5;i++){
        g.save();g.translate(i*86,0);
        if(i) rect(-3,-18,4,13,ink);
        path(grad(0,-27,0,0,"#fff","#aaaeb6","#53606b",ink),
          [0,-5,i?0:13,-24,19,-26,84,-26,84,-2,2,-2]);
        rect(16,-21,64,10,"#222d35");
        if(!i) path(ink,[4,-10,14,-22,20,-22,16,-10]);
        rect(i?0:3,-10,i?84:81,4,signal);rect(3,-4,80,3,ink);
        for(let k=17;k<80;k+=10) rect(k,-21,1,10,shade);
        rect(60,-23,9,18,shade);rect(61,-21,7,10,ink);rect(60,-10,9,4,signal);
        rect(22,-28,41,2,shade);rect(18,-2,11,2,ink);rect(63,-2,11,2,ink);
        if(!i) oval(3,-7,2,2,"white");
        g.restore();
      }
      g.restore();
    }
    function build() {
      const r=Math.min(1.8,dpi*scale);
      relief.width=Math.ceil(w*r); relief.height=Math.ceil(h*r);
      g=art;g.setTransform(r,0,0,r,0,0);
      drawTerrain();
      harbor();
      trainTrack();
      rect(147,608,w,160,grad(0,608,0,749,"#b7c4cb","#eaf0f4"));
      g.globalAlpha=.52;
      for(let y=0;y<150;y+=2) {
        const k=sin(y*4.61)*4+cos(y*.32)*2;
        g.drawImage(relief,149*r,(606-y)*r,(w-149)*r,2*r,149+k,608+y,w-149,2);
      }
      g.globalAlpha=1;
      dirty=false;
    }
    function paint() {
      if(!width||!height) return;
      if(dirty) build();
      g=out;
      g.setTransform(dpi,0,0,dpi,0,0);g.clearRect(0,0,width,height);
      g.save();g.translate(tx,ty);g.scale(scale,scale);
      g.drawImage(relief,0,0,w,h);
      train();
      for(let i=0;i<180;i++) {
        const y=609+(i*37)%128;
        rect(247+(i*137)%1180+12*cos(time+y),y,9+15*cos(i),.9,"#ffffff92");
      }
      g.restore();
      g.globalCompositeOperation="destination-in";
      const v=grad(0,0,0,height,"#0000","#0000");
      v.addColorStop(mobile ? .39 : .16,"#0000");
      v.addColorStop(mobile ? .49 : .295,"#000");
      v.addColorStop(.755,"#000"); v.addColorStop(.888,"#0000");
      rect(0,0,width,height,v);
      if(!mobile) rect(0,0,width,height,grad(.215*width,0,.534*width,0,"#0000","#0005","#000"));
      g.globalCompositeOperation="source-over";
    }
    function render(now) {
      frame=0;
      if(!on || !width || !height) return;
      if(last && !reduced) time+=Math.min(now-last,100)*.001;
      last=now;
      paint();
      if(!reduced) request();
    }
    function request() { if(on && !frame) frame=requestAnimationFrame(render) }
    return {
      resize(x,y,dpr=1) {
        if(!x||!y) return;
        width=x;height=y;dpi=Math.min(2,dpr);
        mobile=width<690 || width/height<.88;
        scale=mobile?Math.min(height/1370,width/540):Math.max(width/1650,Math.min(width/1070,height/800));
        tx=width*(mobile ? .5 : .72)-scale*917;
        ty=height*(mobile ? .64 : .548)-scale*439;
        canvas.width=Math.round(x*dpi);canvas.height=Math.round(y*dpi);
        dirty=true;request();
      },
      activate(state,paused) {
        on=state;reduced=paused;last=0;
        if(on) request();
        else { cancelAnimationFrame(frame);frame=0 }
      }
    };
  };
})();
