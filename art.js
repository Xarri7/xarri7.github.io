(() => {
let studio;
function init(canvas, compare){
const holder=canvas.parentElement;
const slider=document.querySelector('.divider input');
let cut=compare?Number(slider.value)/100:0;
const reduced = matchMedia('(prefers-reduced-motion: reduce)');
const {sin,cos,PI} = Math;
const tau = 2*PI;

// One continuous skin. Cache the sphere and its neighbourhood once, then
// move the surface and recalculate the reflection normals on every frame.
const compact=compare || matchMedia('(max-width: 620px)').matches || navigator.hardwareConcurrency<=4;
const N=compact?144:288, M=compact?40:80, size=N*(M+1);
// Duplicate the first meridian for unwrapped UVs at the texture seam.
const vertices=size+M+1;
const sphere=new Float32Array(size*3);
const uv=new Float32Array(vertices*2);
let shape=0;
const names=['Узел','Лента','Поток'];
const positions=new Float32Array(vertices*3), normals=new Float32Array(vertices*3);
const triangles=new Uint16Array(N*M*6);
const index=(i,j)=>((i+N)%N)*(M+1)+j;
for(let i=0;i<N;i++){
  const u=tau*i/N;
  for(let j=0;j<=M;j++){
    const v=PI*(j/M-.5), n=index(i,j);
    uv.set([i/N,j/M],2*n);
    sphere.set([cos(u)*cos(v),sin(v),sin(u)*cos(v)],3*n);
    if(j===M)continue;
    const next=n+M+1;
    triangles.set([n,next,n+1,n+1,next,next+1],6*(i*M+j));
  }
}

for(let j=0;j<=M;j++)uv.set([1,j/M],2*(size+j));

function normalAt(n,a,b,c,d){
  const ux=positions[a]-positions[b],uy=positions[a+1]-positions[b+1],uz=positions[a+2]-positions[b+2];
  const vx=positions[c]-positions[d],vy=positions[c+1]-positions[d+1],vz=positions[c+2]-positions[d+2];
  const x=uy*vz-uz*vy,y=uz*vx-ux*vz,z=ux*vy-uy*vx;
  const inv=1/Math.sqrt(x*x+y*y+z*z);
  normals[n]=x*inv;normals[n+1]=y*inv;normals[n+2]=z*inv;
}

function liquid(t,mouseX,mouseY){
  // Waves travel at different rates. A slow bend and a sliding waist
  // let material gather at one end of the sculpture and flow to the other.
  const a=cos(t*.71),b=sin(t*.71),c=cos(t*.49),d=sin(t*.49);
  const bend=.48+.24*sin(t*.81), shift=.23*sin(t*.93)+mouseY*.12;
  const stretch=1+.09*sin(t*.65);
  for(let k=0;k<sphere.length;k+=3){
    const u=sphere[k],v=sphere[k+1],w=sphere[k+2];
    const h=v+.29*u-.17*w-shift;
    const waist=1-.31/(1+9*h*h);
    const wave=.14*sin(3.8*u+2.2*v+1.7*w+t)+.11*cos(3.7*v-2.8*w-t*.73)
              +.075*sin(4.2*w-2.7*u+3.1*v+t*.56);
    const r=2.85*(1+wave+.12*((u*u-w*w)*a+2*u*w*b));
    positions[k]=r*u*waist/stretch+bend*sin(3.8*v+t*.6)+.27*w+mouseX*.24*v;
    positions[k+1]=r*v*stretch+.35*(u*c+w*d)+.15*sin(t+3*u);
    positions[k+2]=r*w*(.86+.1*cos(h*5+t))+.39*sin(3*u+t*.61);
  }
}

// Sweep a twisting cross-section along a closed curve. Both edges
// of the seam share a normal, keeping specular highlights continuous.
const path=new Float32Array(3*N);
function sweep(t){
  const loop=shape===1;
  const breath=.12*sin(t*.63);
  for(let i=0;i<N;i++){
    const u=tau*i/N, k=3*i;
    if(loop){
      const r=2.5+.14*cos(3*u+t*.5);
      path[k]=r*cos(u);
      path[k+1]=r*sin(u);
      path[k+2]=.76*sin(2*u+t*.5);
    }else{
      const l=1.07+breath;
      path[k]=l*sin(u)+2.1*sin(2*u);
      path[k+1]=l*cos(u)-2.1*cos(2*u);
      path[k+2]=-1.25*sin(3*u)+.14*cos(u+t*.52);
    }
  }
  for(let i=0;i<N;i++){
    const u=tau*i/N, k=3*i, prev=3*((i+N-1)%N), next=3*((i+1)%N);
    const x=path[next]-path[prev],y=path[next+1]-path[prev+1],z=path[next+2]-path[prev+2];
    const planar=Math.hypot(x,y),l=Math.hypot(planar,z);
    const ax=y/planar,ay=-x/planar;
    const bx=-ay*z/l,by=ax*z/l,bz=-planar/l;
    const twist=(loop?1:2)*u+t*.21+(loop?.13:.39)*sin(3*u-t*.43);
    const c=cos(twist),d=sin(twist);
    const radius=loop?1.12:.77+.067*cos(3*u+.2*t);
    for(let j=0;j<=M;j++){
      const v=tau*j/M, n=index(i,j)*3;
      const flute=1+(loop?.045:.049)*cos(4*v)+.042*sin(2*v+3*u+t*.34);
      const w=cos(v)*radius*flute, h=sin(v)*radius*flute*(loop?.43:.93);
      const a=w*c-h*d,b=w*d+h*c;
      positions[n]=path[k]+a*ax+b*bx;
      positions[n+1]=path[k+1]+a*ay+b*by;
      positions[n+2]=path[k+2]+b*bz;
    }
  }
}
function updateNormals(){
  if(shape!==2){
    for(let i=0;i<N;i++){
      const start=3*index(i,0),right=3*index(i+1,0),left=3*index(i-1,0);
      for(let j=0;j<3*M;j+=3)normalAt(start+j,start+j+3,start+(j?j-3:3*M-3),right+j,left+j);
      for(let a=0;a<3;a++)normals[start+3*M+a]=normals[start+a];
    }
    return;
  }
  // Both poles share a single normal across the longitude seam.
  for(const j of [0,M]){
    const ring=j===0?1:M-1;
    const zSign=j===0?1:-1;
    normalAt(j*3,3*index(0,ring),3*index(N/2,ring),
      3*index(zSign*N/4,ring),3*index(-zSign*N/4,ring));
  }
  for(let i=0;i<N;i++){
    const start=3*index(i,0);
    for(let k=0;k<3;k++){
      normals[start+k]=normals[k];
      normals[start+M*3+k]=normals[M*3+k];
    }
    const right=3*index(i+1,0),left=3*index(i-1,0);
    for(let j=3;j<M*3;j+=3)normalAt(start+j,start+j+3,start+j-3,right+j,left+j);
  }
}

// Studio reflection map. Broad softboxes and narrow strips alternate with
// black flags, giving the metal sharp light bands and soft grey gradients.
const S=512, metal=studio || new Uint8Array(S*S*4);
const soft=(x,w)=>Math.exp(-((x/w)**2));
const strip=(x,w)=>1/(1+(x/w)**8);
if(!studio)for(let row=0;row<S;row++)for(let col=0;col<S;col++){
  let x=2*col/(S-1)-1,y=2*row/(S-1)-1;
  const len=Math.max(1,Math.hypot(x,y));x/=len;y/=len;
  const z=Math.sqrt(Math.max(0,1-x*x-y*y));
  const X=2*x*z,Y=2*y*z,Z=2*z*z-1;
  // Long softboxes, a cool skylight and a low copper light strip.
  const h=Y+.32*X-.12*Z, u=X-.2*Y;
  let l=8+57*soft(h-.54,.51)+24*soft(u+.76,.28)+17*soft(h+.48,.24);
  l+=175*strip(h-.78,.15)*soft(X+.18,.76);
  l+=125*strip(h-.49,.019)*soft(X+.46,.48);
  l+=204*strip(u+.83,.09)*soft(Y-.04,.62);
  l+=88*soft(u+.65,.105)*soft(Y-.26,.47);
  l+=189*strip(X+.22*Y-.87,.045)*soft(Y,.54);
  l+=178*strip(Y-.24*X+.8,.06)*soft(X+.4,.41);
  l+=132*soft(z-.09,.045)+51*soft(z-.2,.08);
  const copper=(185*strip(h+.52,.13)+47*soft(h+.57,.25))*soft(X-.36,.68)
    +166*soft(X-.61,.065)*soft(Y+.3,.42)+45*soft(u-.81,.25);
  const offset=4*(row*S+col);
  metal.set([Math.min(255,l*.97+copper),Math.min(255,l+copper*.5),Math.min(255,l*1.07+copper*.24),255],offset);
}

studio=metal;
// Tint the studio lights, leaving the brightest reflections almost white.
let surface = metal;
function finish(index){
  if(!index) return metal;
  const map = new Uint8ClampedArray(metal.length);
  for(let p=0;p<map.length;p+=4){
    const light=metal[p]/255;
    const x=(p/4%S)/S, y=Math.floor(p/4/S)/S;
    const lift=4*light*(1-light);
    const hue=Math.sin((x+y*.62)*8);
    const tint=index===1?[.035+.24*hue,.14-.04*hue,.03-.17*hue]:[.36,.025,-.13];
    for(let c=0;c<3;c++)map[p+c]=255*(light+lift*tint[c]);
    map[p+3]=255;
  }
  return new Uint8Array(map.buffer);
}
function gpu(gl){
  const program=gl.createProgram();
  function shader(kind,src){
    const part=gl.createShader(kind);
    gl.shaderSource(part,src);gl.compileShader(part);
    if(!gl.getShaderParameter(part,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(part));
    gl.attachShader(program,part);
  }
  shader(gl.VERTEX_SHADER,`
    attribute vec3 point,normal; attribute vec2 origin;
    uniform mat3 rotation;
    varying vec3 n;
    varying vec2 base;
    varying float depth;
    void main(){
      vec3 p=rotation*point;
      n=rotation*normal; base=origin;
      depth=p.z;
      gl_Position=vec4(p.xy/4.35,-p.z/6.,1.);
    }`);
  shader(gl.FRAGMENT_SHADER,`
    precision highp float;
    varying vec3 n;
    varying vec2 base;
    varying float depth;
    uniform sampler2D studio;
    uniform float split;
    void main(){
      vec3 v=normalize(n);
      vec3 chrome=texture2D(studio,v.xy*.5+.5).rgb;
      float rim=pow(max(0.,1.-abs(v.z)),3.);
      vec3 color=chrome*(.23+.77*smoothstep(-2.8,1.45,depth));
      color+=rim*vec3(.28,.19,.15);
      color+=vec3(.08,.075,.064)*smoothstep(.69,1.,chrome.r);
      if(gl_FragCoord.x < split){
        vec2 grid=base*vec2(72.,20.);
        vec2 d=abs(fract(grid+.5)-.5);
        float wire=1.-smoothstep(.012,.066,min(d.x,d.y));
        color=mix(vec3(.07,.065,.06),vec3(1.,.86,.72),wire*(.4+.6*abs(v.z)));
      }
      gl_FragColor=vec4(color,1.);
    }`);
  gl.linkProgram(program);
  if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(program));
  gl.useProgram(program);
  const buffers=[];
  for(const [name,data] of [['point',positions],['normal',normals]]){
    const a=gl.getAttribLocation(program,name);
    const buffer=gl.createBuffer();
    buffers.push({buffer,data});
    gl.bindBuffer(gl.ARRAY_BUFFER,buffer);
    gl.bufferData(gl.ARRAY_BUFFER,data.byteLength,gl.DYNAMIC_DRAW);
    gl.enableVertexAttribArray(a);
    gl.vertexAttribPointer(a,3,gl.FLOAT,false,0,0);
  }
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,gl.createBuffer());
  gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,triangles,gl.STATIC_DRAW);
  gl.bindTexture(gl.TEXTURE_2D,gl.createTexture());
  let uploaded;
  function lightMap(){
    if(uploaded===surface)return;
    gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,S,S,0,gl.RGBA,gl.UNSIGNED_BYTE,surface);
    uploaded=surface;
  }
  lightMap();
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);
  for(const axis of [gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T])gl.texParameteri(gl.TEXTURE_2D,axis,gl.CLAMP_TO_EDGE);
  gl.enable(gl.DEPTH_TEST);
  const origin=gl.getAttribLocation(program,'origin');
  gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER,uv,gl.STATIC_DRAW);
  gl.enableVertexAttribArray(origin);
  gl.vertexAttribPointer(origin,2,gl.FLOAT,false,0,0);
  const split=gl.getUniformLocation(program,'split');
  const rotation=gl.getUniformLocation(program,'rotation');
  return matrix=>{
    lightMap();
    for(const {buffer,data} of buffers){
      gl.bindBuffer(gl.ARRAY_BUFFER,buffer);
      gl.bufferSubData(gl.ARRAY_BUFFER,0,data);
    }
    gl.viewport(0,0,canvas.width,canvas.height);
    gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
    gl.uniform1f(split,cut*canvas.width);
    gl.uniformMatrix3fv(rotation,false,matrix);
    gl.drawElements(gl.TRIANGLES,triangles.length,gl.UNSIGNED_SHORT,0);
  };
}

