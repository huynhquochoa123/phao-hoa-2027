'use strict';
const q=selector=>document.querySelector(selector);
const frame=q('main'),sky=q('#sky'),canvas=q('canvas'),ctx=canvas.getContext('2d',{alpha:false});
const preview=q('#preview'),motion=q('#motion'),sound=q('#sound'),message=q('#message');
const land=document.createElement('canvas'),scene=land.getContext('2d');
const reflection=document.createElement('canvas'),water=reflection.getContext('2d',{alpha:false});
const reduced=matchMedia('(prefers-reduced-motion: reduce)');
const {sin,cos,PI,abs,exp,min,max,sqrt}=Math,tau=PI*2;
const clamp=x=>max(0,min(1,x)),mix=(a,b,f)=>a+(b-a)*f;
let seed=27,w,h,H,dpr,small,t=0,last=0,raf=0,paused=reduced.matches;
let next=0,sequence=0,px=0,py=0;
let stars=[],lanterns=[],glints=[],shells=[],numbers=[],digits=[],unit=1,center=0,ringSize=0;
const rand=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296);
function poly(c,points,fill,stroke,width=1){
  c.beginPath();
  points.forEach(([x,y],i) => i?c.lineTo(x,y):c.moveTo(x,y));
  if(fill){c.closePath();c.fillStyle=fill;c.fill()}
  if(stroke){c.lineWidth=width;c.strokeStyle=stroke;c.stroke()}
}
function circle(c,x,y,r,fill){
  c.beginPath();c.arc(x,y,r,0,tau);c.fillStyle=fill;c.fill();
}
function gradient(c,x,y,X,Y,...colors){
  const g=c.createLinearGradient(x,y,X,Y);
  colors.forEach((v,i)=>g.addColorStop(i/(colors.length-1),v));return g;
}
function glow(c,x,y,r,rgb,intensity,flat=1){
  c.save();c.translate(x,y);c.scale(1,flat);
  const g=c.createRadialGradient(0,0,0,0,0,r);
  for (const [pos,alpha] of [[0,1],[.19,.56],[.49,.18],[1,0]]) g.addColorStop(pos,'rgba('+rgb+','+(alpha*intensity)+')');
  c.fillStyle=g;c.fillRect(-r,-r,r*2,r*2);c.restore();
}
const warm='255,154,53';
function star(c,x,y,r,a){
  c.save();c.translate(x,y);c.scale(r,r);c.globalAlpha*=a;
  poly(c,[[0,-1],[.11,-.16],[.73,0],[.11,.16],[0,1],[-.11,.16],[-.73,0],[-.11,-.16]],'#fff3c9');
  c.restore();
}
function house(c,x,y,size,levels,near){
  c.save();c.translate(x,y);c.scale(size,size);
  for(let n=0;n<levels;n++){
    const b=1-n*.12;
    c.fillStyle=near?'#121e38':'#28304a';c.fillRect(-12*b,-10,24*b,11);
    for(let j=-2;j<=2;j++){
      if(rand()<.18) continue;
      const k=j*4*b;
      glow(c,k,-5,6,warm,.45);
      c.fillStyle=rand()<.52?'#ffb554':'#ffd981';c.fillRect(k-b,-7,2*b,4.4);
      c.fillStyle='#bd6435';c.fillRect(k-b,-5.5,2*b,.55);
    }
    poly(c,[[-17*b,-13],[-12*b,-12],[-6*b,-16],[-3*b,-18],[4*b,-18],[11*b,-12],[17*b,-13],[14*b,-9],[-14*b,-9]],near?'#0c1930':'#1c2740');
    poly(c,[[-16*b,-12],[-13*b,-11],[13*b,-11],[16*b,-12]],null,'#ca7752',.7);
    c.translate(0,-15.6);
  }
  if(levels>1){
    poly(c,[[-4,-2],[0,-12],[4,-2]],'#18243e');
    circle(c,0,-12,.9,'#ffb854');
  }
  c.restore();
}
function paintLandscape(){
  seed=1209;
  const c=scene,sky=['#020619','#0a1334','#1d2352','#78496a'];
  c.fillStyle=gradient(c,0,0,0,H,...sky);c.fillRect(0,0,w,h);
  glow(c,w*.52,H*.94,w*.75,warm,.27,.25);
  glow(c,w*.49,H*.23,w*.51,'56,74,164',.15,.68);
  stars=Array.from({length:Math.round(w*.46)},()=>[rand()*w,rand()*H*.77,rand()**3*.9+.17,rand()]);
  for(const [x,y,r,a] of stars){
    c.globalAlpha=.22+a*.68;circle(c,x,y,r,'#ffeabd');
    if(r>1.16)star(c,x,y,3.8,.7);
  }
  c.globalAlpha=1;
  for(let i=0;i<64;i++){
    const x=rand()*w,y=H*(.65+rand()*.26);
    glow(c,x,y,w*(.06+rand()*.18),'255,167,140',rand()*.06,.012+rand()*.065);
  }
  for(let layer=0;layer<4;layer++){
    const b=H*(.714+layer*.066),pts=[[0,H]];
    for(let x=0;x<w+4;x+=2){
      const a=x/w, v=a*14+layer*7;
      const jagged=sin(v)*.043+sin(v*2.7)*.018+sin(v*6)*.008+rand()*.008;
      const y=b+H*(jagged*.66+.064-.35*abs(a-.5)**1.45);
      pts.push([x,y]);
    }
    pts.push([w+3,H]);
    poly(c,pts,gradient(c,0,b-H*.14,0,H,['#222046','#192345','#122040','#0a1630'][layer],['#9b5b69','#574066','#342b53','#171934'][layer]));
  }
  glow(c,.52*w,.932*H,.38*w,'255,172,111',.48,.2);
  for(let i=0;i<w*.38;i++){
    const x=rand()*w,y=H-3-rand()**2*(10+abs(x/w-.66)*45);
    c.fillStyle=rand()<.5?'#ffaf58':'#ffe59f';
    c.fillRect(x,y,rand()*2+.6,rand()+.4);
    if(rand()<.5)glow(c,x,y,4+rand()*9,warm,.52);
  }
  const bridge=w*.33;
  for(let k=0;k<8;k++){
    const r=w*.023,x=bridge+k*(r*2+2);
    c.beginPath();c.arc(x,H,r,PI,tau);c.strokeStyle='#202541';c.lineWidth=4;c.stroke();
    c.fillStyle='#22233e';c.fillRect(x-r-1,H-r-4,r*2+3,4);
    circle(c,x,H-r-5,1.3,'#fff0ba');glow(c,x,H-r-5,8,warm,.8);
  }
  for(let bank=0;bank<2;bank++){
    for(let i=0;i<(small?12:18);i++){
      const a=i/(small?12:18),x=bank?w*(.715+.31*a):w*(.32-.34*a);
      const scale=(.36+a*.64)*max(.78,min(w/705,H/272));
      const tower=i===(small?8:(bank?10:11));
      house(c,x,H-5-a*5,scale,tower?(bank?4:3):1+(rand()>.79),true);
    }
    for(let i=0;i<85;i++){
      const a=rand(),x=bank?w*(1-.298*a):w*.35*a;
      const y=H-(1-a)*7;
      circle(c,x,y,2+rand()*6,'#0e1e37');
      if(rand()<.37){glow(c,x,y-7,10,warm,.8);circle(c,x,y-7,rand()*2+.9,'#ffce6d')}
    }
  }
  c.fillStyle='#17263b';c.fillRect(0,H-1,w,2);
  const speckle=c.getImageData(0,0,land.width,land.height);
  for(let n=0;n<speckle.data.length;n+=4){
    const m=(rand()-.5)*8;
    for(let j=0;j<3;j++) speckle.data[n+j]+=m;
  }
  c.putImageData(speckle,0,0);
  lanterns=Array.from({length:small?16:30},()=>[rand()*w,rand()*H,.3+rand()**3*.93,rand()*tau]);
  lanterns.push([w*.085,H*.293,1.18,2],[w*.93,H*.61,1.22,5],[w*.213,H*.92,.93,3]);
  glints=Array.from({length:Math.min(1350,w*1.65)},()=>[rand()*w,rand()**1.4,rand(),rand()*tau]);
}
const colors=['255,173,54','255,54,102','54,201,255','176,102,255','66,246,182','255,236,166'];
const halos=colors.map(rgb=>{
  const dot=document.createElement('canvas');dot.width=dot.height=48;
  const c=dot.getContext('2d'),g=c.createRadialGradient(24,24,0,24,24,24);
  for(const [a,b] of [[0,1],[.08,.97],[.16,.64],[.34,.27],[.67,.054],[1,0]])g.addColorStop(a,'rgba('+rgb+','+b+')');
  c.fillStyle=g;c.fillRect(0,0,48,48);return dot;
});
function light(x,y,r,k,a){
  if(a<=.01||r<=0)return;
  ctx.globalAlpha=min(1,a);ctx.drawImage(halos[k],x-r,y-r,2*r,2*r);
}
function streak(x,y,X,Y,color,width,alpha){
  ctx.globalAlpha=clamp(alpha);ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(X,Y);
  ctx.strokeStyle=color;ctx.lineWidth=width;ctx.stroke();
}
function burst(x,y,r,k,age=-.72,kind=0,user=false){
  const duration=kind===1?2.75:2.1,n=Math.ceil((small?111:164)*(kind===2?.79:1));
  const rays=[];
  for(let i=0;i<n;i++){
    const a=i*2.39996323+rand()*.07, z=kind===2?.19*sin(a*2):2*(i+.5)/n-1;
    const filling=i%6===0, m=(filling?.5:.84+rand()*.22)*sqrt(1-z*z);
    const hue=filling?5:i%10===1?(k===0?5:0):k;
    rays.push([cos(a)*m,sin(a)*m,z,(.67+rand()*.42)*duration,hue,rand()*tau,.5+rand()*.65]);
  }
  const s={x,y,r,k,kind,at:t-age,duration,rays,user,origin:clamp(x*.61+.1+rand()*.2),bend:rand()-.5,heard:age>0};
  if(shells.length>=13)shells.shift();
  shells.push(s);
  if(user&&!paused)noise('rise');
  return s;
}
function comet(u,x,y,sx,bend,k=0){
  const path=q=>[mix(sx,x,q)+sin(q*PI)*bend,y+(H-y)*(1-q)*(1-q*.56)];
  let [xx,yy]=path(u);
  for(let j=1;j<=24;j++){
    const v=u-j*.019;
    if(v<0)break;
    const [a,b]=path(v),fade=1-j/25;
    streak(xx,yy,a,b,'#ffb74e',1.45*fade+.12,fade*fade);
    light(a+sin(j*319+u*52)*j*.32,b,3.8*fade,0,fade*.9);
    xx=a;yy=b;
  }
  const [rx,ry]=path(u);
  light(rx,ry,20,k,.75);light(rx,ry,8,5,1);
  ctx.globalAlpha=1;circle(ctx,rx,ry,1.35,'#ffffef');
  light(sx,H,31,0,1-u);
}
function drawShell(s){
  const f=t-s.at,x=s.x*w,y=s.y*H;
  if(f<0){
    if(f>=-.72)comet(1+f/.72,x,y,s.origin*w,s.bend*w*.14,s.k);
    if(s.user){
      ctx.globalAlpha=clamp(-f)*.9;ctx.strokeStyle='#ffdc8c';ctx.lineWidth=1.1;
      ctx.beginPath();ctx.arc(x,y,5-f*22,0,tau);ctx.stroke();
      light(x,y,6,0,.7);ctx.globalAlpha=1;
    }
    return;
  }
  if(!s.heard){s.heard=true;noise('bang',s.user?1:.64)}
  const radius=s.r*min(w,H*2.09);
  const flash=exp(-f*6.2), time=f/s.duration;
  const area=clamp(1-time);
  const air=1-exp(-f*2.47), gravity=s.kind===1?.169:.117;
  const glowSize=radius*(.65+1.11*air);
  ctx.globalAlpha=1;
  glow(ctx,x,y+f*f*radius*.06,glowSize,colors[s.k],clamp(.33*area+flash*.59));
  light(x,y,radius*.7,5,flash);light(x,y,radius*.23,0,exp(-f*2.4));
  const trail=s.kind===1?.673:.406;
  const sx=px*radius*.056,sy=py*radius*.04;
  const drag=1-exp(-2.47*max(0,f-trail)),mid=1-exp(-2.47*max(0,f-trail*.4));
  const g0=gravity*max(0,f-trail)**2,gm=gravity*max(0,f-trail*.4)**2,g1=gravity*f*f;
  for(const [dx,dy,z,life,k,seed,weight] of s.rays){
    if(f>=life)continue;
    const fade=clamp((life-f)*1.65),a=fade*(.71+.29*cos(seed+f*10)**2);
    const near=1/(1-z*air*.21);
    const X=radius*dx+sx*z,Y=radius*dy+sy*z;
    const cx=x+X*air*near,cy=y+(Y*air+radius*g1)*near;
    const old=1/(1-z*drag*.21),half=1/(1-z*mid*.21);
    const ax=x+X*drag*old,ay=y+(Y*drag+radius*g0)*old;
    const bx=x+X*mid*half,by=y+(Y*mid+radius*gm)*half;
    const rgb='rgb('+colors[k]+')',size=near*weight*unit;
    if(f>.038){
      ctx.globalAlpha=a*.54;ctx.strokeStyle=rgb;ctx.lineWidth=.88*size+.15;
      ctx.beginPath();ctx.moveTo(ax,ay);
      ctx.quadraticCurveTo(2*bx-(ax+cx)*.5,2*by-(ay+cy)*.5,cx,cy);ctx.stroke();
      streak(mix(cx,bx,.51),mix(cy,by,.51),cx,cy,rgb,1.05*size+.13,a*.42);
      if(s.kind===1||seed<2.6){
        const n=(seed+t*3)%1;
        const tx=mix(cx,ax,n)+sin(t*12+seed)*2.1,ty=mix(cy,ay,n)+n*3;
        light(tx,ty,size*2.9,5,a*.77);
      }
    }
    light(cx,cy,size*(s.kind===2?8.2:7.6),k,a);
    ctx.globalAlpha=a;ctx.fillStyle=k===5?'#fffbd9':'#ffe6c7';
    const core=(.65+size*.7)*(.68+.32*sin(seed+t*9));
    ctx.fillRect(cx-core*.5,cy-core*.5,core,core);
    if(seed>5.95)star(ctx,cx,cy,size*4.8,a*cos(seed*16+t*9)**4);
  }
  ctx.globalAlpha=1;
}
function launch(x,y){
  x=max(.055,min(.945,x));y=max(.1,min(.907,y));
  const near=shells.find(s=>t>s.at&&t-s.at<1.6&&Math.hypot((s.x-x)*w,(s.y-y)*H)<s.r*w*.65);
  const k=Math.floor(rand()*colors.length);
  burst(x,y,small?.231:.169,k,paused?.62:-.72,Math.floor(rand()*3),true);
  if(near){
    for(const d of [-1,1])burst(x+d*.072,y-.071,.079,(k+5)%6,paused?.47:0,2);
  }
  if(paused){shells=shells.slice(-6);noise('bang',.8)}
  update();
}
function show(){
  const positions=small?
    [[.14,.28,.158],[.84,.71,.18],[.88,.275,.16],[.21,.74,.15],[.4,.258,.1],[.69,.325,.096]]:
    [[.143,.357,.14],[.871,.57,.137],[.855,.29,.145],[.149,.612,.123],[.36,.71,.084],[.641,.71,.085]];
  const [x,y,r]=positions[sequence%positions.length];
  const k=[1,0,2,3,5,4,0,1,3,2,4,0][sequence%12];
  burst(x+(rand()-.5)*.045,y+(rand()-.5)*.07,r*(.99+.12*rand()),k,-.72,[0,1,0,2,0,1][sequence%6]);
  sequence++;
  next=t+(small?.76:.668)+rand()*.28;
}
function finale(){
  
  for(let i=0;i<6;i++){
    const d=i%2?1:-1,n=i>>1;
    const offset=small?[.349,.332,.223]:[.36,.326,.244];
    const level=small?[.31,.768,.28]:[.34,.73,.239];
    burst(.5+d*offset[n],level[n],[.156,.098,.077][n]*(small?1.12:1),[0,0,1,2,3,4][i],-.31*n,n);
  }
  next=t+2;
}
function opening(){
  shells.length=0;
  
  burst(small?.17:.135,small?.32:.352,small?.199:.147,1,.68,0);
  burst(small?.837:.857,small?.35:.371,small?.212:.149,2,.83,1);
  burst(small?.8:.804,small?.763:.723,small?.134:.081,0,.48,0);
  burst(small?.198:.194,small?.729:.663,small?.13:.085,0,.84,1);
  burst(.48,.757,small?.093:.071,0,-.38,1);
  next=t+.15;sequence=0;
}
function particles(digit,width,height){
  const mask=document.createElement('canvas'),mc=mask.getContext('2d',{willReadFrequently:true});
  mask.width=232;mask.height=310;
  mc.font='bold 320px "Times New Roman",serif';mc.textAlign='center';mc.fillText(digit,116,261);
  const data=mc.getImageData(0,0,232,310).data;
  let left=232,right=0,top=310,bottom=0;
  for(let i=3;i<data.length;i+=4)if(data[i]>128){
    const x=(i>>2)%232,y=Math.floor(i/928);
    left=min(left,x);right=max(right,x);top=min(top,y);bottom=max(bottom,y);
  }
  const dots=[],gap=max(1.4,2.04*unit,height/88);
  for(let v=-7;v<=height+7;v+=gap)for(let u=-7;u<=width+7;u+=gap){
    const a=u+(rand()-.5)*gap*1.12,b=v+(rand()-.5)*gap*1.12;
    const x=Math.round(left+a*(right-left)/width),y=Math.round(top+b*(bottom-top)/height);
    if(x<0||y<0||x>=232||y>=310||data[(y*232+x)*4+3]<100||rand()<.1)continue;
    const diffuse=rand()<.20;
    const jitter=diffuse?12:1;
    dots.push([a-width/2+(rand()-.5)*jitter,b-height/2+(rand()-.5)*jitter,rand()*tau,rand()-.5,.48+rand()*.88,rand(),diffuse]);
  }
  return dots;
}
function typeLayout(){
  const total=min(w*(small?.83:w<h?.70:.554),h*(phase==='waiting'?.668:.813)),dw=total*.224,dh=dw*1.366;
  center=h*(phase==='waiting'?(small?.353:.33):phase==='countdown'?(small?.427:.418):(small?.416:.392));
  const gap=(total-dw*4)/3;
  numbers=[...'2027'].map((digit,i)=>({x:w*.5+(i-1.5)*(dw+gap),dots:particles(digit,dw,dh),dw,dh}));
  if(phase==='countdown'){
    ringSize=min(w*.405,h*(small?.195:.215));
    const height=ringSize*.925;
    q('#count').style.top=(center+ringSize*.678)+'px';
    digits=Array.from({length:10},(_,i)=>{
      const dw=height*(i===1?.54:.692);
      return {dw,dh:height,dots:particles(String(i),dw,height)};
    });
  }
}
function drawNumber({x,dots,dw,dh},age,countdown=false){
  if(age<0)return;
  const rise=clamp(age/(countdown?.135:1.04)),arrive=1-(1-rise)**3;
  const intensity=countdown?1:.955;
  const drift=sin(t*.72)*.43;
  ctx.globalAlpha=1;
  glow(ctx,x,center,dh*.88,warm,.13*arrive*intensity);
  for(const [u,v,a,z,size,r,diffuse] of dots){
    const target=1+z*.072*(1-arrive);
    const launchX=cos(a)*dw*(.23+size*.81),launchY=sin(a)*dh*(.17+size*.31);
    const ease=arrive+(1-arrive)*sin(PI*rise)*r*.62;
    const flutter=(diffuse?1.6:.55)*unit;
    const X=x+mix(launchX,u,ease)*target+z*px*4+flutter*cos(a+t*1.32)+drift;
    const Y=center+mix(launchY,v,ease)*target+z*py*3+flutter*sin(a+t*1.14)+drift;
    const bright=.4+.6*sin(3.21*t+a*5)**2;
    const strength=bright*intensity*(diffuse?.66:.99);
    const diameter=unit*size;
    if(rise<.92&&r<.28)streak(X,Y,X-launchX*(1-rise)*.22,Y-launchY*(1-rise)*.22,'#ffb742',.65,clamp((1-rise)*2)*.49);
    light(X,Y,diameter*(r<.25?6:3.98),v>0||r<.68?0:5,strength*.87);
    ctx.globalAlpha=clamp(strength*1.21);
    ctx.fillStyle=r>.39?(v>0?'#ffe89a':'#fffbdc'):'#ffad29';
    const core=diameter*(diffuse?.79:1.14);
    ctx.fillRect(X-core*.5,Y-core*.5,core,core);
    if(r>.971)star(ctx,X,Y,unit*(2.9+size*5.2),sin(a+t*3.3)**4);
  }
  ctx.globalAlpha=1;
}
function river(){
  const c=ctx,D=h-H;
  c.globalCompositeOperation='source-over';c.globalAlpha=1;
  water.drawImage(canvas,0,0,canvas.width,H*dpr,0,0,w,H);
  c.fillStyle='#061128';c.fillRect(0,H,w,D);
  for(let i=0;i<D;i+=1.3){
    const z=i/D,x=(sin(i*1.43+t*1.9)+cos(i*3.6-t)+sin(.74*i+t*1.31))*(1.9+z*7.9);
    const y=H-(.87*H)*z+sin(i*1.37+t*1.4)*(3+z*10);
    c.globalAlpha=.83-z*.4;
    c.drawImage(reflection,0,max(0,min(H-4,y)),w,3,x-16,H+i,w+32,1.75);
  }
  c.globalAlpha=1;
  c.fillStyle=gradient(c,0,H,0,h,'#10173526','#060c22b0','#040a1bbd','#040817ef');
  c.fillRect(0,H,w,D);
  for(const [x,f,len,a] of glints){
    const shine=cos(57*x/w)+sin(14*x/w+f);
    c.globalAlpha=(.15+.18*(1-f)+.14*sin(a+t*1.4))*(.5+len*.5)*(1-.66*f);
    c.fillStyle=shine>1-f*.22?'#ffb569':'#5666a4';
    c.fillRect(x+3*sin(a+t),H+D*f,1+len*(3+f*21),.55+f*.9);
  }
  c.globalAlpha=1;
}

