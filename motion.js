(() => {
  const {sin,cos,PI} = Math;
  const tau = 2*PI;
  const motion=matchMedia('(prefers-reduced-motion: reduce)');

  function makeLines(svg,count){
    return Array.from({length:count},(_,i)=>{
      const line=document.createElementNS(svg.namespaceURI,'path');
      const f=i/(count-1);
      line.setAttribute('opacity',.38+.57*(.5+.5*sin(tau*f)));
      svg.append(line);
      return line;
    });
  }

  // The contact links steer the crest of the ribbon.
  function wave(lines,time,x,y,hover){
    const crest=320+sin(time*.66)*78+x*60;
    const lift=30*sin(time*.83)+y*44-hover*12;
    lines.forEach((line,i)=>{
      const f=i/(lines.length-1);
      const a=sin(f*3.7+time*.74)*48;
      const cy=155+lift+f*97+a;
      line.setAttribute('d',`M-15 ${250-f*84}
        C120 ${355-195*f+a} ${crest-120} ${cy+155-290*f} ${crest} ${cy}
        S${565-f*120} ${40+f*340-a} 650 ${200+154*f}`);
    });
  }

  const sky=document.querySelector('.sky');
  // A repeatable star field keeps the composition stable on reload.
  for(let i=0;i<104;i++){
    const dot=document.createElementNS(sky.namespaceURI,'circle');
    dot.setAttribute('cx',10+(i*482.07)%780);
    dot.setAttribute('cy',58+((i*113.6+i*i*12.37)%555));
    dot.setAttribute('r',i%11===0?1.65:.9);
    dot.setAttribute('opacity',.22+.44*(i%7)/6);
    sky.append(dot);
  }
  const star=document.querySelector('.star');
  function orbit(time,x,y,hover){
    const angle=time*.67+.4;
    // The two halves share the same position, with the image between them.
    star.style.setProperty('--ox',(50+50*cos(angle))+'%');
    star.style.setProperty('--oy',(50+50*sin(angle))+'%');
    star.style.setProperty('--tilt',(-22+sin(time*.52)*4+x*6-y*4)+'deg');
    star.style.transform=`translate(${x*2.2}%,${y*2.2}%) scale(${1+.045*hover})`;
  }

  // Project circular sections of a twisting ring onto the card.
  function ring(lines,time,x,y,hover){
    const angle=-.52+.12*sin(time*.66)+x*.25;
    const ca=cos(angle),sa=sin(angle);
    const tilt=.49+.09*sin(time*.91)+y*.17;
    const height=Math.sqrt(1-tilt*tilt);
    lines.forEach((line,i)=>{
      const b=i*tau/lines.length+time*.14;
      const r=86+4*sin(3*b-time);
      const thickness=33+4*sin(2*b-time*1.3)+hover*4;
      const px=r*cos(b),py=r*sin(b)*tilt+12*cos(2*b+time*.87);
      const ax=thickness*cos(b),ay=thickness*sin(b)*tilt;
      const by=thickness*height;
      const matrix=[ax*ca-ay*sa,.86*(ax*sa+ay*ca),-by*sa,.86*by*ca,
        160+px*ca-py*sa+x*8,111+.86*(px*sa+py*ca+y*5)];
      line.setAttribute('transform','matrix('+matrix.map(n=>n.toFixed(3)).join(' ')+')');
    });
  }

  // Use cubic segments with matching tangents so the folds stay smooth
  // without rebuilding thousands of individual line segments per frame.
  function fold(lines,time,x,y,hover){
    const freq=.019+.002*sin(time*.76)+.002*x;
    const amplitude=47+5*sin(time*.92)+hover*5;
    const slope=-.37+.08*cos(time*.73)+.12*y;
    const step=28;
    const pair=(a,b)=>a.toFixed(2)+' '+b.toFixed(2)+' ';
    lines.forEach((line,i)=>{
      const b=i/(lines.length-1)*PI*1.25-.75+.24*sin(time*.84)+x*.39;
      const phase=b+.75*sin(time)+x*.7+y*.46;
      const offset=sin(b);
      let path='';
      for(let j=0;j<=8;j++){
        const u=j*step-112;
        const v=amplitude*cos(phase+u*freq)+27*offset+.19*u;
        const dv=.19-amplitude*freq*sin(phase+u*freq);
        const px=160+u*.93-24*offset+v*.16+x*9;
        const py=107+.8*(v*.91+30*offset+u*slope+y*6);
        const dx=(.93+dv*.16)*step/3,dy=.8*(dv*.91+slope)*step/3;
        if(j===0)path='M'+pair(px,py);
        else path+=pair(px-dx,py-dy)+pair(px,py);
        if(j<8)path+='C'+pair(px+dx,py+dy);
      }
      line.setAttribute('d',path);
    });
  }

  // Two ruled surfaces, one with straight cross sections and one with oval loops.
  function ribbon(lines,time,x,y,hover){
    lines.forEach((line,i)=>{
      const t=i/(lines.length-1), angle=t*3.5+.45*sin(time*.9)+x*.6;
      const u=82+t*158, v=142-60*t+sin(t*6+time)*11+y*12;
      const dx=36*cos(angle),dy=(51+7*hover)*sin(angle);
      line.setAttribute('d',`M${u-dx} ${v-dy} l${2*dx} ${2*dy}`);
    });
  }
  function coil(lines,time,x,y,hover){
    lines.forEach((line,i)=>{
      const t=i/(lines.length-1), a=t*PI*2+time*.32+x*.38;
      const cx=157+70*cos(a),cy=114+41*sin(2*a)+y*13;
      const r=32+13*sin(a+time*.5)+5*hover;
      line.setAttribute('transform',`translate(${cx} ${cy}) rotate(${a*57}) scale(${r} ${r*.63})`);
    });
  }

  function animatePanel(card,art,render){
    let x=0,y=0,hover=0,tx=0,ty=0,target=0,time=0;
    let visible=true,id,last;
    function tick(now){
      const dt=Math.max(0,Math.min(.06,(now-last)/1000));
      last=now;
      const ease=1-Math.exp(-dt*5.5);
      x+=(tx-x)*ease;
      y+=(ty-y)*ease;
      hover+=(target-hover)*ease;
      time+=dt*(.62+.52*hover);
      render(time,x,y,hover);
      id=requestAnimationFrame(tick);
    }
    function reset(){tx=ty=target=0}
    function sync(){
      cancelAnimationFrame(id);
      if(motion.matches||!visible||document.hidden){
        reset();
        x=y=hover=0;
        render(motion.matches?0:time,0,0,0);
        return;
      }
      last=performance.now();
      id=requestAnimationFrame(tick);
    }
    function follow(event){
      if(motion.matches)return;
      const box=card.getBoundingClientRect();
      const norm=v=>Math.min(1,Math.max(-1,2*v-1));
      tx=norm((event.clientX-box.left)/box.width);
      ty=norm((event.clientY-box.top)/box.height);
      target=1;
    }
    card.addEventListener('pointerenter',follow);
    card.addEventListener('pointermove',follow);
    card.addEventListener('pointerleave',reset);
    card.addEventListener('pointercancel',reset);
    card.addEventListener('pointerup',event=>{if(event.pointerType!=='mouse')reset()});
    motion.addEventListener('change',sync);
    document.addEventListener('visibilitychange',sync);
    render(0,0,0,0);
    if('IntersectionObserver' in window){
      new IntersectionObserver(([entry])=>{
        visible=entry.isIntersecting;
        sync();
      }).observe(art);
    }else sync();
  }

  animatePanel(star.closest('.poster'),star,orbit);
  for(const svg of document.querySelectorAll('.drawing')){
    const render={ring,fold,wave,ribbon,coil}[svg.dataset.shape];
    const card=svg.closest('.service,.contact-grid');
    const lines=makeLines(svg,render===ring?68:render===coil?90:render===ribbon?76:48);
    if(render===ring||render===coil)for(const line of lines){
      line.setAttribute('d','M1 0A1 1 0 1 1 -1 0A1 1 0 1 1 1 0Z');
      line.setAttribute('vector-effect','non-scaling-stroke');
    }
    animatePanel(card,svg,(time,x,y,hover)=>{
      render(lines,time,x,y,hover);
      svg.style.opacity=((render===wave ? .52 : .64)+.29*hover).toFixed(3);
      if(render!==wave){
        card.style.setProperty('--light-x',(50+x*50).toFixed(1)+'%');
        card.style.setProperty('--light-y',(50+y*50).toFixed(1)+'%');
      }
    });
  }

  if(motion.matches||!('IntersectionObserver' in window)||!Element.prototype.animate)return;
  const active=new Map();
  const observer=new IntersectionObserver(entries=>{
    let order=0;
    for(const entry of entries){
      if(!entry.isIntersecting)continue;
      const el=entry.target;
      observer.unobserve(el);
      el.classList.remove('waiting');
      if(motion.matches||el.contains(document.activeElement))continue;
      const anim=el.animate([
        {opacity:0,translate:'0 32px'},
        {opacity:1,translate:'0 0'}
      ],{duration:780,delay:Math.min(order++,3)*85,easing:'cubic-bezier(.2,.72,.18,1)',fill:'backwards'});
      active.set(el,anim);
      anim.onfinish=anim.oncancel=()=>active.delete(el);
    }
  },{threshold:0});
  for(const el of document.querySelectorAll('.bar,[data-rise]')){
    if(el.getBoundingClientRect().top>=innerHeight){
      el.classList.add('waiting');
      observer.observe(el);
    }
  }
  document.addEventListener('focusin',e=>{
    const el=e.target.closest('.waiting');
    if(el){
      observer.unobserve(el);
      el.classList.remove('waiting');
    }
    for(const [el,anim] of active)if(el.contains(e.target))anim.cancel();
  });
  motion.addEventListener('change',()=>{
    if(motion.matches){
      observer.disconnect();
      document.querySelectorAll('.waiting').forEach(el=>el.classList.remove('waiting'));
      for(const anim of active.values())anim.cancel();
    }
  });
})();