// Software rendering for browsers without hardware acceleration.
function software(){
  const ctx=canvas.getContext('2d'), width=560;
  const image=ctx.createImageData(width,width), pixels=new Uint32Array(image.data.buffer);
  const depth=new Float32Array(pixels.length);
  const p=new Float32Array(vertices*5);
  return m=>{
    const palette=new Uint32Array(surface.buffer);
    pixels.fill(0);depth.fill(-10);
    for(let i=0;i<vertices;i++){
      for(let k=0;k<3;k++){
        const a=m[k],b=m[k+3],c=m[k+6];
        const v=a*positions[3*i]+b*positions[3*i+1]+c*positions[3*i+2];
        p[i*5+k]=k===2?v:width*(.5+(k?-v:v)/8.7);
        if(k<2)p[i*5+3+k]=(S-1)*(.5+.5*(a*normals[3*i]+b*normals[3*i+1]+c*normals[3*i+2]));
      }
    }
    for(let t=0;t<triangles.length;t+=3){
      const a=triangles[t]*5,b=triangles[t+1]*5,c=triangles[t+2]*5;
      const x=p[a],y=p[a+1],dx=p[b]-x,dy=p[b+1]-y,ex=p[c]-x,ey=p[c+1]-y;
      const det=dx*ey-dy*ex;
      if(det<=0)continue;
      const left=Math.ceil(Math.min(x,p[b],p[c])),right=Math.max(x,p[b],p[c]);
      const bottom=Math.max(y,p[b+1],p[c+1]);
      for(let j=Math.ceil(Math.min(y,p[b+1],p[c+1]));j<=bottom;j++){
        for(let i=left;i<=right;i++){
          const u=((i-x)*ey-(j-y)*ex)/det,v=(dx*(j-y)-dy*(i-x))/det,w=1-u-v;
          if(u<0||v<0||w<0)continue;
          const z=w*p[a+2]+u*p[b+2]+v*p[c+2],offset=j*width+i;
          if(z<=depth[offset])continue;
          depth[offset]=z;
          const col=Math.round(w*p[a+3]+u*p[b+3]+v*p[c+3]);
          const row=Math.round(w*p[a+4]+u*p[b+4]+v*p[c+4]);
          if(i<width*cut){
            const gx=(((t/6)|0)/(M)), colIdx=Math.floor(gx);
            const first=t%6===0;
            const sx=(colIdx+(first?u:1-w))*72/N;
            const sy=(((t/6)|0)%M+(first?v:1-u))*20/M;
            pixels[offset]=Math.min(Math.abs(sx-Math.round(sx)),Math.abs(sy-Math.round(sy)))<.037?0xffb8dbff:0xff0f1112;
          }else pixels[offset]=palette[row*S+col];
        }
      }
    }
    ctx.putImageData(image,0,0);
  };
}