function waitingSky(){
  for(const [x0,y0,r,a] of lanterns){
    const y=H-((H-y0+t*5*r)%(H+54)),x=x0+sin(t*.57+a)*10;
    if(y<90&&(x<260||x>w-180))continue;
    if(abs(x-w/2)<min(w*.37,h*.38)&&y<h*.63&&y>h*.096)continue;
    ctx.save();ctx.translate(x,y);ctx.scale(r*unit,r*unit);ctx.rotate(sin(t+x)*.1);
    glow(ctx,0,1,25,warm,.45);
    poly(ctx,[[-4,-6],[0,-7],[4,-6],[4.4,-3],[3,5],[-3,5]],gradient(ctx,0,-7,0,5,'#ff6638','#ffa632','#fff6b8'));
    poly(ctx,[[-4,-6],[-1,-5],[-1.2,5],[-3,5]],'#d7482240');
    circle(ctx,0,4,.85,'#fffde4');ctx.restore();
  }
  for(const offset of [0,5]){
    const f=(t+offset)%11;
    if(f>1.8)continue;
    const x=(offset?.85:.35)*w-f*w*.21,y=H*(.04+f*.23);
    const a=sin(PI*f/1.8);
    ctx.globalAlpha=a*.74;
    poly(ctx,[[x,y],[x+w*.128,y-H*.14]],null,gradient(ctx,x,y,x+w*.128,y-H*.14,'#ffe29c','#ffe29c00'),1.1);
    light(x,y,11,0,a);star(ctx,x,y,4,a);ctx.globalAlpha=1;
  }
}
function drawCountdown(seconds,ms){
  const progress=1-(ms%1000)/1000;
  const radius=ringSize,age=paused||seconds>10?1:progress;
  ctx.globalAlpha=.35;ctx.strokeStyle='#ffcf80';ctx.lineWidth=1;
  ctx.beginPath();ctx.arc(w/2,center,radius,0,tau);ctx.stroke();
  for(let i=0;i<60;i++){
    const a=tau*i/60,x=w/2+sin(a)*radius,y=center-cos(a)*radius;
    light(x,y,unit*(i%5?4.7:8),i%5?0:5,i<seconds?.93:.25);
  }
  const arc=tau*(ms/60000);
  light(w/2+sin(arc)*radius,center-cos(arc)*radius,21*unit,5,1);
  ctx.globalAlpha=1;
  const str=String(seconds);
  for(let i=0;i<str.length;i++){
    const g=digits[Number(str[i])];
    g.x=w/2+(i-(str.length-1)/2)*g.dh*.811;
    drawNumber(g,age,true);
  }
  if(ms<740&&!paused){
    numbers.forEach(({x},i)=>comet(1-ms/740,x,center,w*(.44+i*.04),(i-1.5)*w*.035,0));
  }
}
function render(seconds,ms){
  if(phase==='party'&&!paused&&t>=next)show();
  ctx.globalCompositeOperation='source-over';ctx.globalAlpha=1;
  ctx.drawImage(land,0,0,w,h);
  ctx.save();ctx.beginPath();ctx.rect(0,0,w,H);ctx.clip();
  for(const [x,y,r,a] of stars)if(r>.92)star(ctx,x,y,3.8,.46+sin(a*25+t*1.66)*.42);
  if(phase==='waiting')waitingSky();
  ctx.globalCompositeOperation='lighter';
  shells=shells.filter(s=>t-s.at<s.duration*1.11);
  for(const s of shells)drawShell(s);
  if(phase==='countdown')drawCountdown(seconds,ms);
  else{
    const age=phase==='party'&&!paused?-ms/1000:10;
    numbers.forEach((g,i)=>drawNumber(g,age-.049*i));
    if(age<.51)for(const {x} of numbers)light(x,center,unit*84,5,.79*exp(-age*8));
  }
  ctx.restore();river();
}

