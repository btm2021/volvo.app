// The runway is a dark instrument; the two outside ribbons are the visualizer.
// Each 40-bin crest is drawn only from an actual spectrum. On 3-band hosts,
// each wing becomes three broad, measured sails (never 40 invented samples).
(() => {
  'use strict';
  const TAU=Math.PI*2,cap=(v,a=0,b=1)=>Math.max(a,Math.min(b,v)),mix=(a,b,k)=>a+(b-a)*k,PI=Math.PI;
  const make=(w,h)=>{const a=document.createElement('canvas');a.width=w;a.height=h;return a};
  const road=make(1,1);let G=null;
  const sets=[
    ['#4bf0e7','#548dff','#b279ff','#f571ce'],['#7ae9ff','#687dff','#d183f2','#ff80bc'],['#70f4d9','#41acff','#997eff','#e67bea']
  ];
  const dark=['#06567a','#273e93','#50339c','#902e74'];
  const hex=v=>parseInt(v.slice(1),16),channels=v=>[(hex(v)>>16)&255,(hex(v)>>8)&255,hex(v)&255];
  function tint(h,k){const [r,g,b]=channels(h);return 'rgb('+[r,g,b].map(n=>Math.round(k>0?mix(n,255,k):n*(1+k))).join(',')+')'}
  function gradient(c,x0,y0,x1,y1,stops){const g=c.createLinearGradient(x0,y0,x1,y1);for(const s of stops)g.addColorStop(s[0],s[1]);return g}
  function path(c,v){c.beginPath();c.moveTo(v[0],v[1]);for(let i=2;i<v.length;i+=2)c.lineTo(v[i],v[i+1]);c.closePath()}
  function plate(c,v,color){path(c,v);c.fillStyle=color;c.fill()}
  function line(c,x,y,X,Y,col,width=1){c.strokeStyle=col;c.lineWidth=width;c.beginPath();c.moveTo(x,y);c.lineTo(X,Y);c.stroke()}
  function halo(color){const cv=make(128,128),c=cv.getContext('2d');const g=c.createRadialGradient(64,64,0,64,64,64);g.addColorStop(0,color+'d0');g.addColorStop(.22,color+'98');g.addColorStop(.58,color+'38');g.addColorStop(1,color+'00');c.fillStyle=g;c.fillRect(0,0,128,128);return cv}
  const haloes=[halo('#07a9e4'),halo('#5162fc'),halo('#ab43fd'),halo('#f33ba9'),halo('#ffc985')];
  function bloom(c,id,x,y,rx,ry,a){if(a<.01||rx<.5||ry<.5)return;c.globalAlpha=cap(a);c.drawImage(haloes[id],x-rx,y-ry,rx*2,ry*2);c.globalAlpha=1}
  function glass(col,lane){const cv=make(244,92),c=cv.getContext('2d'),shape=[17,6,225,6,237,18,241,67,230,81,13,81,3,68,8,21];
    plate(c,[13,22,231,22,242,63,239,77,228,89,14,89,2,76,1,65],tint(col,-.63));
    plate(c,shape,gradient(c,14,0,207,96,[[0,tint(col,.42)],[.19,col],[.48,tint(col,-.26)],[.74,tint(col,-.48)],[1,tint(col,-.10)]]));
    c.save();path(c,shape);c.clip();plate(c,[-12,13,116,0,69,51,-10,65],'#e1fbff3a');plate(c,[141,-10,173,-10,93,85,73,85],'#d4fbff17');plate(c,[201,-15,219,-13,161,83,147,84],'#e5f5ff10');
    plate(c,[15,61,226,61,237,69,229,78,14,78,5,68],gradient(c,0,60,0,80,[[0,'#17244244'],[.51,tint(col,.14)],[.74,tint(col,.65)],[1,col]]));
    c.strokeStyle='#f1fbffbd';c.lineWidth=1.7;c.beginPath();c.moveTo(9,22);c.lineTo(19,9);c.lineTo(224,9);c.stroke();
    c.strokeStyle='#ffffff6b';c.beginPath();c.moveTo(17,17);c.lineTo(98,17);c.stroke();
    for(let i=0;i<=lane;i++)line(c,27+i*6,51,30+i*6,46,'#edfbffb0',2);c.restore();
    path(c,shape);c.lineWidth=2;c.strokeStyle=tint(col,.58);c.stroke();return cv}
  const skins=sets.map(p=>p.map((col,i)=>glass(col,i)));
  const roady=p=>G.top+G.span*p,half=p=>G.width*.5*mix(G.far,1,p),edge=(lane,p)=>G.cx+half(p)*(lane*.5-1);
  const depth=u=>u*(.47+.53*u),roleBand=(v,k)=>k===0?v.bass:k===1?.45*v.bass+.55*v.mid:k===2?v.mid:v.high;
  const fade=(a,p)=>a*(1-p)*(1-p);
  function resize(w,h,dpr){const ratio=w/h,portrait=ratio<.93,wide=ratio>1.55;
    const width=w*(portrait?.895:wide?.71:.80),cx=w*.5,top=Math.max(8,h*.108),strike=h*(h<290?.76:portrait?.815:.795),depthKey=Math.min(h*(portrait?.135:.151),width*.21),D=Math.min(1.3,dpr);
    G={w,h,width,cx,top,strike,span:Math.max(1,strike-top),depth:depthKey,bottom:strike+depthKey,left:cx-width/2,lane:width/4,far:portrait?.27:.205,lift:0,
      hands:new Float32Array(4),wings:[new Float32Array(40*4),new Float32Array(40*4)],rays:[],lip:[],sway:new Float32Array(4)};
    road.width=Math.max(1,Math.round(w*D));road.height=Math.max(1,Math.round(h*D));const c=road.getContext('2d');c.setTransform(road.width/w,0,0,road.height/h,0,0);
    const L=edge(0,0),R=edge(4,0),l=edge(0,1),r=edge(4,1);
    plate(c,[cx-width*.027,top*.54,cx+width*.027,top*.54,R,top,L,top],gradient(c,0,top*.54,0,top,[[0,'#3c4aa700'],[1,'#17213bcc']]));
    plate(c,[L,top,R,top,r,strike,l,strike],gradient(c,0,top,0,strike,[[0,'#1c1b3bd4'],[.24,'#191b378f'],[.65,'#101b32c4'],[1,'#12182ada']]));
    for(let i=0;i<4;i++){const col=sets[0][i],x0=edge(i,0),x1=edge(i+1,0),X0=edge(i,1),X1=edge(i+1,1);
      plate(c,[x0,top,x1,top,X1,strike,X0,strike],gradient(c,x0,top,X1,strike,[[0,col+'17'],[.43,col+'07'],[.72,col+'17'],[1,col+'25']]));
      G.lip[i]=gradient(c,0,strike,0,G.bottom+8,[[0,'#e3f2ff'],[.075,'#9aaac7'],[.18,'#5e6f91'],[.72,'#75819d'],[.92,'#b1bdd2'],[1,'#7c7994']]);
      G.rays[i]=gradient(c,0,top,0,strike,[[0,col+'00'],[.36,col+'05'],[.71,col+'3c'],[1,col+'ef']]);}
    for(let i=0;i<=4;i++){const x=edge(i,0),X=edge(i,1),col=i<2?'#63ccff':i===2?'#a6acff':'#eb9cfd',outer=(i===0||i===4);
      line(c,x,top,X,strike,col+(outer?'2a':'11'),outer?6:3);line(c,x,top,X,strike,col+(outer?'c0':'69'),outer?1.8:1);}
    for(let i=0;i<2;i++){const sign=i?1:-1;line(c,(i?R:L)+sign*1.8,top,(i?r:l)+sign*7,strike,'#9cabe548',.9)}
  }
  const sideSets=[['#54e6fa','#f584db'],['#73e2fc','#e3a1ff'],['#6df4db','#e08aff']];
  function catmull(c,A,off,stride,n){c.moveTo(A[off],A[off+1]);for(let i=1;i<n-1;i++){const j=i*stride+off,nx=A[j+stride],ny=A[j+stride+1];c.quadraticCurveTo(A[j],A[j+1],(A[j]+nx)*.5,(A[j+1]+ny)*.5)}const j=(n-1)*stride+off;c.lineTo(A[j],A[j+1]);}
  function wing(c,s,v,side,section,soft){const g=G,dir=side?1:-1,A=g.wings[side],colors=sideSets[section],col=colors[side],id=side?3:0,
      ener=cap(v.energy),low=cap(v.bass),mid=cap(v.mid),hi=cap(v.high),hot=Math.max(low,mid,hi),bins=v.bands??s.m.detail?.bands,detail=!!(bins&&bins.length===40),n=detail?40:18;
    // On 3-band frames these are broad continuous acoustic ribbons (three
    // authored curves), not an EQ. Only the 40-bin branch displays 40 fins.
    const t=s.time,motion=soft*(.36+mid*.64),lift=soft*(.12+(side?hi:low)*.88),phase=t*(.85+.08*side)+side*.71;
    for(let j=0;j<n;j++){
      const f=j/(n-1),p=.015+.981*depth(f),y=roady(p),hh=half(p),rim=g.cx+dir*(hh+g.w*(.008+.012*p));
      const possible=Math.max(3,(side?g.w-rim:rim)-g.w*.013),outer=cap(1-p*.20,.55,.99);
      const value=detail?cap(bins[side?j:39-j]):f<.5?mix(side?hi:low,mid,f*2):mix(mid,side?low:hi,(f-.5)*2);
      const swell=mid*.5+Math.max(0,Math.sin(f*6-phase))*mid*.5;
      const mixx=.065+.068*Math.sin(f*4+side)*Math.sin(f*PI)+soft*(.60*value+.18*swell+.09*low);const extension=possible*cap(mixx,.035,.94)*outer;
      const pull=soft*(.075*value+.08*swell+.027*hi)*g.h*(.55+.60*p);
      const k=j*4;A[k]=rim;A[k+1]=y;A[k+2]=rim+dir*extension;
      A[k+3]=y-(.018+.024*Math.sin(f*PI))*g.h-pull+.031*g.h*Math.sin(f*8-phase)*motion*mid;
    }
    bloom(c,id,g.cx+dir*g.w*(.282+.052*mid),g.h*(side?.44:.50),g.w*(.17+.13*mid),g.h*(.17+.11*hot),.12+ener*.53);
    // A lit translucent textile draped beside the road: tonal sheet and a
    // continuous bright selvedge, not 80 postage-stamp bars below the keyboard.
    c.beginPath();catmull(c,A,2,4,n);for(let j=n-1;j>=0;j--){const z=j*4;c.lineTo(A[z],A[z+1])}c.closePath();c.fillStyle=col;c.globalAlpha=.075+ener*.18+mid*.085;c.fill();
    c.beginPath();catmull(c,A,2,4,n);c.strokeStyle=col;c.globalAlpha=.10+hot*.18;c.lineWidth=Math.min(19,4+g.w*.006+lift*6);c.stroke();
    c.globalAlpha=.46+hot*.49;c.lineWidth=1.2+lift*2.8;c.stroke();c.globalAlpha=1;
    if(detail){for(let part=0;part<4;part++){c.beginPath();for(let j=part*10;j<(part+1)*10;j++){const k=j*4,dx=A[k+2]-A[k],dy=A[k+3]-A[k+1];c.moveTo(A[k],A[k+1]);c.lineTo(A[k]+dx*.85,A[k+1]+dy*.95);c.lineTo(A[k+2],A[k+3])}
        c.strokeStyle=part===3?(side?'#ffd5ec':'#c1ffff'):col;c.globalAlpha=.37+hot*.48;c.lineWidth=Math.max(.9,Math.min(3.8,g.w*.0015))*(.72+part*.16);c.stroke();}
      c.globalAlpha=.56+hi*.43;c.fillStyle=side?'#ffceef':'#bbfbff';for(let j=0;j<40;j+=2){const k=j*4,sz=1+j/39+hi*1.2;c.fillRect(A[k+2]-sz*.5,A[k+3]-sz*.5,sz,sz)}
    }else{for(let k=0;k<3;k++){const band=k===0?low:k===1?mid:hi;c.globalAlpha=.10+.43*band;c.strokeStyle=k===1?(side?'#ffacce':'#a2a6ff'):col;c.lineWidth=.8+2.2*band;c.beginPath();
        for(let j=0;j<n;j++){const z=j*4,f=j/(n-1),wave=Math.sin(PI*f)*Math.sin(f*(4+k)-phase+k)*g.h*(.007+.033*band)*soft;
          const frac=.30+.19*k,x=mix(A[z],A[z+2],frac),y=mix(A[z+1],A[z+3],frac)+wave;j?c.lineTo(x,y):c.moveTo(x,y)}c.stroke()}}
    c.globalAlpha=1;
  }
  function canopy(c,s,v,soft,section){const g=G,hot=cap(v.energy),M=cap(v.mid),H=cap(v.high),kick=cap(v.pulse),t=s.time;
    // The source artwork remains visible; a subdued corona frames the origin.
    bloom(c,1,g.cx,g.top+g.h*.03,g.w*(.15+.095*M),g.h*(.105+.12*M),.26+.39*M);
    const yy=g.top+g.h*.017,rx=g.width*(.114+.038*kick*soft),ry=Math.max(4,g.h*(.048+.022*kick*soft));
    for(let k=0;k<2;k++){const a=k?1.14:1;c.beginPath();c.ellipse(g.cx,yy,rx*a,ry*a,0,PI*1.04,PI*1.96);c.strokeStyle=k?'#6975df5f':'#a6beef';c.lineWidth=k?1:1.3;c.globalAlpha=k?.65:.54+.34*hot;c.stroke()}
    c.globalAlpha=1;
    if(M>.01||H>.01){for(let side=0;side<2;side++){const d=side?1:-1,col=sideSets[section][side],x0=g.cx+d*rx*.47,y0=yy;
      for(let k=0;k<2;k++){const endY=g.h*(.26+k*.065)+Math.sin(t*1.15+side+k)*g.h*.042*M*soft,
        ctrlA=g.h*(.08-M*.04),ctrlB=g.h*(.28+.18*M*soft+.045*Math.sin(t*.91+k)*M);
        c.beginPath();c.moveTo(x0,y0+k*4);c.bezierCurveTo(g.cx+d*g.w*.17,ctrlA,g.cx+d*g.w*.24,ctrlB,g.cx+d*g.w*.52,endY);
        c.strokeStyle=col;c.lineWidth=k?1.3:Math.min(11,3+g.h*.009*M);c.globalAlpha=(k?.58:.24)*M;c.stroke();}}
      c.globalAlpha=1;}
    // Low-cost treble cascades: real high levels/attacks supply the entire
    // light. Silent scenes don't spawn a fake spectrum or music particles.
    const spark=cap(H*.82+cap(v.highPulse)*.85);
    if(spark>.018){for(let side=0;side<2;side++){const d=side?1:-1;c.strokeStyle=side?'#ffd9f3':'#dcfcff';c.lineWidth=1;
      c.globalAlpha=soft*(.12+.78*spark);c.beginPath();for(let j=0;j<19;j++){const u=(j*.618033989+t*(.15+.017*(j%4)))%1,k=(j*.414+(side?.27:0))%1,
        x=g.cx+d*g.w*(.145+.34*k+.055*Math.sin(PI*u)),y=g.h*(.025+.71*u),len=(.006+.021*spark)*(1+(j%3)*.35)*g.h;
        c.moveTo(x,y);c.lineTo(x-d*len*.52,y+len);if(j%5===0){c.moveTo(x-2.3,y);c.lineTo(x+2.3,y);c.moveTo(x,y-3);c.lineTo(x,y+3)}}c.stroke();}}
    c.globalAlpha=1;
  }
  function floor(c,s,v,soft){const g=G;c.drawImage(road,0,0,g.w,g.h);
    // Fine road markings move with the autonomous roll even in silence; in
    // comparison the real acoustics lift and illuminate entire lane shafts.
    const phase=(s.flow*.28)%1;for(let k=0;k<7;k++){const p=((k+phase)/7)**1.7,y=roady(p),L=edge(0,p),R=edge(4,p);
      line(c,L,y,R,y,'#b3b5ff1a',.6+p*.6);const dx=4+p*g.lane*.07;line(c,L,y,L+dx,y,'#9acbfc70',.9);line(c,R-dx,y,R,y,'#e6b5ff70',.9)}
    for(let k=0;k<4;k++){const band=v.laneLevels?.[k]??roleBand(v,k),hit=v.laneHit?.[k]??s.keys[k].accent??0,sh=s.keys[k].shine;
      const q=cap(.69*band+.68*hit+sh*.14);if(q<.014)continue;
      const top=Math.max(.002,(1-q)*.46),left=edge(k,top),right=edge(k+1,top),Y=roady(top);
      c.globalAlpha=soft*(.16+.57*q);plate(c,[left,Y,right,Y,edge(k+1,1),g.strike,edge(k,1),g.strike],g.rays[k]);
      if(hit>.04){c.globalAlpha=soft*.46*hit;line(c,left,Y,edge(k,1),g.strike,sets[0][k],1.1+hit*1.9)}c.globalAlpha=1;}
  }
  function shocks(c,s,v,soft){const g=G;
    for(const e of s.ornaments||[]){if(e.kind!==0)continue;const t=cap(e.age/e.life),growth=1-(1-t)*(1-t),env=(1-t)*(.27+.70*e.power)*soft;
      if(env<.015)continue;const x=mix(g.cx,edge(e.lane+.5,1),.34),y=g.strike-g.h*.017,rX=g.w*(.048+growth*.64),rY=g.h*(.016+growth*.275);
      c.beginPath();c.ellipse(x,y,rX,rY,0,0,TAU);c.strokeStyle='#ffcc86';c.lineWidth=3.4+6*(1-t);c.globalAlpha=.15*env;c.stroke();c.lineWidth=1.2+2.9*(1-t);c.strokeStyle='#ffe9b7';c.globalAlpha=env;c.stroke();
      if(t>.10){c.beginPath();c.ellipse(x,y,rX*.83,rY*.81,0,PI*1.01,PI*1.99);c.lineWidth=.9;c.globalAlpha=.41*env;c.stroke()}}
    c.globalAlpha=1;
    const p=cap(v.pulse);if(p>.025)bloom(c,4,g.cx,g.strike,g.width*(.13+.36*p),g.h*(.012+.044*p),p*.55*soft);
  }
  function tile(c,n,s,section,soft){const g=G,k=n.lane,gap=n.at-s.flow;if(gap>s.look+.015)return;
    const u=n.hit?1:cap(1-gap/s.look),p=depth(u),far=half(p)*.5,xc=edge(k+.5,p),y=roady(p),
      ww=far*(.88-.025*(1-p)),hh=Math.min(g.span*.111,Math.max(5,far*.30))*mix(.87,1.04,p),
      elapsed=n.hit?(n.hold?Math.max(0,(s.flow-n.end)/Math.max(.1,s.speed)):s.time-n.hitTime):0;
    const alpha=cap(1-elapsed/.12);if(alpha<.015)return;const col=sets[section][k],band=roleBand(s.viz||s.m,k),impact=cap(n.power||0);
    if(n.hold){const pt=depth(cap(1-(n.end-s.flow)/s.look)),yt=roady(pt),xt=edge(k+.5,pt),tailHalf=half(pt)*.17,headHalf=ww*.41;
      if(y-yt>2){c.globalAlpha=alpha*(n.hit?.81:.59);plate(c,[xt-tailHalf,yt,xt+tailHalf,yt,xc+headHalf,y,xc-headHalf,y],dark[k]);
        c.globalAlpha=alpha*(.52+.20*band);plate(c,[xt-tailHalf*.46,yt,xt+tailHalf*.46,yt,xc+headHalf*.46,y,xc-headHalf*.46,y],col);
        c.globalAlpha=alpha*(.67+.23*band);line(c,xt-tailHalf,yt,xc-headHalf,y,col,Math.max(.8,far*.022));line(c,xt+tailHalf,yt,xc+headHalf,y,col,Math.max(.8,far*.019));
        c.globalAlpha=alpha*.65;const cnt=Math.min(6,Math.floor((y-yt)/Math.max(11,g.h*.055)));for(let j=1;j<=cnt;j++){const q=j/(cnt+1),X=mix(xt,xc,q),Y=mix(yt,y,q),a=mix(tailHalf,headHalf,q)*.22;line(c,X-a,Y+1,X+a,Y-1,'#e8efff',1)}
      }}
    c.globalAlpha=1;
    const shrink=n.hit&&!n.hold?Math.max(.12,alpha):1,ht=hh*shrink,top=y-ht;
    bloom(c,k,xc,y-ht*.18,ww*(.54+.065*impact),ht*.8,(.17+.18*impact+.09*band)*alpha*soft);
    c.globalAlpha=alpha;c.drawImage(skins[section][k],xc-ww*.50,top,ww,ht);
    if(n.hit||impact>.3){c.globalAlpha=alpha*(.40+impact*.5);line(c,xc-ww*.39,y-ht*.15,xc+ww*.39,y-ht*.15,'#fff4c9',Math.max(1,ww*.021));}c.globalAlpha=1;
  }
  function keybed(c,s,v,section,soft){const g=G,pal=sets[section],h=g.depth,lane=g.lane,y=g.strike,kdepth=g.bottom-g.strike;
    // Dark front fascia and pale metallic key caps, not an ivory playfield.
    plate(c,[g.left-lane*.08,y-2,g.left+g.width+lane*.08,y-2,g.left+g.width+lane*.08,g.bottom+h*.14,g.left-lane*.08,g.bottom+h*.14],'#111725');
    for(let k=0;k<4;k++){const a=s.keys[k],x=edge(k,1)+1,ww=lane-2,d=cap(a.press),accent=cap(v.laneHit?.[k]??a.accent??0),sh=cap(a.shine),face=paletteFace[k],
        down=h*.20*d,front=g.bottom+down*.17,top=y+2+down,thick=Math.max(1.6,h*(.12-.083*d)),corner=Math.min(8,ww*.06);
      const side=x+ww;c.globalAlpha=1;plate(c,[x,top+3,side,top+3,side,front+thick-corner*.4,side-corner,front+thick,x+corner,front+thick,x,front+thick-corner*.4],face);
      plate(c,[x+1,top,side-1,top,side-1,front-corner*.43,side-corner,front,x+corner,front,x+1,front-corner*.43],g.lip[k]);
      c.globalAlpha=.27+.39*d+.20*accent;plate(c,[x+2,top+1,side-2,top+1,side-2,front-corner*.43,side-corner,front-1,x+corner,front-1,x+2,front-corner*.43],pal[k]);c.globalAlpha=1;
      line(c,x+2,top+2,side-2,top+2,'#d9e5ff',Math.max(1,h*.020));line(c,x+corner,front-1,side-corner,front-1,pal[k],1.2+.7*accent);
      const y0=top+(front-top)*.72;for(let j=0;j<=k;j++){const xx=x+ww*.50+(j-k/2)*3.9;line(c,xx-1,y0+1.8,xx+1,y0-1.8,d>.2?'#f3ffff':'#384564',1)}
      if(d>.04||sh>.05){const haloX=x+ww*.5;bloom(c,k,haloX,top+2,ww*(.49+.15*sh),Math.max(5,kdepth*(.19+.14*sh)),soft*(.26+.43*sh+.18*accent));
        line(c,x+ww*.08,top+1,side-ww*.08,top+1,d>.45?'#fff3cd':pal[k],Math.max(1.1,1.4+2.8*sh));}
    }
    // C–D and D–E separators act as the keyboard's two short accidentals,
    // not new lanes. The underlying four large hit areas stay unchanged.
    for(let k=1;k<=2;k++){const xx=edge(k,1),ww=lane*.195,low=y+h*(.48-.06*Math.max(s.keys[k-1].press,s.keys[k].press));
      plate(c,[xx-ww*.52,y+1,xx+ww*.52,y+1,xx+ww*.50,low,xx+ww*.37,low+2,xx-ww*.38,low+2,xx-ww*.51,low],'#0a1022');
      plate(c,[xx-ww*.50,y+2,xx+ww*.50,y+2,xx+ww*.37,low-3,xx-ww*.39,low-3],'#263044');line(c,xx-ww*.41,low-3,xx+ww*.37,low-3,'#596780',.85);}
    line(c,g.left,y-2.0,g.left+g.width,y-2,'#9e9fd0',Math.max(1,g.h*.0022));
    for(let k=0;k<4;k++){const hit=cap(s.keys[k].shine),x=edge(k+.5,1),r=lane*(.085+.38*hit);if(hit<.02)continue;
      c.globalAlpha=.44+.55*hit;line(c,x-r,y-2.4,x+r,y-2.4,'#fff2c4',1.2+2.8*hit);c.globalAlpha=1;}
    line(c,g.left,g.bottom+h*.14,g.left+g.width,g.bottom+h*.14,'#768dc557',.9);
  }
  const wordInk={Perfect:'#ffdf9e',Great:'#c7e4ff',Good:'#adf6e0',Miss:'#deacb6'};
  function glint(c,x,y,r){
    c.moveTo(x,y-r);c.lineTo(x+r*.25,y-r*.23);c.lineTo(x+r*.86,y);c.lineTo(x+r*.23,y+r*.21);
    c.lineTo(x,y+r);c.lineTo(x-r*.23,y+r*.21);c.lineTo(x-r*.86,y);c.lineTo(x-r*.25,y-r*.23);c.closePath();
  }
  function quaver(c,x,y,r,lean,col,ink,a){
    c.save();c.translate(x,y);c.rotate(lean);c.globalAlpha=a;
    c.fillStyle=col;c.beginPath();c.ellipse(-r*.17,r*.72,r*.69,r*.43,-.39,0,TAU);c.fill();
    c.strokeStyle=ink;c.lineWidth=Math.max(1.25,r*.22);c.beginPath();c.moveTo(r*.39,r*.61);c.lineTo(r*.39,-r*1.27);
    c.bezierCurveTo(r*.47,-r*.94,r*1.14,-r*.76,r*.91,-r*.21);c.stroke();c.restore();
  }
  function hitEffects(c,s,v,section){
    const list=s.hitFx;if(!list?.length)return;
    const g=G,quiet=s.reduce,soft=quiet?.48:1,n=list.length,first=Math.max(0,n-8),col=sets[section],bins=v.bands?.length===40?v.bands:null;
    c.save();c.lineJoin='round';c.lineCap='round';
    for(let i=first;i<n;i++){
      const e=list[i],k=e.lane,t=cap(e.age/Math.max(.01,e.life)),tail=1-t;
      if(tail<.035||k<0||k>3||e.grade==='Miss')continue;
      const b=cap(e.fft?.[0]??0),m=cap(e.fft?.[1]??0),h=cap(e.fft?.[2]??0),p=cap(e.power??.3);
      const accent=e.kind==='accent',vel=accent?cap(.42+.55*p):cap(.12+.35*p+.20*Math.max(b,m,h)),seq=Number.isFinite(e.id)?e.id:k*7+i;
      const x=edge(k+.5,1),y=g.strike-3,wing=(k===0?1:k===3?-1:seq%2?1:-1);
      const role=e.band==='bass'?0:e.band==='mid'?1:2,ambient=mix(.50,1,vel),sw=soft*g.lane;
      const dist=Math.min(g.h*.24,1.22*g.lane)*soft,air=1-tail*tail,offset=.043*sw*wing;
      // Short contact stamp: bass spreads out, then dissipates; it doesn't
      // replace the large measured kick already moving across the whole runway.
      if(t<.63){const f=t/.63,wh=(.068+f*(.19+.17*b+.06*vel))*sw;
        c.strokeStyle=role===0&&accent?'#ffe9aa':col[k];c.lineWidth=.8+1.6*(1-f)*vel;
        c.globalAlpha=(1-f)*(.40+.55*vel);c.beginPath();c.ellipse(x,y,Math.max(2,wh),Math.max(1,wh*(.21+.11*b)),0,0,TAU);c.stroke();
        if(t<.23)bloom(c,k,x,y,sw*(.22+.24*vel),Math.max(4,sw*(.045+.06*vel)),(1-t/.23)*(.26+.30*vel));
      }
      // Each note is thrown up and away from its own key. Strong measured
      // attacks add a second voice; no input still leaves a small contact.
      const voices=quiet?1:accent?2:1;
      for(let j=0;j<voices;j++){
        const dir=wing*(j?-1:1),local=cap((t-.035*j)/(1-.035*j)),u=1-(1-local)*(1-local);
        const sb=bins?cap(bins[(k*9+j*11+(seq%5+5)%5)%40]):0;
        const dx=sw*(.11+.17*vel+.24*m+.058*sb)*(j?.74:1),dy=dist*(.34+.33*vel+.18*b+.22*h+.11*sb)*(j?.79:1);
        const bend=sw*(.025+.13*m)*dir,atX=a=>x+offset+dir*dx*a+bend*Math.sin(a*PI),atY=a=>y-dy*a;
        const X=atX(u),Y=atY(u),behind=cap(u-(.12+.20*vel)),middle=(u+behind)*.5;
        c.strokeStyle=col[k];c.lineWidth=.9+1.8*vel;c.globalAlpha=tail*ambient*(j?.42:.68);
        c.beginPath();c.moveTo(atX(behind),atY(behind));c.quadraticCurveTo(atX(middle),atY(middle),X,Y);c.stroke();
        const r=Math.max(2.5,Math.min(9.8,sw*(.025+.020*vel+.009*sb)))*(.95+.11*Math.sin(local*PI));
        quaver(c,X,Y,r,-dir*(.17+.30*u),j?'#f4f5ff':col[k],j?col[k]:'#fff7e8',cap(tail*1.75)*(.60+.39*vel));
      }
      if(!quiet&&(h>.09||accent)){
        // Sample actual detail where available; three-band hosts use only
        // measured high level. Identical hits therefore do not draw a fake EQ.
        c.fillStyle=accent&&role===0?'#ffe9be':'#eaf5ff';c.globalAlpha=tail*(.27+.58*h+.12*vel);c.beginPath();
        const count=accent?5:3;
        for(let j=0;j<count;j++){
          const sb=bins?cap(bins[(22+(j*3+k*2+seq%4+4)%18)]):h;
          const direction=j%2?-1:1,f=(j+1)/(count+1),fan=direction*(.11+.31*f+.13*sb)*sw;
          const X=x+fan*air,Y=y-dist*(.11+.21*(1-f)+.24*h+.12*sb)*air;
          glint(c,X,Y,Math.max(1.0,sw*(.011+.012*sb))*(.55+.45*tail));
        }c.fill();
      }
    }
    // At most two recent words, and at most one per lane. The renderer never
    // assigns a grade to a free music accent or guesses another tap's timing.
    let mask=0,words=0;
    for(let i=n-1;i>=0&&words<2;i--){
      const e=list[i],k=e.lane;if(!e.grade||k<0||k>3||(mask&(1<<k)))continue;
      const t=cap(e.age/Math.max(.01,e.life));if(t>.94)continue;
      const ink=wordInk[e.grade];if(!ink)continue;
      mask|=1<<k;words++;const u=1-(1-t)*(1-t),miss=e.grade==='Miss',win=e.grade==='Perfect';
      const swell=quiet?1:(.94+.11*Math.min(t/.11,1)-.05*Math.min(Math.max(t-.11,0)/.30,1));
      const px=Math.max(11,Math.min(34,g.lane*.203,g.h*.046))*(win?1.05:miss?.90:.99)*swell;
      // Only two labels can be visible. Draw their glyphs in the final context,
      // without canvas cache clipping or renderer-specific numeric weight syntax.
      c.font='bold italic '+px.toFixed(1)+'px Arial, sans-serif';c.textAlign='center';c.textBaseline='alphabetic';
      const width=Math.min(g.lane*.95,c.measureText(e.grade).width),X=cap(edge(k+.5,1)+(k<2?1:-1)*g.lane*.045*u,width*.5+4,g.w-width*.5-4);
      const Y=g.strike-Math.max(8,Math.min(g.h*.042,g.lane*.24))-u*Math.min(g.h*.094,g.lane*.62)*soft;
      c.globalAlpha=cap((1-t)/.29)*(miss?.88:1);c.lineJoin='round';c.lineWidth=Math.max(2,px*.14);
      c.strokeStyle='#0b1029';c.fillStyle=ink;c.strokeText(e.grade,X,Y,g.lane*.95);c.fillText(e.grade,X,Y,g.lane*.95);
      c.globalAlpha*=.73;c.strokeStyle=ink;c.lineWidth=Math.max(.7,px*.038);c.beginPath();
      c.moveTo(X-width*.29,Y+px*.14);c.quadraticCurveTo(X+width*.01,Y+px*.16,X+width*.28,Y+px*.065);c.stroke();
    }
    c.restore();
  }
  const paletteFace=['#34788d','#3d548b','#645187','#854d79'];
  function paint(c,s){if(!G)return;const g=G,m=s.m||{},v=s.viz||{bass:m.bass||0,mid:m.mid||0,high:m.high||0,energy:m.energy||0,
      pulse:s.pulse||m.pulse||0,midPulse:m.midAttack||0,highPulse:m.shimmer||m.highAttack||0,bands:m.detail?.bands||null};
    const soft=s.reduce?.52:1,section=Math.floor(Math.max(0,s.flow)/22.2)%sets.length;
    g.lift=-(g.h*.011*cap(v.pulse)+g.h*.0035*cap(v.bass))*soft;c.clearRect(0,0,g.w,g.h);c.lineJoin='round';c.lineCap='round';
    canopy(c,s,v,soft,section);wing(c,s,v,0,section,soft);wing(c,s,v,1,section,soft);
    c.save();c.translate(0,g.lift);floor(c,s,v,soft);shocks(c,s,v,soft);
    c.save();path(c,[edge(0,0)-2,g.top-2,edge(4,0)+2,g.top-2,edge(4,1)+2,g.strike+2,edge(0,1)-2,g.strike+2]);c.clip();
    for(let i=s.notes.length-1;i>=0;i--)tile(c,s.notes[i],s,section,soft);c.restore();keybed(c,s,v,section,soft);
    for(const mot of s.motes||[]){const f=cap(mot.age/mot.life);if(f>=1)continue;const x=edge(mot.lane+.5,1)+g.lane*(mot.x+.91*mot.drift*f*soft),y=g.strike-3-Math.sin(f*PI*.72)*mot.height*g.h*.13*soft,r=Math.min(3.6,Math.max(1.0,g.lane*.022))*(1-.65*f);
      c.globalAlpha=(1-f)*cap(mot.opacity);plate(c,[x-r,y,x,y-r*1.7,x+r,y,x,y+r*1.7],sets[section][mot.lane]);}
    c.globalAlpha=1;hitEffects(c,s,v,section);c.restore();
  }
  function laneAt(x,y){if(!G)return -1;const Y=y-G.lift;if(Y<G.top-4||Y>G.bottom+Math.max(5,G.depth*.15))return -1;
    const p=cap((Y-G.top)/G.span),k=(x-G.cx)/(2*half(p))+.5;return k>=0&&k<1?Math.floor(k*4):-1}
  window.PianoFlowStage={resize,paint,laneAt};
})();
