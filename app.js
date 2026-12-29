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
    motionLabel:["开启动画","Enable motion"],mailLabel:["发邮件","Email"],app:["打开 App","Open app"],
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
  if(reduce.matches&&!state.motionChoice)state.paused=true;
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
    label(btn,t(key));btn.onclick=()=>copy(text,btn);return btn;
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
      main.append(icon("launch"));
      entry.append(main);
      if(native)bindApp(main,...app);
      else if(url)main.addEventListener("click",()=>cancelLaunch?.());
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
    const direction=selected===previous?0:Math.sign(index-previous);
    const buttons=all("#playlist button");
    buttons.forEach((button,i)=>pressed(button,i===selected));
    if(focus)buttons[selected].focus({preventScroll:true});
    $("counter").textContent=two(selected+1);
    $("run-time").textContent=pick.time;
    all("#reviews .review").forEach((review,i)=>review.setAttribute("aria-hidden",String(i!==selected)));
    $("cover").href=watchLink(pick);
    label($("cover"),t("watch")+" · "+pick.title);
    motion.pick($("cover-photo"),thumbnail(pick),previous,direction);
    // A decorative meter. No player, audio requests or automatic navigation.
    $("wave").replaceChildren(...Array.from({length:70},(_,i)=>{
      const bar=el("i"),a=i+selected*11;
      bar.style.height=(14+78*Math.abs(Math.sin(a*.23)*Math.cos(a*3.27)))+"%";
      bar.style.animationDelay=-(Math.sin(a*.43)+2)*.86+"s";
      return bar;
    }));
  }
  // Both title locations keep the full text. Measure at the normal size
  // and shrink only when the line would exceed its available width.
  const fitTitles=new ResizeObserver(entries=>{
    const boxes=entries.filter(e=>e.contentRect.width>0);
    for(const {target} of boxes)target.firstElementChild.style.fontSize="";
    const sizes=boxes.map(({target,contentRect})=>{
      const line=target.firstElementChild.getBoundingClientRect();
      const indent=line.left-target.getBoundingClientRect().left;
      return (contentRect.width-indent-1)/line.width;
    });
    boxes.forEach(({target},i)=>{
      if(sizes[i]<1)target.firstElementChild.style.fontSize=Math.max(.55,sizes[i]).toFixed(4)+"em";
    });
  });
  function picks(){
    fitTitles.disconnect();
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
      const text=el("span",undefined,"pick-name");text.lang="zh-CN";
      text.append(el("span",pick.title));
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
    for(const box of all(".pick-title,.pick-name"))fitTitles.observe(box);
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
    $("enable-motion").checked=!state.paused;
    const button=$("motion");
    label(button,t(state.paused?"resume":"pause"));
    document.documentElement.classList.toggle("paused",state.paused);
    button.querySelector("use").setAttribute("href",state.paused?"#play":"#pause");
    window.dispatchEvent(new Event("viewchange"));
  }
  function createMotion(){
    const running=new Set();
    function stop(){
      for(const animation of running)animation.cancel();
      running.clear();
      $("cover").querySelector(".outgoing")?.remove();
      $("reviews").querySelector(".departing")?.classList.remove("departing");
    }
    function play(node,keys,duration,delay=0,cleanup){
      const a=node.animate(keys,{duration,delay,easing:"cubic-bezier(.24,.66,.28,1)",fill:"both"});
      running.add(a);
      a.onfinish=()=>{
        cleanup?.();
        running.delete(a);
        a.cancel();
      };
    }
    function pick(photo,url,previous,direction){
      stop();
      if(!direction||state.paused||panel.open||document.hidden||!photo.animate){
        photo.src=url;
        return;
      }
      const oldReview=$("reviews").children[previous],review=$("reviews").children[selected];
      oldReview.classList.add("departing");
      play(oldReview,{opacity:[1,0],translate:["0",(-direction*20)+"px 0"]},185,0,()=>oldReview.classList.remove("departing"));
      if(photo.complete&&photo.naturalWidth){
        const old=photo.cloneNode();
        old.removeAttribute("id");
        old.className="outgoing";
        old.loading="eager";
        old.setAttribute("aria-hidden","true");
        $("cover").append(old);
        play(old,{opacity:[1,0],translate:["0",(-direction*26)+"px 0"]},420,0,()=>old.remove());
      }
      photo.src=url;
      play(photo,{transform:["scale(1.075) translateX("+(direction*2)+"%)","none"]},620);
      play($("counter"),{opacity:[0,1],translate:["0 "+(direction*11)+"px","0"]},310);
      play(review.firstElementChild,{opacity:[0,1],translate:[direction*28+"px 0","0"]},420,120);
      play(review.lastElementChild,{opacity:[0,1],translate:["0 16px","0"]},460,185);
    }
    function nav(oldLink,newLink){
      if(!oldLink||state.paused)return;
      const from=oldLink.getBoundingClientRect(),to=newLink.getBoundingClientRect();
      if(!to.width)return;
      newLink.style.setProperty("--from-x",(from.left-to.left)+"px");
      newLink.style.setProperty("--from-width",from.width/to.width);
    }
    return {stop,pick,nav};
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
  function setMotion(on){
    state.paused=!on;state.motionChoice=true;refreshMotion();save();
  }
  $("motion").onclick=()=>setMotion(state.paused);
  $("enable-motion").onchange=e=>setMotion(e.target.checked);
  reduce.addEventListener("change",e=>{state.paused=e.matches;refreshMotion()});
  window.aoiView=()=>({paused:state.paused,covered:panel.open,screen:document.body.dataset.screen});
  render();

  // Each chapter owns its reading position. Wheel, swipe, keys and links
  // all change one active chapter. No second scroll or timed input lock.
  const screens=all(".screen"),links=all("nav a"),bar=document.querySelector("header");
  const indexFromHash=()=>Math.max(0,screens.findIndex(s=>"#"+s.id===location.hash));
  let active=-1,lastTurn=-Infinity;
  function updateBar(){
    bar.classList.toggle("scrolled",screens[active].scrollTop>2);
  }
  function show(index,source="step"){
    const next=screens[index],prev=screens[active];
    if(!next)return;
    if(index===active){
      if(source==="link")next.scrollTo({top:0,behavior:state.paused?"instant":"smooth"});
      return;
    }
    const direction=index>active?1:-1;
    const moveFocus=prev?.contains(document.activeElement);
    motion.nav(links[active],links[index]);
    motion.stop();
    if(prev){
      prev.style.setProperty("--offset",(-direction*28)+"px");
      prev.classList.remove("current");
      prev.inert=true;
      links[active].removeAttribute("aria-current");
    }
    const now=performance.now();
    next.classList.toggle("quick",now-lastTurn<450);
    lastTurn=now;
    active=index;
    next.style.setProperty("--offset",(direction*32)+"px");
    next.inert=false;
    next.classList.add("current");
    links[index].setAttribute("aria-current","location");
    document.body.dataset.screen=next.id;
    // Backward gestures land at the bottom of a long article. Menu links
    // always open its heading. No adjustment is needed on a single screen.
    next.scrollTop=source==="step"&&direction<0?next.scrollHeight:0;
    updateBar();
    if(moveFocus)next.focus({preventScroll:true});
    if(source!=="history"){
      const hash="#"+next.id;
      if(location.hash!==hash)history[source==="link"?"pushState":"replaceState"](null,"",hash);
    }
    if(index>=1)for(const img of all('#playlist img[loading="lazy"]'))img.loading="eager";
    window.dispatchEvent(new Event("viewchange"));
  }
  for(const s of screens){
    s.inert=true;
    s.tabIndex=-1;
    s.addEventListener("scroll",()=>{if(s===screens[active])updateBar()},{passive:true});
  }
  for(const a of all('a[href^="#"]')){
    const index=screens.findIndex(s=>"#"+s.id===a.hash);
    if(index<0)continue;
    a.addEventListener("click",e=>{
      if(e.button!==0||e.ctrlKey||e.metaKey||e.shiftKey||e.altKey)return;
      e.preventDefault();
      show(index,"link");
    });
  }
  addEventListener("hashchange",()=>show(indexFromHash(),"history"));
  addEventListener("resize",updateBar);
  document.addEventListener("visibilitychange",()=>{if(document.hidden)motion.stop()});
  links.forEach(a=>a.removeAttribute("aria-current"));
  show(indexFromHash(),"history");

  function atEdge(s,dir){
    if(s===screens[0]||s.scrollHeight-s.clientHeight<=8)return true;
    return dir>0?s.scrollHeight-s.clientHeight-s.scrollTop<=2:s.scrollTop<=2;
  }
  // Group inertial tails only. Reversal, a fresh impulse, or continuing
  // deliberate wheel notches can advance without waiting for a timeout.
  let last=0,lastStep=-Infinity,delta=0,total=0,spent=false;
  addEventListener("wheel",e=>{
    if(panel.open||e.ctrlKey||e.shiftKey||e.metaKey||!e.deltaY||Math.abs(e.deltaX)>Math.abs(e.deltaY))return;
    const screen=screens[active],now=performance.now();
    const y=e.deltaY*(e.deltaMode===1?18:e.deltaMode===2?innerHeight:1);
    const dir=Math.sign(y),size=Math.abs(y),gap=now-last,age=now-lastStep;
    const reverse=dir!==Math.sign(delta);
    const impulse=size>=18&&size>Math.abs(delta)*1.65;
    const sustained=size>=30&&size>=Math.abs(delta)*.96;
    if(reverse||gap>120||age>205&&(gap>65||impulse)||age>440&&sustained){
      total=0;
      spent=false;
    }
    delta=y;last=now;
    if(spent){e.preventDefault();return}
    if(!atEdge(screen,dir)){
      total=0;
      if(!screen.contains(e.target)){
        e.preventDefault();
        screen.scrollBy({top:y});
      }
      return;
    }
    e.preventDefault();
    total+=size;
    if(total<16)return;
    spent=true;
    lastStep=now;
    show(active+dir);
  },{passive:false});
  document.addEventListener("keydown",e=>{
    if(panel.open||e.ctrlKey||e.altKey||e.metaKey||e.shiftKey||e.defaultPrevented)return;
    if(e.key===" "&&e.target.closest("a,button,input"))return;
    const screen=screens[active];
    const dir={ArrowDown:1,PageDown:1," ":1,ArrowUp:-1,PageUp:-1}[e.key];
    const end={Home:0,End:screens.length-1}[e.key];
    if(!dir&&end===undefined)return;
    e.preventDefault();
    if(dir&&!atEdge(screen,dir)){
      const distance=e.key.startsWith("Arrow")?64:screen.clientHeight*.8;
      screen.scrollBy({top:dir*distance,behavior:state.paused?"instant":"smooth"});
    }else if(!e.repeat)show(end??active+dir,end===undefined?"step":"link");
  });

  // Keep native vertical reading and pinch zoom. A swipe must start at the
  // relevant edge to leave a long page. Only the artwork takes side swipes.
  let touch=null,suppressClick=0;
  const cover=$("cover");
  document.addEventListener("touchstart",e=>{
    touch=null;
    if(e.touches.length!==1||panel.open||window.visualViewport?.scale>1)return;
    const p=e.touches[0],s=screens[active];
    touch={x:p.clientX,y:p.clientY,index:active,up:atEdge(s,-1),down:atEdge(s,1),cover:cover.contains(e.target)};
    suppressClick=0;
  },{passive:true});
  document.addEventListener("touchcancel",()=>{touch=null},{passive:true});
  document.addEventListener("touchend",e=>{
    const start=touch;
    touch=null;
    if(!start||start.index!==active||panel.open||e.touches.length)return;
    const p=e.changedTouches[0],dx=start.x-p.clientX,dy=start.y-p.clientY;
    if(start.cover&&Math.abs(dx)>42&&Math.abs(dx)>Math.abs(dy)*1.5){
      suppressClick=performance.now()+450;
      choose(selected+Math.sign(dx));
    }else if(Math.abs(dy)>Math.max(48,Math.abs(dx)*1.35)&&(dy>0?start.down:start.up)){
      show(active+Math.sign(dy));
    }
  },{passive:true});
  cover.addEventListener("click",e=>{
    if(e.detail&&performance.now()<suppressClick)e.preventDefault();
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
})();