// The first downbeat after the spoken introduction must land at midnight.
const downbeat=27.290;
const audioFile=path=>fetch(path).then(r=>r.ok?r.arrayBuffer():null).catch(()=>null);
const voiceFile=audioFile('happy-new-year.wav'),songFile=audioFile('giao-thua.mp3');
let audio,master,grain,voice,greeting,audible=false,lastWish=-Infinity;
let song,source,sourceStart=0;
function stopSong(){
  if(!source)return;
  source.onended=null;
  source.stop();
  source=null;
}
function syncSong(ms){
  if(!audible||!song||audio.state!=='running'||document.hidden)return;
  const until=ms/1000-downbeat;
  // Browsers can throttle the audio clock after a long silent wait.
  if(until>(paused?1.35:.35)||until<=-song.duration)return;
  // Map the wall clock to the audio currently reaching the speakers.
  const stamp=audio.getOutputTimestamp?.();
  const now=audio.currentTime;
  const heard=stamp?.performanceTime>0
    ?stamp.contextTime+(performance.now()-stamp.performanceTime)/1000
    :now-(audio.outputLatency||0)-(audio.baseLatency||0);
  const start=min(now,heard)+until;
  if(source&&abs(start-sourceStart)<.08)return;
  stopSong();
  const when=max(start,now+.018),skip=when-start;
  if(skip>=song.duration)return;
  greeting?.stop();
  sourceStart=start;
  const gain=audio.createGain();
  gain.gain.setValueAtTime(0,when);
  gain.gain.linearRampToValueAtTime(1.9,when+.035);
  gain.gain.setTargetAtTime(0,max(when+.035,start+song.duration-.55),.14);
  source=audio.createBufferSource();
  source.buffer=song;
  source.connect(gain).connect(master);
  source.onended=()=>{
    source=null;
    if(phase==='party')sayHappyNewYear();
  };
  source.start(when,skip);
}
function noise(type,amount=1){
  if(!audible||!audio||audio.state!=='running'||document.hidden)return;
  const pulse=(time,duration,hz,level,filter)=>{
    const source=audio.createBufferSource(),eq=audio.createBiquadFilter(),gain=audio.createGain();
    source.buffer=grain;
    eq.type=filter;eq.frequency.value=hz;eq.Q.value=.8;
    if(type==='rise')eq.frequency.exponentialRampToValueAtTime(1900,time+duration);
    gain.gain.setValueAtTime(.0001,time);
    gain.gain.exponentialRampToValueAtTime(level*amount,time+min(.022,duration*.08));
    gain.gain.exponentialRampToValueAtTime(.0001,time+duration);
    source.connect(eq).connect(gain).connect(master);
    source.start(time,Math.random()*.42,duration);
  };
  const now=audio.currentTime;
  if(source&&now>=sourceStart)amount*=type==='tick' ? .08 : .18;
  if(now-lastWish<1.6)amount*=.31;
  if(type==='rise')pulse(now,.69,740,.126,'bandpass');
  if(type==='tick')pulse(now,.16,591,.68,'lowpass');
  if(type==='bang'){
    pulse(now+.043,1.58,145,1.1,'lowpass');
    pulse(now+.097,1.2,270,.51,'lowpass');
    pulse(now+.035,.27,1550,.24,'lowpass');
    for(let j=0;j<9;j++)pulse(now+.24+Math.random()*.82,.067+Math.random()*.12,2800,.058,'highpass');
  }
}

