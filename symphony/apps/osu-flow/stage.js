// Orbit Pulse. The score animates the targets and cursor even in silence;
// only measured music (or the explicit, labelled browser preview) moves the sky.
(() => {
  'use strict';
  const PI=Math.PI,TAU=2*PI,one=(x)=>Math.max(0,Math.min(1,Number.isFinite(x)?x:0)),mix=(a,b,t)=>a+(b-a)*t;
  const lerp=(a,b,t)=>a+(b-a)*t,pal=['#ff68b5','#74efff','#ab93ff','#ffd38a'],pale=['#ffe3f3','#dbfdff','#eee7ff','#fff1cf'],deep=['#7e305f','#205a78','#473981','#705545'];
  const cv=(w,h)=>{const a=document.createElement('canvas');a.width=w;a.height=h;return a};
  const grad=(c,x0,y0,x1,y1,stops)=>{const g=c.createLinearGradient(x0,y0,x1,y1);for(const [n,col] of stops)g.addColorStop(n,col);return g};
  function radial(c,x,y,a,b,st){const g=c.createRadialGradient(x,y,a,x,y,b);for(const [n,col] of st)g.addColorStop(n,col);return g}
  const line=(c,x,y,X,Y,col,w)=>{c.beginPath();c.moveTo(x,y);c.lineTo(X,Y);c.strokeStyle=col;c.lineWidth=w;c.stroke()};
  function arc(c,x,y,r,a,b,col,w){if(r<.3)return;c.beginPath();c.arc(x,y,r,a,b);c.strokeStyle=col;c.lineWidth=w;c.stroke()}
  function ellipse(c,x,y,rx,ry,a,b,col,w,rot=0){if(rx<.3||ry<.3)return;c.beginPath();c.ellipse(x,y,rx,ry,rot,a,b);c.strokeStyle=col;c.lineWidth=w;c.stroke()}
  function circle(c,x,y,r,color){if(r<.15)return;c.fillStyle=color;c.beginPath();c.arc(x,y,r,0,TAU);c.fill()}
  function star(c,x,y,r){c.moveTo(x,y-r);c.lineTo(x+r*.22,y-r*.22);c.lineTo(x+r*.84,y);c.lineTo(x+r*.21,y+r*.20);c.lineTo(x,y+r);c.lineTo(x-r*.21,y+r*.20);c.lineTo(x-r*.84,y);c.lineTo(x-r*.22,y-r*.22);c.closePath()}
  // Four polished glass lenses, rendered once. The bubble skin, eccentric
  // specular line and caustic under the glass are separate from its number.
  const atlas=pal.map((col,i)=>{const a=cv(280,280),c=a.getContext('2d'),x=140,y=137;
    const inner=['#872965','#086f91','#5134a0','#9a5d28'][i],shade=['#471b4a','#133a65','#2d245c','#533439'][i];
    circle(c,x+1,y+7,122,'#080c1a');circle(c,x,y+3,121,grad(c,31,22,234,246,[[0,'#fff5fe'],[.17,col],[.38,deep[i]],[.60,'#0c1023'],[.84,col],[1,'#f1ffff']]));
    circle(c,x,y,111,grad(c,x-63,y-102,x+63,y+108,[[0,pale[i]],[.09,col],[.24,inner],[.53,shade],[.74,'#171a35'],[.91,inner],[1,col]]));
    c.save();c.beginPath();c.arc(x,y,109,0,TAU);c.clip();
    c.fillStyle=radial(c,x-41,y-48,0,156,[[0,col+'99'],[.44,col+'43'],[.81,col+'09'],[1,col+'00']]);c.fillRect(20,18,245,239);
    c.fillStyle=grad(c,82,31,150,166,[[0,'#ffffff6d'],[.49,'#e5e8ff26'],[1,'#c5dafa00']]);
    c.beginPath();c.moveTo(17,81);c.bezierCurveTo(61,23,152,30,229,41);c.bezierCurveTo(208,84,135,88,99,108);c.quadraticCurveTo(37,138,6,157);c.closePath();c.fill();
    ellipse(c,x+13,y+53,91,41,.09*PI,.88*PI,col+'bc',5,-.24);
    ellipse(c,x+17,y+52,94,45,.20*PI,.74*PI,pale[i]+'a0',1.5,-.24);
    c.restore();
    arc(c,x,y,112,PI*1.02,PI*1.62,'#fffcffed',3.8);arc(c,x,y,117,PI*.04,PI*.37,col,5);
    ellipse(c,x-39,y-67,42,9,PI*1.13,TAU,'#fff9ffda',2.7,-.39);
    circle(c,x-74,y-53,4.2,'#ffffffb5');arc(c,x,y,99,PI*1.6,PI*1.99,pale[i]+'94',1.5);
    return a});
  const glows=['#ff4a9f','#27caff','#9256ff','#ffbd68'].map(col=>{const a=cv(96,96),c=a.getContext('2d');c.fillStyle=radial(c,48,48,0,48,[[0,col+'d5'],[.20,col+'a6'],[.49,col+'4c'],[1,col+'00']]);c.fillRect(0,0,96,96);return a});
  const still=cv(1,1),marks=new Float32Array(32*4),cometRail=new Float32Array(54*5);
  const sky={x:0,y:0,z:1,glow:0,time:-1,write:-1,transform:'',light:'',element:null};
  let g=null;
  function bloom(c,i,x,y,rx,ry,alpha){if(alpha<.01||rx<1||ry<1)return;c.globalAlpha=one(alpha);c.drawImage(glows[i],x-rx,y-ry,rx*2,ry*2);c.globalAlpha=1}
  function resize(w,h,dpr=1){
    const W=Math.max(1,w),H=Math.max(1,h),pw=Math.min(W*.93,H*1.48),ph=Math.min(H*.92,W*1.51),cx=W*.5,cy=H*.50;
    g={w:W,h:H,cx,cy,pw,ph,min:Math.min(pw,ph),ox:(W-pw)*.5,oy:(H-ph)*.5};
    const D=Math.min(1.28,Math.max(.7,dpr||1));still.width=Math.max(1,Math.round(W*D));still.height=Math.max(1,Math.round(H*D));
    const c=still.getContext('2d');c.setTransform(still.width/W,0,0,still.height/H,0,0);
    // The nebula artwork supplies the sky. This vignette and distant dust are
    // deliberately irregular; nothing in the field is a static circular meter.
    const seed=n=>{const v=Math.sin(n*91.71+6.42)*42421.97;return v-Math.floor(v)};
    c.fillStyle=grad(c,0,0,W,H,[[0,'#12204f23'],[.32,'#05122724'],[.64,'#070a1f36'],[1,'#1c103228']]);c.fillRect(0,0,W,H);
    for(let i=0;i<96;i++){const x=W*seed(i+1),y=H*seed(i+198),r=(i%13===0?1.22:.64);
      circle(c,x,y,r,i%8===0?'#c3ceeb84':'#b2bce05e');if(i%22===0){line(c,x-r*3,y,x+r*3,y,'#a6c9fc57',.7);line(c,x,y-r*4,x,y+r*4,'#e0e8ff5b',.7);}}
    for(let i=0;i<32;i++){const j=i*4;marks[j]=seed(i+102);marks[j+1]=seed(i+214);marks[j+2]=seed(i+368);marks[j+3]=seed(i+554);}
  }
  const sx=x=>g.ox+x*g.pw,sy=y=>g.oy+y*g.ph,rad=r=>g.min*(r||.055);
  const screenAt=(x,y)=>g?{x:sx(x),y:sy(y)}:null;
  function pointAt(x,y){if(!g)return null;const X=(x-g.ox)/g.pw,Y=(y-g.oy)/g.ph;return X>=0&&X<=1&&Y>=0&&Y<=1?{x:X,y:Y}:null}
  function distanceAt(a,b){return g?Math.hypot((a.x-b.x)*g.pw,(a.y-b.y)*g.ph)/g.min:Infinity}
  function atmosphere(c,s,v){
    const t=s.time||0,dt=sky.time<0?1/60:Math.min(.075,Math.max(0,t-sky.time));
    sky.time=t;
    // The photograph is a composited, overscanned layer; normalize against the
    // shorter side so landscape and portrait share the same comfortable travel.
    // Quiet input converges to neutral, not a fabricated periodic camera beat.
    const B=one(v.bass),M=one(v.mid),H=one(v.high),kick=one(v.pulse),high=one(v.highPulse),D=v.bands?.length===40?v.bands:null;
    const shift=Math.min(19,g.min*.022),tilt=D?(one(D[13])+one(D[16])-one(D[22])-one(D[26]))*.5:0,px=s.cursor?.x??.5;
    const toX=s.reduce?0:shift*(.62*M*Math.sin(t*.52)+.16*M*tilt+.27*kick*(px-.5)*2);
    const toY=s.reduce?0:shift*(.37*M*Math.cos(t*.41)-.66*kick-.14*B);
    const toZ=s.reduce?1:1+.019*B+.034*kick,toGlow=s.reduce?0:.077*H+.12*high;
    const ease=(old,value,hz)=>mix(old,value,1-Math.exp(-dt*hz));
    if(s.reduce){sky.x=sky.y=sky.glow=0;sky.z=1;}
    else{sky.x=ease(sky.x,toX,8+kick*22);sky.y=ease(sky.y,toY,8+kick*24);
      sky.z=ease(sky.z,toZ,toZ>sky.z?32:6);sky.glow=ease(sky.glow,toGlow,toGlow>sky.glow?34:7);}
    if(!sky.element)sky.element=document.getElementById?.('osStage');
    if(sky.element?.style?.setProperty&&(sky.write<0||t-sky.write>=1/30||t<sky.write)){
      const x=Math.abs(sky.x)<.10?0:Math.round(sky.x*5)/5,y=Math.abs(sky.y)<.10?0:Math.round(sky.y*5)/5;
      const z=sky.z<1.00035?'1':sky.z.toFixed(4),tr='translate3d('+x+'px,'+y+'px,0) scale('+z+')',li=sky.glow<.004?'0':sky.glow.toFixed(2);
      if(tr!==sky.transform){sky.element.style.setProperty('--os-sky-transform',tr);sky.transform=tr;}
      if(li!==sky.light){sky.element.style.setProperty('--os-sky-glow',li);sky.light=li;}
      sky.write=t;}
    // A separate handful of near stars gives depth against the moving sky.
    // There are no edge meters, bands, or traces along either side.
    for(let i=0;i<(s.reduce?9:23);i++){const j=i*4,z=marks[j+2],dep=.21+.61*z,x=g.w*marks[j]+sky.x*dep,y=g.h*marks[j+1]+sky.y*dep;
      const sparkle=D?one(D[26+i%14]):H,r=.7+.9*z+.39*sparkle;c.globalAlpha=.20+.25*z+.20*H;
      if(z>.78){c.fillStyle='#e8f1fd';c.beginPath();star(c,x,y,r*(1.55+high*.97));c.fill();}
      else circle(c,x,y,r,'#c7d1eb');}
    c.globalAlpha=1;
  }
  function activeSet(list){
    const a=[];let ax=-1;for(let i=0;i<list.length;i++){const e=list[i];if(e.alpha<.018)continue;if(e.active&&ax<0)ax=i;
      if(!e.hit||e.active)a.push(i);}
    if(ax>=0&&(a.length===0||a[0]!==ax)){const n=a.indexOf(ax);if(n>=0)a.splice(n,1);a.unshift(ax)}
    return a.slice(0,4);
  }
  function clipTrack(c,pts,until=1){const n=pts.length,lim=(n-1)*one(until);if(n<2||lim<=0)return false;c.beginPath();c.moveTo(sx(pts[0].x),sy(pts[0].y));const k=Math.floor(lim);
    for(let j=1;j<=k;j++)c.lineTo(sx(pts[j].x),sy(pts[j].y));if(k<n-1)c.lineTo(sx(mix(pts[k].x,pts[k+1].x,lim-k)),sy(mix(pts[k].y,pts[k+1].y,lim-k)));return true}
  function spine(c,e,rank,v,soft){
    if(e.type==='circle'||!e.points||e.points.length<2)return;
    const pts=e.points,k=e.color&3,selected=rank===0,raw=one(e.alpha),alpha=selected?raw:rank===1?Math.min(.62,Math.sqrt(raw)*.78):Math.min(.26,Math.sqrt(raw)*.40);
    const lineW=rad(e.r)*(e.type==='spinner'?.54:1.10);if(alpha<.02)return;const a=e.active?one(e.progress):0,pa=pts[0],pz=pts[pts.length-1];
    const material=grad(c,sx(pa.x),sy(pa.y),sx(pz.x)+1,sy(pz.y)+1,[[0,deep[k]],[.18,pal[k]],[.55,deep[k]],[.79,pal[k]],[1,pale[k]]]);
    if(!clipTrack(c,pts))return;c.strokeStyle=pal[k];c.lineWidth=lineW*1.55;c.globalAlpha=alpha*(.12+.14*one(v.mid));c.stroke();
    c.save();c.translate(0,lineW*.10);clipTrack(c,pts);c.strokeStyle='#050921';c.lineWidth=lineW*1.10;c.globalAlpha=alpha*.94;c.stroke();c.restore();
    clipTrack(c,pts);c.globalAlpha=alpha;c.strokeStyle=material;c.lineWidth=lineW*1.05;c.stroke();
    c.strokeStyle='#222244';c.lineWidth=lineW*.82;c.globalAlpha=alpha*.90;c.stroke();
    c.strokeStyle=pal[k];c.lineWidth=lineW*.53;c.globalAlpha=alpha*.46;c.stroke();
    c.strokeStyle=pale[k];c.lineWidth=lineW*.13;c.globalAlpha=alpha*.53;c.stroke();
    c.save();c.translate(-lineW*.08,-lineW*.15);clipTrack(c,pts);c.strokeStyle=pale[k];c.lineWidth=Math.max(1,lineW*.045);c.globalAlpha=alpha*.79;c.stroke();c.restore();
    if(a>.01&&clipTrack(c,pts,a)){c.globalAlpha=alpha*.68;c.strokeStyle=pal[k];c.lineWidth=lineW*.66;c.stroke();c.globalAlpha=alpha*.91;c.strokeStyle=pale[k];c.lineWidth=Math.max(1,lineW*.12);c.stroke();}
    const count=e.type==='spinner'?7:5;
    for(let j=1;j<count;j++){const f=j/count;if(f<a+.04)continue;const z=Math.min(pts.length-2,Math.floor((pts.length-1)*f)),P=pts[z],Q=pts[z+1],
      X=sx(P.x),Y=sy(P.y),A=Math.atan2(sy(Q.y)-Y,sx(Q.x)-X),dx=Math.cos(A),dy=Math.sin(A),size=Math.max(2.4,lineW*.13);
      c.beginPath();c.moveTo(X-dx*size-dy*size,Y-dy*size+dx*size);c.lineTo(X+dx*size*.28,Y+dy*size*.28);c.lineTo(X-dx*size+dy*size,Y-dy*size-dx*size);
      c.globalAlpha=alpha*.70;c.strokeStyle=pale[k];c.lineWidth=1.05;c.stroke();}
    const last=pts[pts.length-1],X=sx(last.x),Y=sy(last.y);c.globalAlpha=alpha*.84;circle(c,X,Y,lineW*.43,'#15182f');arc(c,X,Y,lineW*.43,0,TAU,pal[k],1.4);circle(c,X,Y,lineW*.11,pale[k]);c.globalAlpha=1;
  }
  function connections(c,s,ids,v,soft){
    for(let j=0;j<ids.length-1;j++){
      const a=s.targets[ids[j]],b=s.targets[ids[j+1]],end=a.points?.length?a.points[a.points.length-1]:a;
      const x=sx(end.x),y=sy(end.y),X=sx(b.x),Y=sy(b.y),dx=X-x,dy=Y-y,dist=Math.max(1,Math.hypot(dx,dy)),ux=dx/dist,uy=dy/dist;
      const aa=rad(a.r)*1.24,bb=rad(b.r)*1.31;if(dist<aa+bb+8)continue;
      const x0=x+ux*aa,y0=y+uy*aa,x1=X-ux*bb,y1=Y-uy*bb,bend=Math.min(g.min*.074,dist*.10)*(j%2?1:-1)*(1+soft*.54*one(v.mid));
      c.beginPath();c.moveTo(x0,y0);c.quadraticCurveTo((x0+x1)*.5-uy*bend,(y0+y1)*.5+ux*bend,x1,y1);c.strokeStyle=j===0?'#c3c4e4':'#7b84aa';c.lineWidth=j===0?1.3:.8;
      c.setLineDash([1.8,6.2]);c.lineDashOffset=-(s.flow||0)*5;c.globalAlpha=(j===0?.60:.26)*Math.min(one(a.alpha)+.2,one(b.alpha)+.2);c.stroke();c.setLineDash([]);c.globalAlpha=1;
    }
  }
  // Original rounded display digits: identical bold silhouettes on Android,
  // Safari and the offline preview, without downloading a display font.
  function numeral(c,n,x,y,size){
    c.save();c.translate(x,y);c.scale(size,size);c.lineCap='round';c.lineJoin='round';c.beginPath();
    switch(n){
    case 1:c.moveTo(-.27,-.25);c.lineTo(.02,-.49);c.lineTo(.13,-.49);c.lineTo(.13,.47);c.moveTo(-.22,.47);c.lineTo(.34,.47);break;
    case 2:c.moveTo(-.35,-.24);c.bezierCurveTo(-.30,-.61,.32,-.62,.36,-.26);c.bezierCurveTo(.39,-.07,.24,.05,.05,.19);c.lineTo(-.32,.47);c.lineTo(.37,.47);break;
    case 3:c.moveTo(-.31,-.36);c.bezierCurveTo(-.16,-.55,.30,-.59,.32,-.30);c.bezierCurveTo(.34,-.10,.15,-.025,-.04,-.015);c.bezierCurveTo(.20,-.028,.37,.06,.36,.27);c.bezierCurveTo(.33,.54,-.09,.57,-.34,.37);break;
    case 4:c.moveTo(.17,-.49);c.lineTo(-.36,.16);c.lineTo(.38,.16);c.moveTo(.18,-.49);c.lineTo(.18,.47);break;
    case 5:c.moveTo(.32,-.48);c.lineTo(-.25,-.48);c.lineTo(-.31,-.03);c.bezierCurveTo(-.04,-.13,.33,-.14,.35,.18);c.bezierCurveTo(.39,.50,-.07,.62,-.33,.35);break;
    default:c.moveTo(.26,-.43);c.bezierCurveTo(-.08,-.61,-.36,-.26,-.34,.17);c.bezierCurveTo(-.34,.58,.32,.61,.35,.24);c.bezierCurveTo(.39,-.10,-.12,-.21,-.31,.14);break;
    }
    c.strokeStyle='#182a44';c.lineWidth=.205;c.stroke();c.strokeStyle='#fffeff';c.lineWidth=.127;c.stroke();c.restore();
  }
  function disk(c,e,rank,v,soft){
    const k=e.color&3,x=sx(e.x),y=sy(e.y),a=one(e.approach),spec=e.active&&e.type!=='circle',lead=rank===0;
    const raw=one(e.alpha),alpha=lead?Math.min(1,raw*1.08):rank===1?Math.min(.59,Math.sqrt(raw)*.80):Math.min(.31,Math.sqrt(raw)*.47),R=rad(e.r)*(lead?1.27:1.12);
    if(alpha<.01)return;
    if(spec&&e.type==='spinner'&&e.hit){const X=x,Y=y,ang=one(e.progress)*TAU;
      c.globalAlpha=alpha*.70;ellipse(c,X,Y,R*1.08,R*1.08,ang-.73*PI,ang+.49*PI,pal[k],2.5);line(c,X,Y,X+Math.cos(ang)*R*.83,Y+Math.sin(ang)*R*.83,pale[k],1.8);
      circle(c,X,Y,R*.11,pal[k]);c.globalAlpha=1;}
    if(spec&&e.active&&one(e.progress)>.08){c.globalAlpha=alpha*.69;arc(c,x,y,R*.47,0,TAU,pal[k],1.3);circle(c,x,y,R*.115,pale[k]);c.globalAlpha=1;return;}
    const ctl=1+(1-a)*(lead?.77:.57),spread=R*ctl,pulse=one(v.pulse);
    bloom(c,k,x,y,R*(lead?2.21:1.68),R*(lead?2.21:1.68),alpha*((lead?.66:.27)+.15*pulse));
    const D=R*(280/121);c.globalAlpha=alpha;c.drawImage(atlas[k],x-D/2,y-D/2,D,D);
    c.globalAlpha=alpha*(lead?1:.87);numeral(c,e.number||1,x,y,R*(lead?1.08:.98));
    if(!e.hit){c.globalAlpha=alpha*(lead?.23:.14);arc(c,x,y,spread,0,TAU,pal[k],Math.max(2.7,R*.13));c.globalAlpha=alpha*(lead?.99:.66);arc(c,x,y,spread,0,TAU,pal[k],Math.max(1.30,R*.039));c.globalAlpha=alpha*(lead?.94:.60);
      const spin=(e.id%7)*.29+a*.60;arc(c,x,y,spread,spin-1.48,spin-1.03,pale[k],R*.071);
      if(lead){arc(c,x,y,spread,spin+1.53,spin+1.77,pale[k],R*.058);const co=Math.cos(spin-1.03),sn=Math.sin(spin-1.03);circle(c,x+co*spread,y+sn*spread,Math.max(1.1,R*.049),pale[k]);}}
    c.globalAlpha=1;
  }
  function comet(c,s,v,soft){
    const cur=s.cursor;if(!cur)return;const pts=s.trail||[],n=pts.length,X=sx(cur.x),Y=sy(cur.y),k=cur.color&3,L=g.min,hot=one(cur.power),M=one(v.mid),H=one(v.high),kick=one(v.pulse),stretch=one(cur.stretch??kick),A=cometRail;
    let contact=0;const fx=s.hitFx||[];for(let j=fx.length-1;j>=0;j--){const e=fx[j];if(e.age>.25)break;
      if(e.kind!=='accent'&&e.grade!=='Miss'){contact=one(1-e.age/.25)*(.68+.32*one(e.power));break;}}
    const count=Math.min(49,n+1),start=Math.max(0,n+1-count);
    if(count>1){
      for(let i=0;i<count;i++){const j=start+i,p=j<n?pts[j]:cur,p0=pts[Math.max(0,j-1)]||cur,p1=pts[j+1]||cur;
        const xx=sx(p.x),yy=sy(p.y),dx=sx(p1.x)-sx(p0.x),dy=sy(p1.y)-sy(p0.y),dd=Math.hypot(dx,dy)||1,wx=-dy/dd,wy=dx/dd,t=i/(count-1),u=1-Math.abs((t-.77)/.82);
        const wig=L*soft*.018*M*Math.sin(PI*t)*Math.sin(7*t+s.time*3.7),width=L*(.0014+.0105*Math.max(0,u)**1.6)*(.80+.45*hot+.22*stretch+.34*contact);
        const z=i*5;A[z]=xx;A[z+1]=yy;A[z+2]=wx;A[z+3]=wy;A[z+4]=width;if(i>0&&i<count-1){A[z]+=wx*wig;A[z+1]+=wy*wig;}}
      const iz=(count-1)*5,fill=grad(c,A[0],A[1],A[iz]+.2,A[iz+1]+.2,[[0,pal[k]+'00'],[.28,pal[k]+'70'],[.66,pal[k]+'ed'],[.86,pale[k]],[1,'#fff5d5']]);
      c.beginPath();for(let i=0;i<count;i++){const z=i*5,x=A[z]+A[z+2]*A[z+4],y=A[z+1]+A[z+3]*A[z+4];i?c.lineTo(x,y):c.moveTo(x,y);}
      for(let i=count-1;i>=0;i--){const z=i*5;c.lineTo(A[z]-A[z+2]*A[z+4],A[z+1]-A[z+3]*A[z+4]);}c.closePath();c.fillStyle=fill;c.globalAlpha=.90;c.fill();
      for(let q=0;q<2;q++){c.beginPath();for(let i=0;i<count;i++){const z=i*5,f=q?-.85:.21,x=A[z]+A[z+2]*A[z+4]*f,y=A[z+1]+A[z+3]*A[z+4]*f;i?c.lineTo(x,y):c.moveTo(x,y);}
        c.strokeStyle=q?pal[k]:'#ffedd1';c.globalAlpha=q?.50:.78;c.lineWidth=Math.max(.9,L*(q?.0018:.0028));c.stroke();}
      for(let i=1;i<count-1;i+=3){const z=i*5,f=i/(count-1),off=(1-f)*L*(.009+.024*H)*(i%2?1:-1);
        c.globalAlpha=(.17+.42*H)*f;circle(c,A[z]+A[z+2]*off,A[z+1]+A[z+3]*off,Math.max(.8,L*.0025*f),pale[k]);}}
    bloom(c,k,X,Y,L*(.063+.034*hot+.04*contact),L*(.063+.032*hot+.02*contact),.63+.20*hot);bloom(c,3,X,Y,L*(.047+.026*contact),L*(.047+.015*contact),.88);
    const a=Number.isFinite(cur.angle)?cur.angle:0,r=L*(.0155+.0045*hot);c.save();c.translate(X,Y);c.rotate(a);
    c.globalAlpha=.91;c.fillStyle=pal[k];c.beginPath();c.moveTo(-r*(3+.94*stretch),0);c.quadraticCurveTo(-r,-1.19*r,r*.20,-r*.68);c.quadraticCurveTo(r*1.10,-r*.29,r,0);c.quadraticCurveTo(r*.57,r*.75,-r*.28,r*.76);c.closePath();c.fill();
    c.globalAlpha=1;c.fillStyle='#ffefd5';c.beginPath();c.moveTo(-r*1.72,0);c.quadraticCurveTo(0,-r*.76,r*.66,0);c.quadraticCurveTo(.10*r,r*.62,-r*1.72,0);c.fill();circle(c,.12*r,0,r*.43,'#fffdf2');
    c.globalAlpha=.72;arc(c,.09*r,0,r*(1.08+.15*kick),PI*1.42,2.26*PI,'#fff4cf',1.0+hot);
    if(H>.20){const d=r*(1.5+.45*H);c.beginPath();star(c,0,-d,1.1+2.2*H);c.fillStyle='#dffbff';c.fill();}c.restore();c.globalAlpha=1;
  }
  function quaver(c,x,y,r,angle,col,alpha){
    c.save();c.translate(x,y);c.rotate(angle);c.globalAlpha=one(alpha);c.fillStyle=col;c.beginPath();
    c.ellipse(-.25*r,.69*r,.66*r,.40*r,-.44,0,TAU);c.fill();c.lineWidth=Math.max(1,r*.19);c.strokeStyle=col;c.beginPath();
    c.moveTo(r*.27,r*.58);c.lineTo(r*.27,-1.12*r);c.bezierCurveTo(r*.42,-.76*r,r*.99,-.75*r,.88*r,-.14*r);c.stroke();c.restore();
  }
  function shock(c,x,y,r,k,amp,progress,facing,tone,soft){
    // A single curved leading front, with a broad colored body under it.
    // Its minor irregularity reads as liquid, not concentric interface rings.
    if(amp<.015)return;
    const steps=30;function curve(start,end,part){
      c.beginPath();for(let j=0;j<=steps;j++){const a=mix(start,end,j/steps);
        const rad=r*(1+.037*soft*Math.sin(3*a+facing+progress*2.6)+.017*soft*Math.cos(a*5-facing));
        const X=x+Math.cos(a)*rad,Y=y+Math.sin(a)*rad*(.79+.11*progress);j?c.lineTo(X,Y):c.moveTo(X,Y);}
      c.strokeStyle=part;c.stroke();}
    c.globalAlpha=amp*.25;c.lineWidth=Math.max(3,g.min*(.013+.009*(1-progress)));curve(facing+.08,facing+TAU-.20,pal[k]);
    c.globalAlpha=amp*.91;c.lineWidth=Math.max(1.3,g.min*(.0023+.002*(1-progress)));curve(facing+.15,facing+TAU-.42,tone);
    c.globalAlpha=amp*.84;c.lineWidth=Math.max(1.3,g.min*.0034);curve(facing+2.5,facing+3.28,'#fff6dc');
  }
  function impact(c,s,v,soft){
    const list=s.hitFx||[],L=g.min,detail=v.bands?.length===40?v.bands:null;
    let contacts=0,seen=0,strongBody=false;const B=one(v.bass),M=one(v.mid),H=one(v.high);
    for(let i=list.length-1;i>=0;i--){
      const e=list[i],age=e.age,t=one(age/Math.max(.01,e.life)),end=1-t,p=one(e.power),acc=e.kind==='accent',tone=e.band==='bass'?0:e.band==='mid'?1:2,k=e.color&3,x=sx(e.x),y=sy(e.y);
      if(end<.035||e.grade==='Miss')continue;
      if(acc){const bit=1<<tone;if(seen&bit)continue;seen|=bit;}
      else if(contacts++>=2)continue;
      const main=!acc||tone===0,orient=(e.id*1.827+t*.36)%TAU,ink=acc&&tone===0?'#ffe2a5':pale[k],growth=1-end*end,sub=soft<.6;
      if(main&&(!strongBody||!acc)){
        const extent=L*((acc?.24:.14)+p*(acc?.115:.073)+B*(acc?.06:.03));
        const R=(L*.025+extent*growth)*soft,life=end*end*(acc?.79:1);
        shock(c,x,y,R,k,life,t,orient,ink,soft);if(acc)strongBody=true;
      }
      // Warm low-note pressure, flowing mid-note arcs, sharp high-note shards.
      // Source positions come from the *actual* hit records; don't scatter a
      // secondary EQ around the screen or generate a beat when input is quiet.
      const flareTime=acc?.15:.235,f0=one(1-age/flareTime),flare=f0*f0;
      if(flare>.014){const size=L*(acc?(tone===0?.18:.075):.14+.05*p)*soft;
        bloom(c,k,x,y,size,size*(acc&&tone===0?.58:.76),flare*(acc?.72:.96));
        if(!acc||tone===0)bloom(c,3,x,y,size*1.12,size*.20,.86*flare);
      }
      if(acc&&tone===1&&!sub){
        for(const side of [-1,1]){const reach=L*(.063+.080*M+.041*p)*growth*side;
          c.beginPath();c.moveTo(x,y);c.bezierCurveTo(x+.18*reach,y-reach*side*.5,x+reach*.68,y+reach*side*.16,x+reach,y-L*(.049+.063*M)*growth);
          c.strokeStyle=side>0?pal[k]:pale[k];c.globalAlpha=end*.63;c.lineWidth=1.1+2.6*end*p;c.stroke();}
      }
      const n=sub?3:acc?(tone===2?8:tone===1?4:4):7;
      for(let j=0;j<n;j++){
        const f=(j+.5)/n,seed=((j*7+e.id*3)%13)/12,sb=detail?one(detail[(k*7+j*3+e.id)%40]):(tone===0?B:tone===1?M:H);
        const angle=-PI*(.10+.80*f)+.18*(seed-.5),sweep=(j%2?1:-1)*Math.sin(growth*PI)*M*.066;
        const travel=L*(.040+(.11+.056*seed+.045*sb+(!acc?.026:0))*growth)*soft;
        const dx=Math.cos(angle),dy=Math.sin(angle),X=x+(dx+sweep)*travel,Y=y+dy*travel+L*.019*growth*growth;
        const length=L*(.009+.019*seed+.015*sb)*(.50+.5*end)*soft,width=Math.max(1.1,L*(.0025+.0036*p+.0019*sb)*(.6+.4*end));
        c.globalAlpha=end*(acc?.67:.91);c.fillStyle=j%3===1?'#fff3d5':j%2===0?pal[k]:ink;c.beginPath();
        c.moveTo(X+dx*length,Y+dy*length);c.lineTo(X-dy*width,Y+dx*width);
        c.lineTo(X-dx*length*.73,Y-dy*length*.73);c.lineTo(X+dy*width,Y-dx*width);c.closePath();c.fill();
        if(!sub&&j%3===0){c.fillStyle='#fff9ec';c.globalAlpha=end*.88;c.beginPath();star(c,X+dx*length,Y+dy*length,Math.max(1.7,width*1.21));c.fill();}
      }
      if(!sub&&(!acc||tone===2)){
        const n=acc?1:2;for(let j=0;j<n;j++){const dir=(e.id+j)%2?1:-1,step=growth*(.78+.22*j);
          const X=x+dir*L*(.041+.067*step+.030*M)*step,Y=y-L*(.040+(.135+.045*j+.024*H)*step);
          quaver(c,X,Y,Math.max(3.0,L*(.0072+.0045*p+.0018*j))*(.74+.26*end),dir*(.11+.38*step),j?pal[k]:ink,end*(acc?.77:.92));}}
    }
    c.globalAlpha=1;
  }
  function cores(c,s){
    const L=g.min,list=s.hitFx||[];let lastTap=0,usedBass=false;
    for(let i=list.length-1;i>=0;i--){const e=list[i],acc=e.kind==='accent';if(e.age>.28)break;if(e.grade==='Miss')continue;
      if(acc){if(e.band!=='bass'||usedBass)continue;usedBass=true;}else if(lastTap++>0)continue;
      const lifetime=acc?.126:.196,f=one(1-e.age/lifetime);if(f<=0)continue;
      const f2=f*f,soft=s.reduce?.50:1,k=e.color&3,x=sx(e.x),y=sy(e.y),p=one(e.power);
      const radius=Math.max(2.4,L*(.009+.016*p)*f2*soft),wide=L*(acc?.076:.105)*soft;
      bloom(c,k,x,y,wide*(1+.35*f),wide*.68,f2*.87);
      c.save();c.translate(x,y);c.rotate(((e.id%5)-2)*.12);c.globalAlpha=f2*(acc?.69:.89);
      line(c,-wide*1.03,0,wide*.85,0,pale[k],Math.max(1.05,radius*.13));c.fillStyle='#fffaed';c.beginPath();star(c,0,0,radius*1.47);c.fill();
      circle(c,0,0,radius*.42,'#fffef7');c.restore();
    }c.globalAlpha=1;
  }
  function grades(c,s,soft){
    const list=s.hitFx||[],placed=[],L=g.min;
    for(let i=list.length-1;i>=0&&placed.length<2;i--){const e=list[i];if(!e.grade)continue;
      const t=one(e.age/Math.max(.01,e.life));if(t>.90)continue;
      const x=sx(e.x),y=sy(e.y),u=1-(1-t)*(1-t),col=e.grade==='Perfect'?'#ffe09c':e.grade==='Great'?'#c8edff':e.grade==='Good'?'#baf6dd':'#d2a5b4';
      const px=Math.max(14,Math.min(32,L*.043))*(e.grade==='Perfect'?1:.92),w=Math.max(72,px*3.6),dir=(x<g.cx)?1:-1;
      const X=Math.max(w/2+5,Math.min(g.w-w/2-5,x+dir*L*.055*u)),Y=Math.max(px+8,Math.min(g.h-8,y-L*(.065+.087*u)*soft));
      if(placed.some(z=>Math.abs(X-z.x)<w*.78&&Math.abs(Y-z.y)<px*1.35))continue;
      placed.push({x:X,y:Y});c.globalAlpha=one((1-t)/.29)*(e.grade==='Miss'?.86:1);c.font='bold italic '+px.toFixed(1)+'px Arial, sans-serif';c.textAlign='center';c.textBaseline='alphabetic';
      c.lineWidth=Math.max(2,px*.14);c.strokeStyle='#070f26';c.strokeText(e.grade,X,Y,w*1.3);c.fillStyle=col;c.fillText(e.grade,X,Y,w*1.3);
    }c.globalAlpha=1;
  }
  function paint(c,s){
    if(!g)return;const v=s.viz||{},soft=s.reduce?.49:1,ids=activeSet(s.targets||[]);
    c.clearRect(0,0,g.w,g.h);c.save();c.lineJoin='round';c.lineCap='round';c.drawImage(still,0,0,g.w,g.h);
    atmosphere(c,s,v);connections(c,s,ids,v,soft);
    for(let j=ids.length-1;j>=0;j--)spine(c,s.targets[ids[j]],j,v,soft);
    impact(c,s,v,soft);for(let j=ids.length-1;j>=0;j--)disk(c,s.targets[ids[j]],j,v,soft);
    cores(c,s);comet(c,s,v,soft);grades(c,s,soft);c.restore();
  }
  window.OsuFlowStage={resize,paint,pointAt,screenAt,distanceAt,radiusAt:r=>g?rad(r):0};
})();