const gl=canvas.getContext('webgl',{alpha:true,antialias:true});
let draw=gl?gpu(gl):software();
let phase=0,last=0,frameId,lookX=0,lookY=0,aimX=0,aimY=0;
let paused=reduced.matches;
let spin=false,turnX=0,turnY=0;
let drag=null,rotation,weights=new Float32Array(size);
const pull=[0,0,0], velocity=[0,0,0], goal=[0,0,0];

// Use the projected front surface to choose a patch of material to grip.
// Weights stay attached to that patch even as the shape continues to flow.
function grab(event){
  if(drag||event.button!==0||!event.isPrimary||!rotation)return;
  const rect=canvas.getBoundingClientRect();
  const units=8.7/Math.min(rect.width,rect.height);
  const px=(event.clientX-rect.left-rect.width/2)*units;
  const py=(rect.top+rect.height/2-event.clientY)*units;
  if(spin){
    drag={id:event.pointerId,x:event.clientX,y:event.clientY,units,turnX,turnY};
    canvas.setPointerCapture(drag.id);
    canvas.classList.add('held');
    return;
  }
  const m=rotation;
  let pick=-1,best=-Infinity;
  for(let k=0;k<size*3;k+=3){
    const a=positions[k],b=positions[k+1],c=positions[k+2];
    const dx=m[0]*a+m[3]*b+m[6]*c-px;
    const dy=m[1]*a+m[4]*b+m[7]*c-py;
    const distance=dx*dx+dy*dy;
    if(distance>.16)continue;
    const score=m[2]*a+m[5]*b+m[8]*c-15*distance;
    if(score>best){pick=k;best=score}
  }
  if(pick<0)return;
  for(let k=0;k<sphere.length;k+=3){
    if(shape!==2){
      const du=uv[2*k/3]-uv[2*pick/3],dv=uv[2*k/3+1]-uv[2*pick/3+1];
      weights[k/3]=Math.exp(18*(cos(tau*du)-1)+1.4*(cos(tau*dv)-1));
      continue;
    }
    const dot=sphere[k]*sphere[pick]+sphere[k+1]*sphere[pick+1]+sphere[k+2]*sphere[pick+2];
    weights[k/3]=Math.exp(4.2*(dot-1));
  }
  drag={id:event.pointerId,x:event.clientX,y:event.clientY,units};
  canvas.setPointerCapture(drag.id);
  canvas.classList.add('held');
  goal[2]=.78;
  if(!running)sync();
}
function move(event){
  if(event.pointerId!==drag?.id)return;
  const dx=(event.clientX-drag.x)*drag.units,dy=(drag.y-event.clientY)*drag.units;
  if(drag.turnX!==undefined){
    turnX=drag.turnX+dx*.5;
    turnY=drag.turnY-dy*.5;
    if(!running)paint();
    return;
  }
  const gain=1/Math.sqrt(1+(dx*dx+dy*dy)/8);
  goal[0]=dx*gain;
  goal[1]=dy*gain;
}
function release(event){
  if(!drag||(event.pointerId!=null&&drag.id!==event.pointerId))return;
  const id=drag.id;
  drag=null;
  goal.fill(0);
  canvas.classList.remove('held');
  if(canvas.hasPointerCapture(id))canvas.releasePointerCapture(id);
}
function spring(dt){
  // Substeps keep the release stable on low frame rate devices.
  const steps=Math.ceil(dt*120)||1,h=dt/steps;
  for(let j=0;j<steps;j++)for(let i=0;i<3;i++){
    const force=(goal[i]-pull[i])*(drag?350:155);
    velocity[i]+=(force-velocity[i]*(drag?32:15))*h;
    pull[i]+=velocity[i]*h;
  }
}
function deform(m){
  const delta=[0,3,6].map(k=>m[k]*pull[0]+m[k+1]*pull[1]+m[k+2]*pull[2]);
  for(let k=0;k<size*3;k+=3){
    const weight=weights[k/3];
    positions[k]+=weight*delta[0];
    positions[k+1]+=weight*delta[1];
    positions[k+2]+=weight*delta[2];
  }
}
let running=!reduced.matches,visible=true;
function paint(){
  const x=pull[0]*.13,y=-pull[1]*.13;
  if(shape===2)liquid(phase,x,y);
  else sweep(phase);
  const yaw=turnX+.11+.21*sin(phase*.48)+x*.92+lookX;
  const pitch=turnY+.04+.14*cos(phase*.55)+y*.74+lookY;
  const roll=(shape===0?-.32:shape===1?-.3:-.53)+.19*sin(phase*.42)+x*.14;
  const m=[];
  for(const [a,b,c] of [[1,0,0],[0,1,0],[0,0,1]]){
    const X=a*cos(yaw)+c*sin(yaw),Z=c*cos(yaw)-a*sin(yaw);
    const Y=b*cos(pitch)-Z*sin(pitch);
    m.push(X*cos(roll)-Y*sin(roll),Y*cos(roll)+X*sin(roll),b*sin(pitch)+Z*cos(pitch));
  }
  rotation=m;
  if(drag||pull.some(v=>Math.abs(v)>.0001))deform(m);
  updateNormals();
  // Frame the changing silhouette without zooming in on every small ripple.
  let left=Infinity,right=-Infinity,low=Infinity,high=-Infinity;
  for(let k=0;k<size*3;k+=3){
    const a=positions[k],b=positions[k+1],c=positions[k+2];
    const px=m[0]*a+m[3]*b+m[6]*c,py=m[1]*a+m[4]*b+m[7]*c;
    left=Math.min(left,px);right=Math.max(right,px);
    low=Math.min(low,py);high=Math.max(high,py);
  }
  const cx=(left+right)/2,cy=(low+high)/2;
  const scale=Math.min(1.28,8.02/Math.max(right-left,high-low));
  // Let the centre follow the hand slightly, leaving a margin at the edges.
  const offsetX=.32*Math.tanh(pull[0]),offsetY=.32*Math.tanh(pull[1]);
  for(let k=0;k<size*3;k+=3){
    for(let j=0;j<3;j++)positions[k+j]=scale*(positions[k+j]-m[3*j]*cx-m[3*j+1]*cy)+m[3*j]*offsetX+m[3*j+1]*offsetY;
  }
  positions.copyWithin(3*size,0,3*(M+1));
  normals.copyWithin(3*size,0,3*(M+1));
  draw(m);
  if(!holder.classList.contains('ready'))holder.classList.add('ready');
}
function frame(now){
  const dt=Math.max(0,Math.min(.06,(now-last)/1000));
  if((gl && !compare && dt>=.014)||dt>=.031){
    last=now;
    spring(dt);
    const easing=1-Math.exp(-dt*4.3);
    lookX+=(aimX-lookX)*easing;
    lookY+=(aimY-lookY)*easing;
    if(running)phase+=dt*(drag ? .10 : .68);
    if(!running&&!drag){
      pull.fill(0);
      velocity.fill(0);
      paint();
      return;
    }
    paint();
  }
  frameId=requestAnimationFrame(frame);
}
function sync(){
  cancelAnimationFrame(frameId);
  if(!compare && document.querySelector("dialog[open]:not(#viewer)"))return;
  if(visible&&(running||drag)&&!document.hidden){
    last=performance.now();
    frameId=requestAnimationFrame(frame);
  }
}
function resize(){
  const box=canvas.getBoundingClientRect();
  if(!box.width||!box.height)return;
  if(compare){
    const frame=holder.parentElement.getBoundingClientRect();
    cut=.5+(slider.value/100-.5)*frame.width/Math.max(1,box.width);
  }
  const res=gl?Math.min(compact?920:1660,Math.ceil(Math.min(box.width,box.height)*Math.max(1.5,devicePixelRatio))):560;
  if(canvas.width!==res||canvas.height!==res)canvas.width=canvas.height=res;
  paint();
}
if(compare){
  document.querySelector('.divider').hidden=false;
  document.querySelector('.instructions').hidden=false;
  slider.addEventListener('input',()=>{
    cut=.5+(slider.value/100-.5)*holder.parentElement.clientWidth/Math.max(1,canvas.clientWidth);
    holder.parentElement.style.setProperty('--cut',slider.value+'%');
    if(!running)paint();
  });
}else{
installControls();
}
function reflectPause(){
  const button=document.querySelector('#pause');
  button.setAttribute('aria-label',paused?'Запустить движение':'Остановить движение');
  button.title=button.getAttribute('aria-label');
  button.classList.toggle('paused',paused);
}
function installControls(){
const toolbar=document.querySelector('.art-tools');
toolbar.hidden=false;
reflectPause();
document.querySelector('#pause').onclick=()=>{
  paused=!paused;
  running=!paused;
  reflectPause();
  sync();
};
function changeShape(delta){
  shape=(shape+delta+3)%3;
  document.querySelector('#shape-name').textContent=names[shape];
  phase=0;
  paint();
  if(!reduced.matches)holder.animate([{opacity:.3,scale:'.94'},{opacity:1,scale:'1'}],{duration:420,easing:'ease-out'});
}
document.querySelector('#shape-prev').onclick=()=>changeShape(-1);
document.querySelector('#shape-next').onclick=()=>changeShape(1);
canvas.addEventListener('pointermove',e=>{
  if(e.pointerType!=='mouse'||spin||drag||reduced.matches)return;
  const rect=canvas.getBoundingClientRect();
  aimX=((e.clientX-rect.left)/rect.width-.5)*.6;
  aimY=((e.clientY-rect.top)/rect.height-.5)*.48;
});
canvas.addEventListener('pointerleave',()=>{aimX=aimY=0});
const viewer=document.querySelector('#viewer');
const figure=holder.closest('figure');
const parent=figure.parentElement,foot=toolbar.parentElement;
function setMode(rotate){
  spin=rotate;
  document.querySelector('#rotate').setAttribute('aria-pressed',spin);
  document.querySelector('#stretch').setAttribute('aria-pressed',!spin);
}
function reset(){
  turnX=turnY=lookX=lookY=aimX=aimY=phase=0;
  pull.fill(0);
  velocity.fill(0);
  paint();
}
document.querySelector('#rotate').onclick=()=>setMode(true);
document.querySelector('#stretch').onclick=()=>setMode(false);
document.querySelector('#reset-view').onclick=reset;
canvas.tabIndex=0;
canvas.addEventListener('keydown',e=>{
  if(e.ctrlKey||e.altKey||e.metaKey)return;
  switch(e.key){
    case 'ArrowUp': turnY-=.13;break;
    case 'ArrowDown': turnY+=.13;break;
    case 'ArrowLeft': turnX-=.13;break;
    case 'ArrowRight': turnX+=.13;break;
    case 'Home': reset();break;
    default: return;
  }
  e.preventDefault();
  paint();
});
const expand=document.querySelector('#expand');
expand.onclick=()=>{
  viewer.querySelector('.lightbox').append(figure,toolbar);
  viewer.showModal();
  resize();
};
viewer.querySelector('.dismiss').onclick=()=>viewer.close();
viewer.onclose=()=>{
  setMode(false);
  release({});
  parent.insertBefore(figure,foot);
  foot.append(toolbar);
  resize();
  expand.focus({preventScroll:true});
};
document.querySelector('#save-art').onclick=()=>{
  if(gl)canvas.width=canvas.height=compact?1280:2048;
  paint();
  const a=document.createElement('a');
  a.download='Xarri-'+names[shape]+'.png';
  a.href=canvas.toDataURL();
  a.click();
  resize();
};
const controls=document.querySelector('.materials');
const swatches=Array.from(controls.querySelectorAll('button'));
controls.hidden=false;
swatches.forEach((button,i)=>button.onclick=()=>{
  if(button.getAttribute('aria-pressed')==='true')return;
  surface=finish(i);
  swatches.forEach((item,n)=>item.setAttribute('aria-pressed',n===i));
  document.querySelector('#finish').textContent=button.getAttribute('aria-label');
  paint();
});
canvas.addEventListener('pointerdown',grab);
canvas.addEventListener('pointermove',move);
for(const name of ['pointerup','pointercancel','lostpointercapture']){
  canvas.addEventListener(name,release);
}
window.addEventListener('blur',release);
}
reduced.addEventListener('change',()=>{
  paused=reduced.matches;
  running=!paused;
  if(!compare)reflectPause();
  if(!running&&!drag){pull.fill(0);velocity.fill(0);paint()}
  sync();
});
document.addEventListener('visibilitychange',sync);
if(!compare)new MutationObserver(sync).observe(document.body,{subtree:true,attributes:true,attributeFilter:['open']});
canvas.addEventListener('webglcontextlost',event=>{event.preventDefault();holder.classList.remove("ready");cancelAnimationFrame(frameId)});
canvas.addEventListener('webglcontextrestored',()=>{draw=gpu(gl);resize();sync()});
new IntersectionObserver(([entry])=>{visible=entry.isIntersecting;sync()}).observe(canvas);
new ResizeObserver(resize).observe(canvas);
resize();
sync();

}
function mount(canvas,compare){
  try{init(canvas,compare)}
  catch(error){
    console.warn('Static metal preview',error);
    canvas.hidden=true;
    canvas.parentElement.classList.remove('ready');
    if(compare){
      document.querySelector('.divider').hidden=true;
      document.querySelector('.instructions').hidden=true;
    }
  }
}
mount(document.querySelector('.stage canvas'),false);
const sample=document.querySelector('.model canvas');
if(sample && 'IntersectionObserver' in window){
  const prepare=new IntersectionObserver(([entry])=>{
    if(entry.isIntersecting){prepare.disconnect();mount(sample,true)}
  },{rootMargin:'300px'});
  prepare.observe(sample);
}
})();