async function sayHappyNewYear(){
  if(!audible||document.hidden||audio.state!=='running')return;
  lastWish=audio.currentTime;
  const clip=await voice;
  if(!audible||document.hidden||phase!=='party')return;
  if(clip){
    greeting=audio.createBufferSource();
    greeting.buffer=clip;greeting.connect(master);greeting.start(audio.currentTime+.065);
  }else if('speechSynthesis' in window){
    const words=new SpeechSynthesisUtterance('Happy New Year!');
    words.lang='en-US';words.pitch=1.1;
    speechSynthesis.speak(words);
  }
}
async function toggleSound(){
  try{
    if(!audio){
      audio=new (window.AudioContext||window.webkitAudioContext)();
      grain=audio.createBuffer(1,Math.ceil(audio.sampleRate*2.15),audio.sampleRate);
      const data=grain.getChannelData(0);
      for(let i=0;i<data.length;i++)data[i]=Math.random()*2-1;
      master=audio.createGain();master.gain.value=0;master.connect(audio.destination);
      voice=voiceFile.then(data=>data&&audio.decodeAudioData(data)).catch(()=>null);
      songFile.then(data=>data&&audio.decodeAudioData(data)).then(buffer=>{
        song=buffer;
        if(!song)throw Error('Missing MP3');
        update();
      }).catch(()=>toast('Không tải được nhạc. Hãy tải lại trang để thử lại.'));
    }
    if(!audible)await audio.resume();
    audible=!audible;
    master.gain.setTargetAtTime(audible?.76:0,audio.currentTime,.017);
    sound.setAttribute('aria-pressed',String(audible));
    q('#sound span').textContent=audible?'Tắt âm thanh':'Bật âm thanh';
    if(audible){
      update();
      if(phase==='party'&&!demo&&Date.now()+offset-midnight>33000)sayHappyNewYear();
      else if(!source)noise('tick');
      if(phase==='waiting')toast('Nhạc sẽ tự phát khi còn 27 giây');
    }else{
      stopSong();
      if(greeting)greeting.stop();
      window.speechSynthesis?.cancel();
    }
  }catch{toast('Không thể bật âm thanh. Hãy thử chạm lại.')}
}

