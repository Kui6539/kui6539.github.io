"use strict";
(() => {
  const $=id=>document.getElementById(id);
  const all=s=>Array.from(document.querySelectorAll(s));
  const site=window.PROFILE;
  const strings={
    personal:["个人主页","Personal site"],home:["首页","Home"],research:["科研成果","Research"],selection:["音MAD 十选","otoMAD Picks"],contact:["联系","Contact"],
    picksNav:["音MAD","otoMAD"],picksExt:[" 十选"," Picks"],
    connect:["社交与联系","Get in touch"],friends:["友情链接","Friends"],repo:["GitHub 仓库","GitHub repository"],
    notes:["推荐语","My notes"],
    copyMail:["复制邮箱","Copy email address"],article:["读 B 站原文","Full post"],
    watch:["去 B 站看","Watch on Bilibili"],previous:["上一个作品","Previous pick"],following:["下一个作品","Next pick"],
    paperTitle:["科研成果","Publications"],appearance:["外观设置","Appearance"],close:["关闭","Close"],
    pause:["暂停动画","Pause"],resume:["继续动画","Resume"],coast:["海岸环线","Coastal railway"],
    discover:["滚动探索","Scroll to explore"],top:["回到首页","Back to top"],
    browser:["网页版","Website"],app:["打开 App","Open app"],
    avatar:[" 的头像","’s avatar"],
    bili:["哔哩哔哩","Bilibili"],red:["小红书","RedNote"],weibo:["微博","Weibo"],music:["网易云音乐","NetEase Music"],
    open:["访问主页","Profile"],copied:["已复制","Copied"],citation:["复制引文","Copy citation"],
    manual:["请手动复制下方文字","Copy the selected text below"],issue:["卷期","Issue"],
    color:["强调色","Accent colour"],font:["标题字体","Title typeface"],grid:["显示制图辅助线","Map guides"],
    save:["设置仅保存在当前浏览器中。","These preferences stay in this browser."],
    reset:["恢复默认","Reset"],done:["完成","Done"],yellow:["信号黄","Yellow"],blue:["冰川蓝","Blue"],mint:["薄荷绿","Mint"],orange:["日落橙","Orange"],
    wide:["宽体","Wide"],plain:["无衬线体","Sans serif"],serif:["衬线体","Serif"]
  };
  const key="tsurumi-aoi.v2";
  let memory={};
  try{memory=JSON.parse(localStorage.getItem(key))||{}}catch{}
  const reduce=matchMedia("(prefers-reduced-motion: reduce)");
  const initial={lang:0,paused:reduce.matches,...site.appearance};
  let state={...initial,...memory};
  delete state.station;
  const t=k=>strings[k][state.lang];
  const save=()=>{try{localStorage.setItem(key,JSON.stringify(state))}catch{}};
  const el=(tag,text,cls)=>{
    const x=document.createElement(tag);
    if(text!==undefined)x.textContent=text;
    if(cls)x.className=cls;
    return x;
  };
  const icon=id=>{
    const svg=document.createElementNS('http://www.w3.org/2000/svg','svg');
    const use=document.createElementNS(svg.namespaceURI,'use');
    use.setAttribute("href","#"+id);
    svg.append(use);svg.classList.add(id);svg.setAttribute("aria-hidden","true");
    return svg;
  };
  function label(btn,text){
    btn.setAttribute("aria-label",text);btn.title=text;
  }
  function external(url,text,cls) {
    const a=el("a",text,cls);a.href=url;a.target="_blank";a.rel="noopener noreferrer";
    return a;
  }
  function pressed(btn,on){btn.setAttribute("aria-pressed",on?"true":"false")}
  function notify(msg){
    const node=$("notice");node.textContent=msg;
    clearTimeout(notify.timer);
    notify.timer=setTimeout(()=>node.textContent="",2600);
  }
  async function copy(text,btn){
    try{
      await navigator.clipboard.writeText(text);
    }catch{
      const box=el("textarea");
      box.readOnly=true;box.value=text;box.style.cssText="position:fixed;left:0;bottom:0;opacity:0";
      document.body.append(box);box.select();
      let ok=false;
      try{ok=document.execCommand("copy")}catch{}
      box.remove();btn.focus({preventScroll:true});
      if(!ok){window.prompt(t("manual"),text);return}
    }
    notify(t("copied"));
  }
  function copyButton(text,key,cls){
    const btn=el("button",undefined,cls);btn.append(icon("copy"),el("span",t(key)));
    btn.onclick=()=>copy(text,btn);return btn;
  }
  function papers(){
    $("papers").replaceChildren(...site.papers.map(paper=>{
      const link="https://doi.org/"+paper.doi,article=el("article"),title=el("h3");
      title.append(external(link,paper.title));title.lang="en";
      const people=el("p",paper.authors.join(", "),"authors");
      const journal=el("p",undefined,"journal");
      const volume=paper.volume+(paper.issue?"("+paper.issue+")":"");
      const date=el("time",paper.date.replace("-","."),"date");date.dateTime=paper.date;date.title=t("issue");
      journal.append(el("em",paper.journal+" "),el("b",volume),", "+paper.article);
      const cite=el("div",undefined,"cite");
      const citation=people.textContent+". "+paper.title+". "+paper.journal+" "+volume+", "+paper.article+" ("+paper.date.slice(0,4)+"). "+link;
      cite.append(external(link,"DOI "+paper.doi),copyButton(citation,"citation"));
      const block=el("div");block.append(title,people,journal,cite);article.append(date,block);return article;
    }));
  }

  // HTTPS stays on every link for a regular click, copying and new tabs.
  const ua=navigator.userAgent;
  const android=/Android/i.test(ua);
  const mobile=android||/iP(hone|od|ad)/i.test(ua)||(navigator.platform==="MacIntel"&&navigator.maxTouchPoints>1);
  const canLaunch=mobile&&!/MicroMessenger|Weibo|QQ\/|; wv\)|Douyin|Bytedance|XiaoHongShu|NeteaseMusic/i.test(ua);
  let cancelLaunch;
  function bindApp(a,scheme,path,packageName){
    const web=a.href;
    a.removeAttribute("target");
    const uri=android&&/Chrome\//.test(ua)
      ?"intent://"+path+"#Intent;scheme="+scheme+";package="+packageName+";S.browser_fallback_url="+encodeURIComponent(web)+";end"
      :scheme+"://"+path;
    a.addEventListener("click",e=>{
      if(e.ctrlKey||e.altKey||e.metaKey||e.shiftKey||e.button!==0)return;
      e.preventDefault();
      if(cancelLaunch?.link===a)return;
      cancelLaunch?.();
      let timer;
      const clean=()=>{
        clearTimeout(timer);window.removeEventListener("pagehide",clean);
        document.removeEventListener("visibilitychange",hidden);
        if(cancelLaunch===clean)cancelLaunch=undefined;
      };
      const hidden=()=>{if(document.hidden)clean()};
      cancelLaunch=clean;clean.link=a;
      document.addEventListener("visibilitychange",hidden);
      window.addEventListener("pagehide",clean);
      const fallback=()=>{clean();if(!document.hidden)location.assign(web)};
      timer=setTimeout(fallback,2000);
      try{location.assign(uri)}catch{fallback()}
    });
  }
  function profiles(){
    const {bilibili,rednote,weibo,netease,github}=site;
    const redId=rednote.profile?.match(/\/user\/profile\/([a-z0-9]+)(?:[/?#]|$)/i)?.[1];
    return [
      {id:"bilibili",name:t("bili"),handle:"UID "+bilibili,
        url:(mobile?"https://m.bilibili.com/space/":"https://space.bilibili.com/")+bilibili,
        app:["bilibili","space/"+bilibili,"tv.danmaku.bili"]},
      {id:"rednote",name:t("red"),handle:rednote.id,url:rednote.profile,
        app:redId&&["xhsdiscover","user/"+redId,"com.xingin.xhs"]},
      {id:"weibo",name:t("weibo"),handle:"UID "+weibo,
        url:(mobile?"https://m.weibo.cn/u/":"https://weibo.com/u/")+weibo,
        app:["sinaweibo","userinfo?uid="+weibo,"com.sina.weibo"]},
      {id:"netease",name:t("music"),handle:netease.name,
        url:(mobile?"https://y.music.163.com/m/":"https://music.163.com/")+"user/home?id="+netease.id,
        app:["orpheus","user/"+netease.id,"com.netease.cloudmusic"]},
      {id:"github",name:"GitHub",handle:github,url:"https://github.com/"+github}
    ];
  }
  function social(){
    cancelLaunch?.();
    $("social").replaceChildren(...profiles().map(({id,name,handle,url,app})=>{
      const entry=el("div",undefined,"account");
      const main=url?external(url):el("div");
      main.className="channel";
      const details=el("span");
      details.append(el("strong",name),el("small",handle));
      main.append(icon(id),details);
      const native=canLaunch&&url&&app;
      if(url)main.append(el("span",t(native?"app":"open"),"visit"));
      entry.append(main);
      if(native){
        bindApp(main,...app);
        const web=external(url,t("browser"),"web");
        label(web,name+" · "+t("browser"));
        web.addEventListener("click",()=>cancelLaunch?.());
        entry.append(web);
      }else if(url)main.addEventListener("click",()=>cancelLaunch?.());
      return entry;
    }));
  }
  let selected=0;
  const two=n=>String(n).padStart(2,"0");
  const watchLink=pick=>(mobile?"https://m.bilibili.com/video/":"https://www.bilibili.com/video/")+pick.id;
  const thumbnail=pick=>"assets/picks/"+pick.id+".webp";
  function choose(index,focus=false){
    const list=site.picks,previous=selected;
    selected=(index+list.length)%list.length;
    const pick=list[selected];
    const pinned=selected!==previous&&Math.abs($("picks").getBoundingClientRect().top)<2;
    const buttons=all("#playlist button");
    buttons.forEach((button,i)=>pressed(button,i===selected));
    if(focus)buttons[selected].focus({preventScroll:true});
    $("counter").textContent=two(selected+1);
    $("run-time").textContent=pick.time;
    all("#reviews .review").forEach((review,i)=>review.setAttribute("aria-hidden",String(i!==selected)));
    $("cover").href=watchLink(pick);
    label($("cover"),t("watch")+" · "+pick.title);
    motion.pick($("cover-photo"),thumbnail(pick),selected===previous?0:Math.sign(index-previous));
    // Do not let scroll snapping follow the bottom of a growing review.
    if(pinned)$("picks").scrollIntoView({block:"start",behavior:"instant"});
    // A decorative meter. No player, audio requests or automatic navigation.
    $("wave").replaceChildren(...Array.from({length:70},(_,i)=>{
      const bar=el("i"),a=i+selected*11;
      bar.style.height=(14+78*Math.abs(Math.sin(a*.23)*Math.cos(a*3.27)))+"%";
      bar.style.animationDelay=-(Math.sin(a*.43)+2)*.86+"s";
      return bar;
    }));
  }
  function picks(){
    $("opus").href=site.opus;
    label($("previous"),t("previous"));label($("following"),t("following"));
    $("previous").onclick=()=>choose(selected-1);
    $("following").onclick=()=>choose(selected+1);
    // Stack the notes in one grid cell so switching picks never moves the desktop list.
    $("reviews").replaceChildren(...site.picks.map(pick=>{
      const review=el("div",undefined,"review");
      const heading=el("h3",undefined,"pick-title");
      const title=external(watchLink(pick),pick.title);
      title.lang="zh-CN";
      if(pick.title.startsWith("【"))heading.classList.add("bracket");
      heading.append(title);
      const notes=el("div",undefined,"notes");
      notes.setAttribute("role","group");
      notes.setAttribute("aria-label",t("notes"));
      notes.append(...pick.notes[state.lang].map(paragraph=>el("p",paragraph)));
      review.append(heading,notes);
      return review;
    }));
    $("playlist").replaceChildren(...site.picks.map((pick,i)=>{
      const row=el("li"),button=el("button"),image=el("img");
      image.src=thumbnail(pick);image.alt="";image.loading="lazy";image.decoding="async";
      const text=el("span",pick.title,"pick-name");text.lang="zh-CN";
      if(pick.title.startsWith("【"))text.classList.add("bracket");
      const number=two(i+1);
      button.append(image,el("span",number,"serial"),text,el("span",pick.time,"length"));
      label(button,number+" · "+pick.title+" · "+pick.time);
      button.onclick=()=>choose(i);
      button.onkeydown=e=>{
        const offset={ArrowRight:1,ArrowLeft:-1}[e.key];
        if(offset){e.preventDefault();choose(i+offset,true)}
      };
      const open=external(watchLink(pick),undefined,"open-pick");
      label(open,t("watch")+" · "+pick.title);
      open.append(icon("launch"));row.append(button,open);
      return row;
    }));
    choose(selected);
  }
  function contacts(){
    $("email").href="mailto:"+site.email;
    $("email").querySelector("span").textContent=site.email;
    label($("mail-copy"),t("copyMail"));
    $("mail-copy").onclick=()=>copy(site.email,$("mail-copy"));
    $("friend-list").replaceChildren(...site.friends.map(friend=>{
      const line=el("div"),image=el("img");
      image.src="assets/"+friend.owner+".jpg";
      image.alt="";image.width=40;image.height=40;image.loading="lazy";
      const home=external("https://"+friend.domain+"/",undefined,"friend");
      home.append(image,el("span",friend.name||friend.owner),icon("launch"));
      home.title=friend.owner+" · "+friend.domain;
      const repo=external("https://github.com/"+friend.owner+"/"+friend.domain,undefined,"repo");
      label(repo,friend.owner+" · "+t("repo"));repo.append(icon("github"));
      line.append(home,repo);
      return line;
    }));
  }
  function options(id,kind,values){
    $(id).replaceChildren(...values.map(value=>{
      const b=el("button");b.dataset[kind]=value;label(b,t(value));
      if(kind==="color")b.append(icon("check"));else b.textContent="Aa";
      b.onclick=()=>{state[kind]=value;applyStyle();save()};
      return b;
    }));
  }
  function applyStyle(){
    const root=document.documentElement;
    root.dataset.color=state.color;root.dataset.font=state.font;
    root.classList.toggle("no-grid",!state.grid);$("grid").checked=state.grid;
    for(const btn of all("#colors button, #fonts button"))pressed(btn,btn.dataset.color===state.color||btn.dataset.font===state.font);
  }

  const panel=$("panel");
  const motion=createMotion();
  function refreshMotion(){
    motion.stop();
    const button=$("motion");
    label(button,t(state.paused?"resume":"pause"));
    document.documentElement.classList.toggle("paused",state.paused);
    button.querySelector("use").setAttribute("href",state.paused?"#play":"#pause");
    window.dispatchEvent(new Event("viewchange"));
  }
  // Page and pick transitions share a single, interruptible set of animations.
  // Final content is always in the DOM, including when motion is disabled.
  function createMotion(){
    const running=new Map();
    const ease="cubic-bezier(.2,.76,.22,1)";
    const glide="cubic-bezier(.48,.03,.2,1)";
    const enabled=()=>!state.paused&&!reduce.matches&&!panel.open&&!document.hidden&&!!Element.prototype.animate;
    function play(node,frames,duration,delay=0,easing=ease,temporary=false){
      const animation=node.animate(frames,{duration,delay,easing,fill:temporary?"both":"backwards"});
      const done=()=>{
        running.delete(animation);
        if(temporary)node.remove();
      };
      running.set(animation,node);
      animation.onfinish=animation.oncancel=done;
    }
    function stop(root){
      for(const [animation,node] of running){
        if(root&&!root.contains(node))continue;
        animation.cancel();
        running.delete(animation);
        if(node.classList.contains("transient"))node.remove();
      }
    }
    function rise(node,delay,dy=20,dx=0,duration=460){
      play(node,{opacity:[0,1],transform:["translate("+dx+"px,"+dy+"px)","translate(0,0)"]},duration,delay);
    }
    // A sloping edge travels with the mask. Percentages keep both perfectly
    // aligned without measuring the image, even while the viewport resizes.
    function sweep(node,delay,duration,direction=1,old=null){
      const point=(x,y)=>(direction>0?x:100-x)+"% "+y+"%";
      const mask=(x,edge)=>"polygon("+[point(edge,0),point(x+7,0),point(x-7,100),point(edge,100)].join(",")+")";
      const strip=x=>"polygon("+[point(x+3,0),point(x+7,0),point(x-7,100),point(x-11,100)].join(",")+")";
      const edge=old?100:0;
      play(old||node,{clipPath:[mask(-8,edge),mask(112,edge)]},duration,delay,glide,!!old);
      const band=el("span",undefined,"sweep transient");
      band.setAttribute("aria-hidden","true");
      node.append(band);
      play(band,{clipPath:[strip(-8),strip(112)]},duration,delay,glide,true);
    }
    function enter(section,back){
      if(!enabled())return;
      stop(section);
      const dir=back?-1:1;
      if(section.id==="home"){
        all("#name span").forEach((s,i)=>rise(s,100+i*75,dir*26,-10,540));
        rise($("tagline"),255,dir*12);
        rise(section.querySelector(".horizon"),170,dir*12);
        return;
      }
      rise(section.querySelector(".kicker"),75,0,-16);
      sweep(section.querySelector("h2"),110,480,dir);
      if(section.id==="research"){
        play($("lattice"),{clipPath:["inset(0 100% 0 0)","inset(0)"]},570,155,glide);
        const rows=all("#papers article");
        if(back)rows.reverse();
        rows.forEach((row,i)=>{
          const delay=165+105*i;
          rise(row,delay,dir*24,0,510);
          rise(row.querySelector(".date"),delay+65,0,-16,360);
        });
        const trace=el("span",undefined,"trace transient");
        $("papers").append(trace);
        play(trace,{transform:["scaleX(0)","scaleX(1)","scaleX(1)"],opacity:[1,1,0]},650,100,glide,true);
        rise(section.querySelector(".next"),360,dir*10);
      }else if(section.id==="picks"){
        rise($("opus"),100,0,16);
        sweep($("cover"),130,530,dir);
        rise(section.querySelector(".transport"),170,dir*14);
        rise($("reviews"),220,dir*16);
        all("#playlist li").forEach((row,i)=>rise(row,240+(i%5)*37,dir*16,0,370));
      }else if(section.id==="contact"){
        sweep($("avatar").parentElement,135,540,dir);
        all("#social .account,.mail-row").forEach((row,i)=>rise(row,140+i*48,dir*14,0,420));
        rise(section.querySelector(".friends"),295,dir*12);
      }
    }
    function pick(photo,url,dir){
      stop($("picks"));
      if(!dir||!enabled()){photo.src=url;return}
      const cover=$("cover");
      const old=photo.complete&&photo.naturalWidth?photo.cloneNode():null;
      if(old){
        old.removeAttribute("id");
        old.className="outgoing transient";
        old.loading="eager";
        old.setAttribute("aria-hidden","true");
        cover.append(old);
        sweep(cover,0,455,dir,old);
      }
      photo.src=url;
      play(photo,{transform:["scale(1.045)","scale(1)"]},530);
      rise($("counter"),0,dir*9,0,220);
      rise($("run-time"),65,0,dir*10,240);
      const review=$("reviews").querySelector('[aria-hidden="false"]');
      rise(review.querySelector("h3"),35,0,dir*19,340);
      review.querySelectorAll("p").forEach((p,i)=>rise(p,75+i*32,7,dir*9,335));
      play($("wave"),{transform:["scaleY(.15)","scaleY(1.1)","scaleY(1)"]},390);
    }
    function nav(oldLink,newLink){
      if(!oldLink||!enabled())return;
      const from=oldLink.getBoundingClientRect(),to=newLink.getBoundingClientRect();
      if(!to.width)return;
      newLink.style.setProperty("--from-x",(from.left-to.left)+"px");
      newLink.style.setProperty("--from-width",from.width/to.width);
    }
    function observe(){
      const observer=new IntersectionObserver(entries=>{
        for(const entry of entries){
          const section=entry.target;
          if(!entry.isIntersecting){stop(section);continue}
          if(section.id==="picks"){
            for(const img of all("#playlist img"))img.loading="eager";
          }
          enter(section,entry.boundingClientRect.top< -1);
        }
      },{rootMargin:"-2px 0px"});
      screens.forEach(section=>observer.observe(section));
      document.addEventListener("visibilitychange",()=>{if(document.hidden)stop()});
    }
    return {stop,pick,nav,observe};
  }

  function render(){
    document.documentElement.lang=state.lang?"en":"zh-CN";
    document.title=site.name+" · "+t("personal");
    $("lang").textContent=state.lang?"EN / 中":"中 / EN";
    label($("lang"),state.lang?"切换至中文":"Switch to English");
    label($("close"),t("close"));label($("custom"),t("appearance"));
    $("avatar").alt=site.name+t("avatar");
    $("portrait-name").textContent=site.name;
    $("name").replaceChildren(...site.name.trim().split(/\s+/).map(p=>el("span",p)));
    $("name").setAttribute("aria-label",site.name);
    $("tagline").textContent=site.tagline[state.lang];
    $("signature").textContent=site.name;
    for(const item of all("[data-ui]"))item.textContent=t(item.dataset.ui);
    options("colors","color",["yellow","blue","mint","orange"]);
    options("fonts","font",["wide","plain","serif"]);
    applyStyle();social();contacts();papers();picks();refreshMotion();
  }
  $("custom").onclick=()=>{panel.showModal();refreshMotion()};
  $("close").onclick=$("done").onclick=()=>panel.close();
  panel.onclose=refreshMotion;
  panel.onclick=e=>{
    const r=panel.getBoundingClientRect();
    if(e.target===panel&&(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom))panel.close();
  };
  $("grid").onchange=e=>{state.grid=e.target.checked;applyStyle();save()};
  $("reset").onclick=()=>{state={...initial,lang:state.lang};render();save()};
  $("lang").onclick=()=>{state.lang=1-state.lang;render();save()};
  $("motion").onclick=()=>{state.paused=!state.paused;refreshMotion();save()};
  reduce.addEventListener("change",e=>{state.paused=e.matches;refreshMotion()});
  window.aoiView=()=>({paused:state.paused,covered:panel.open});
  render();

  const screens=all(".screen"),links=all("nav a");
  const current=()=>screens.reduce((i,sec,index)=>sec.getBoundingClientRect().top<=innerHeight*.42?index:i,0);
  let active=-1;
  function updateNav(){
    const i=current();
    document.body.classList.toggle("scrolled",scrollY>2);
    if(i===active)return;
    motion.nav(links[active],links[i]);
    active=i;
    links.forEach((a,j)=>j===i?a.setAttribute("aria-current","location"):a.removeAttribute("aria-current"));
    document.body.dataset.screen=screens[i].id;
  }
  updateNav();
  addEventListener("scroll",updateNav,{passive:true});
  addEventListener("resize",updateNav);
  // One wheel gesture advances one full page. A tall publication page scrolls
  // normally until its visible edge reaches the viewport.
  let lastWheel=-Infinity,releaseAt=0,sum=0;
  function move(direction){
    const i=current(),r=screens[i].getBoundingClientRect();
    if(direction===1&&r.bottom>innerHeight+3||direction===-1&&r.top< -3)return false;
    const dest=screens[i+direction];
    if(!dest)return false;
    dest.scrollIntoView({block:direction===1?"start":"end",behavior:reduce.matches||state.paused?"instant":"smooth"});
    return true;
  }
  window.addEventListener("wheel",e=>{
    if(panel.open||e.ctrlKey||e.shiftKey||e.metaKey||!e.deltaY||Math.abs(e.deltaX)>Math.abs(e.deltaY))return;
    const now=performance.now(),dy=e.deltaY*(e.deltaMode===1?18:e.deltaMode===2?innerHeight:1);
    if(now<releaseAt||releaseAt>0&&now-lastWheel<135){
      lastWheel=now;e.preventDefault();return;
    }
    releaseAt=0;
    const r=screens[current()].getBoundingClientRect();
    if(dy>0&&r.bottom>innerHeight+3||dy<0&&r.top< -3){sum=0;return}
    if(now-lastWheel>180||Math.sign(dy)!==Math.sign(sum))sum=0;
    lastWheel=now;sum+=dy;
    e.preventDefault();
    if(Math.abs(sum)<12)return;
    if(move(Math.sign(sum)))releaseAt=now+(reduce.matches||state.paused?240:530);
    sum=0;
  },{passive:false});
  document.addEventListener("keydown",e=>{
    if(panel.open||e.ctrlKey||e.altKey||e.metaKey||e.shiftKey)return;
    const dir={ArrowDown:1,PageDown:1,ArrowUp:-1,PageUp:-1}[e.key];
    if(dir&&!e.repeat&&move(dir))e.preventDefault();
  });
  // A small spin lattice marks the publication section.
  const lattice=$("lattice");
  for(let j=0;j<4;j++)for(let i=0;i<14;i++){
    const s=document.createElementNS("http://www.w3.org/2000/svg","path");
    const flip=(i*7+j*11+i*j*5)%13>5;
    const x=10+i*20,y=11+j*17;
    s.setAttribute("d","M"+(x-4)+" "+(y+(flip?4:-4))+"l8 "+(flip?-8:8));
    s.setAttribute("stroke",flip?"currentColor":"#98a1a8");s.setAttribute("stroke-width",flip?"2":"1.6");
    lattice.append(s);
  }
  motion.observe();
})();