// One fixed instant for every viewer, including viewers outside Vietnam.
const midnight=Date.parse('2027-01-01T00:00:00+07:00');
const vietnam=new Intl.DateTimeFormat('vi-VN',{
  timeZone:'Asia/Ho_Chi_Minh',hourCycle:'h23',hour:'2-digit',minute:'2-digit',second:'2-digit'
});
const pad=n=>String(n).padStart(2,'0');
let phase='',demo=null,changedDemo=false,offset=0,displayed=-1,clockSecond=-1;
let refreshTimer,toastTimer,lock,wasAwake=false,lastSync=-Infinity;
function toast(text){
  q('#toast').textContent=text;
  clearTimeout(toastTimer);
  toastTimer=setTimeout(()=>q('#toast').textContent='',3800);
}
async function syncTime(){
  if(!location.protocol.startsWith('http')||document.hidden||performance.now()-lastSync<30000)return;
  // Do not jump the clock during the live countdown after an earlier sync.
  if(Number.isFinite(lastSync)&&Math.abs(midnight-Date.now()-offset)<65000)return;
  lastSync=performance.now();
  try{
    const before=Date.now();
    const res=await fetch('./?clock='+before,{method:'HEAD',cache:'no-store',signal:AbortSignal.timeout(3800)});
    const after=Date.now(),stamp=Date.parse(res.headers.get('Date'));
    if(!res.ok||!Number.isFinite(stamp)||Number(res.headers.get('Age'))>1||after-before>2200)return;
    const skew=stamp+500-(before+after)/2;
    offset=abs(skew)>1100?skew:0;
    update();
  }catch{
    // Local time keeps running when the network or HTTP clock is unavailable.
  }
}
async function keepScreenOn(on){
  if(!navigator.wakeLock||wasAwake===on)return;
  wasAwake=on;
  try{
    if(on)lock=await navigator.wakeLock.request('screen');
    if(!wasAwake&&lock){await lock.release();lock=null}
  }catch{lock=null}
}
function switchScene(name,ms){
  if(changedDemo!==!!demo||name==='waiting'){
    stopSong();
    greeting?.stop();
  }
  phase=name;changedDemo=!!demo;displayed=-1;
  frame.dataset.phase=phase;
  frame.dataset.mode=demo?'preview':'live';
  const waiting=phase==='waiting',counting=phase==='countdown';
  q('#title').textContent=waiting?'Cùng đón năm mới':counting?'Tạm biệt 2026':'Chúc mừng năm mới';
  q('h1 b').textContent=counting?'':'2027';
  q('.timer').hidden=!waiting;
  q('#count').hidden=!counting;
  preview.hidden=counting&&!demo;
  q('#preview span').textContent=demo?'Kết thúc':waiting?'Xem thử':'Xem lại';
  q('#preview path').setAttribute('d',demo?'M6 6 18 18M6 18 18 6':'M6 4a1 1 0 0 1 1.5-.86l13 8a1 1 0 0 1 0 1.72l-13 8A1 1 0 0 1 6 20Z');
  message.textContent=demo?(counting?'Xem thử · Đếm ngược 5 giây':'Xem thử · Chạm lên trời để bắn pháo hoa'):
    waiting?'Pháo hoa lúc 00:00 · 01.01.2027':counting?'Phút cuối cùng của năm 2026':'Chạm vào bầu trời để bắn pháo hoa';
  q('#announce').textContent=counting?(demo?'Xem thử đếm ngược':'Bắt đầu đếm ngược một phút'):waiting?'Cùng đón năm mới 2027':'Chúc mừng năm mới 2027!';
  typeLayout();shells.length=0;
  if(phase==='party'){
    if(paused||ms < -1800)opening();else finale();
    if(!song&&ms > -3200)sayHappyNewYear();
    if(paused)noise('bang');
  }
}
function update(){
  if(!w||document.hidden)return;
  const now=Date.now()+offset,left=midnight-now,perf=performance.now();
  if(demo&&((demo.before&&left<=60000)||perf>=demo.at+36000))demo=null;
  const ms=demo?demo.at-perf:left;
  const name=ms<=0?'party':ms<=60000?'countdown':'waiting';
  const seconds=max(0,Math.ceil(ms/1000));
  if(clockSecond!==Math.floor(now/1000)){
    clockSecond=Math.floor(now/1000);
    q('#clock').textContent=vietnam.format(now);
    keepScreenOn(left<=60000&&left>-36000);
  }
  if(name!==phase||changedDemo!==!!demo)switchScene(name,ms);
  syncSong(ms-(performance.now()-perf));
  if(displayed!==seconds){
    displayed=seconds;
    if(phase==='waiting'){
      q('#hours').textContent=pad(Math.floor(seconds/3600));
      q('#minutes').textContent=pad(Math.floor(seconds/60)%60);
      q('#seconds').textContent=pad(seconds%60);
    }else if(phase==='countdown'){
      q('#count span').textContent=seconds+' ';
      if(seconds===30)noise('tick',.62);
      if(seconds<=10){noise('tick');q('#announce').textContent=String(seconds)}
    }
  }
  render(seconds,ms);
  if(paused){
    clearTimeout(refreshTimer);
    refreshTimer=setTimeout(update,max(20,1005-(now%1000)));
  }
}
function resize(){
  w=frame.clientWidth;h=frame.clientHeight;
  if(!w||!h)return;
  H=Math.round(h*.711);small=w<=640&&h>w;
  unit=max(.71,min(1.7,w/737,h/442));
  dpr=min(window.devicePixelRatio||1,2.25,1920/w,2100/h);
  canvas.width=land.width=Math.ceil(w*dpr);canvas.height=land.height=Math.ceil(h*dpr);
  reflection.width=w;reflection.height=H;
  for(const c of [ctx,scene])c.setTransform(dpr,0,0,dpr,0,0);
  ctx.lineCap='round';paintLandscape();typeLayout();update();play();
}
function tick(now){
  raf=0;
  if(paused||document.hidden)return;
  const fps=phase==='waiting'&&!shells.length?20:30;
  if(now-last>=1000/fps-2){
    t+=min(.33,(now-last)/1000);last=now;
    update();
  }
  raf=requestAnimationFrame(tick);
}
function play(){
  if(!raf&&!paused&&!document.hidden){
    last=performance.now();raf=requestAnimationFrame(tick);
  }
}
function setPaused(value){
  paused=value;
  clearTimeout(refreshTimer);
  motion.title=paused?'Tiếp tục hiệu ứng':'Tạm dừng hiệu ứng';
  motion.setAttribute('aria-label',motion.title);
  q('#motion path').setAttribute('d',paused?'M7 5 18 12 7 19Z':'M8 5v14m8-14v14');
  update();play();
}
preview.addEventListener('click',()=>{
  const left=midnight-Date.now()-offset;
  if(demo)demo=null;
  else if(left>60000||left<=0)demo={before:left>0,at:performance.now()+5000};
  update();
});
sky.addEventListener('click',ev=>{
  const rect=sky.getBoundingClientRect();
  let x=(ev.clientX-rect.left)/rect.width,y=(ev.clientY-rect.top)/H;
  if(!ev.detail){x=.12+rand()*.76;y=.2+rand()*.5}
  if(y>=1)y=.26+rand()*.43;
  launch(x,y);
});
sky.addEventListener('pointermove',ev=>{
  if(paused||ev.pointerType==='touch')return;
  px=ev.clientX/w-.5;py=ev.clientY/h-.5;
});
sky.addEventListener('pointerleave',()=>{px=py=0});
q('#share').addEventListener('click',async()=>{
  const url=location.origin+location.pathname;
  if(location.protocol==='file:'){toast('Hãy mở trang trực tuyến để chia sẻ.');return}
  try{
    if(navigator.share){await navigator.share({title:document.title,url});return}
    await navigator.clipboard.writeText(url);
    toast('Đã sao chép liên kết');
  }catch(err){if(err.name!=='AbortError')toast(url)}
});
motion.addEventListener('click',()=>setPaused(!paused));
sound.addEventListener('click',toggleSound);
reduced.addEventListener('change',()=>setPaused(reduced.matches));
document.addEventListener('visibilitychange',()=>{
  if(audio&&audible)master.gain.setTargetAtTime(document.hidden?0:.76,audio.currentTime,.025);
  if(document.hidden){stopSong();keepScreenOn(false);return}
  if(audible&&audio.state!=='running')audio.resume().then(update).catch(()=>toast('Chạm nút âm thanh để nghe nhạc.'));
  clockSecond=-1;update();play();syncTime();
});
window.addEventListener('pageshow',()=>{update();play();syncTime()});
resize();
new ResizeObserver(resize).observe(frame);
setPaused(paused);
syncTime();
setInterval(syncTime,5*60*1000);
