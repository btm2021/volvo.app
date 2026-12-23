// A self-playing glasshouse piano. The ornamental roll moves without a
// soundtrack; measured sound colours the light, voices and accents directly.
(() => {
  'use strict';
  const TAU=Math.PI*2,cap=(x,a,b)=>Math.max(a,Math.min(b,x)),mix=(a,b,t)=>a+(b-a)*t;
  const bed=document.createElement('canvas'),ink=['#d59b87','#e7bc94','#f5ce92','#e4d59d','#a8d6b3','#92d3cf','#aabfdb'],
    blackAfter=[0,1,3,4,5],pearl=['#e9d8b6','#eddcbe','#f4e5c8','#efe0bd','#eaddbd','#e6d9b9','#e6d6b9'];
  const seq=[[0,4,2,5,1,4,3,6],[2,5,3,6,1,3,5,4],[3,6,4,2,0,3,5,2],[1,3,4,6,2,3,5,0]],
    offsets=[0,.54,1.14,1.94,2.68,3.13,3.9,4.49],phraseLen=5.35,look=4.05;
  const depression=new Float32Array(12),holdUntil=new Float32Array(12),shine=new Float32Array(12);
  let keys=[],notes=[],sparks=[],time=0,beat=.55,next=0,glow=0,accent=-3,manual=-3,velocity=1.12,lastHand=0;
  let g={};
  const shape=(c,v,fill,stroke,lw=1)=>{c.beginPath();v.forEach(([x,y],i)=>i?c.lineTo(x,y):c.moveTo(x,y));c.closePath();if(fill){c.fillStyle=fill;c.fill()}if(stroke){c.lineWidth=lw;c.strokeStyle=stroke;c.stroke()}};
  function line(c,x,y,x2,y2,s,l=1){c.beginPath();c.moveTo(x,y);c.lineTo(x2,y2);c.strokeStyle=s;c.lineWidth=l;c.stroke()}
  function oval(c,x,y,rx,ry,s){c.beginPath();c.ellipse(x,y,Math.max(rx,.02),Math.max(ry,.02),0,0,TAU);c.fillStyle=s;c.fill()}
  function leaf(c,x,y,dx,dy,w,col,vein){
    const len=Math.hypot(dx,dy)||1,nx=-dy/len*w,ny=dx/len*w;c.beginPath();c.moveTo(x,y);
    c.quadraticCurveTo(x+dx*.53+nx,y+dy*.53+ny,x+dx,y+dy);
    c.quadraticCurveTo(x+dx*.62-nx*.67,y+dy*.62-ny*.67,x,y);c.fillStyle=col;c.fill();
    line(c,x,y,x+dx*.89,y+dy*.89,vein,.7)
  }
  function size(w,h,dpr){
    const scale=Math.min(1.2,dpr);bed.width=Math.max(1,Math.round(w*scale));bed.height=Math.max(1,Math.round(h*scale));
    const c=bed.getContext('2d');c.setTransform(bed.width/w,0,0,bed.height/h,0,0);
    const bw=Math.min(w*.91,h*1.42),key=bw/7,y=h*.765,top=Math.max(5,h*.038),depth=h*.179;
    g={w,h,bw,kw:key,lo:(w-bw)/2,cx:w/2,y,top,depth,span:y-top};
    keys=Array.from({length:12},(_,id)=>{const black=id>=7,k=black?blackAfter[id-7]+1:id+.5;
      return {id,black,unit:k/7,x:g.lo+k*key,tint:ink[black?Math.min(6,Math.floor(k)):id]}
    });
    const mist=c.createRadialGradient(w*.56,h*.16,1,w*.50,h*.41,Math.max(w,h)*.79);
    mist.addColorStop(0,'#5e8279');mist.addColorStop(.47,'#345956');mist.addColorStop(1,'#122f33');c.fillStyle=mist;c.fillRect(0,0,w,h);
    // Layered panes, brass fanlight and palm fronds are stationary architectural
    // features; the highlights moving over them belong to the performance.
    for(let side=-1;side<=1;side+=2){
      const x0=w*.5+side*Math.min(w*.50,bw*.75),yy=h*.56;
      c.save();c.translate(x0,yy);c.scale(side,1);
      const rr=Math.max(h*.56,bw*.44);
      for(let k=0;k<9;k++){
        const a=Math.PI*(-1.02+k*.090);line(c,0,0,Math.cos(a)*rr,Math.sin(a)*rr,'#a1b9a354',1.2)
      }
      for(let k=1;k<=4;k++){c.beginPath();c.ellipse(0,0,rr*k*.28,rr*k*.28,0,-Math.PI,-.22*Math.PI);c.strokeStyle=k===4?'#9fab8f8a':'#b6bda34e';c.lineWidth=k===4?2:1;c.stroke()}
      c.restore();
      for(let j=0;j<4;j++){
        const baseX=w*.5+side*(bw*(.52+j*.046)),baseY=h*(.92-j*.066),
          stemW=Math.min(bw*.22,w*.16)*(1-j*.09),stemH=h*(.45+j*.046);
        c.lineWidth=1.7;c.strokeStyle=j%2?'#8c9c7499':'#617f70b0';c.beginPath();c.moveTo(baseX,baseY);
        c.quadraticCurveTo(baseX-side*stemW*.31,baseY-stemH*.61,baseX+side*stemW*.31,baseY-stemH);c.stroke();
        for(let i=1;i<=9;i++){
          const u=i/10,xx=baseX+side*stemW*(u*u*.78-u*.48),y=baseY-stemH*u;
          for(let dir=-1;dir<=1;dir+=2){const reach=stemW*(.54-.29*u)*(1+.13*(i%3));
            leaf(c,xx,y,side*dir*reach,-stemH*(.08+.045*u),Math.min(7,reach*.20),
              j%2?'#3e6659c4':'#31584fd9',j%2?'#9ba77e74':'#7997818c')}
        }
      }
    }
    const origin=w*.5-bw*.386,ow=bw*.772;
    const pane=c.createLinearGradient(0,top,0,y);pane.addColorStop(0,'#91aa943f');pane.addColorStop(.26,'#6288789c');pane.addColorStop(1,'#284b4b');
    shape(c,[[origin,top],[origin+ow,top],[g.lo+bw,y],[g.lo,y]],pane,'#cbb582aa',1.3);
    for(let k=0;k<=7;k++){
      const x0=origin+ow*k/7,x1=g.lo+key*k;
      line(c,x0,top,x1,y,k%7?'#bcd0af43':'#e4cc94b3',k%7?.9:2.1);
      if(k%2&&k<7)shape(c,[[x0,top],[x0+ow/7,top],[x1+key,y],[x1,y]],'#fff5bf06');
    }
    // Paper pinholes and brushed metal keep flat areas tactile.
    let seed=51052;const rng=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
    for(let i=0;i<Math.min(2600,w*h/210+400);i++){c.fillStyle=i%4?'#f4dfba17':'#08252629';c.fillRect(rng()*w,rng()*h,.7+rng()*1.25,.58+rng()*.8)}
    const caseGrad=c.createLinearGradient(0,y,0,y+depth+9);caseGrad.addColorStop(0,'#3a4a44');caseGrad.addColorStop(1,'#152b2e');
    c.fillStyle=caseGrad;c.fillRect(g.lo-5,y-5,bw+10,depth+12);
    line(c,g.lo-5,y-6,g.lo+bw+5,y-6,'#d5b67f',2);
  }
  function xpos(k,u){return g.cx+(k.unit-.5)*g.bw*mix(.772,1,u)}
  function yAt(u){return g.top+g.span*(u*.86+u*u*.14)}
  function press(id,at,until,power,m,physical=false){
    const k=keys[id];if(!k)return;
    holdUntil[id]=Math.max(holdUntil[id],until);
    shine[id]=Math.max(shine[id],power);depression[id]=Math.max(depression[id],.55);
    const n=physical?5:2+(m&&m.high>.25?3:0);
    for(let j=0;j<n&&sparks.length<50;j++)sparks.push({id,age:0,duration:.45+.13*(j%3),dx:Math.cos((id+1)*2.1+j*1.65)*(.3+.1*j),up:.50+.13*j,power});
  }
  function score(){
    while(true){
      const i=next%8,p=Math.floor(next/8),at=p*phraseLen+offsets[i];if(at>beat+look+.2)return;
      // Design a roll, not an alleged transcription: primary pressure is in the
      // ivory lanes. Taller high-register ornament tiles land on the black keys.
      const id=seq[p%4][i],length=i===2?.99:i===5?.71:i===7?.43:0;
      notes.push({id,at,length,down:false,accent:i===0||i===4,index:next});
      if(i===3||i===6)notes.push({id:7+(p+i)%5,at:at+.26,length:0,down:false,accent:false,index:next+53});
      next++;
    }
  }
  function tile(c,n,m,soft){
    const {kw,span,y}=g,k=keys[n.id],u=1-(n.at-beat)/look;
    if(u<0||u>1+(n.length+.12)/look)return;
    const held=n.down,at=held?1:cap(u,0,1),head=held?y:yAt(at),
      tail=n.length?yAt(cap(1-(n.at+n.length-beat)/look,0,1)):head-cap(span*.072,11,32);
    if(head<=tail+1)return;
    const thick=k.black?.29:.64,half=kw*thick*.5*mix(.78,1,at),tx=xpos(k,at),tu=cap((tail-g.top)/span,0,1),up=xpos(k,tu),hw=half*.96;
    // Ceramic emerald tiles, inlaid brass rails, mother-of-pearl headstones.
    shape(c,[[up-hw+2,tail+3],[up+hw+2,tail+3],[tx+half+2,head+3],[tx-half+2,head+3]],'#0a252a69');
    shape(c,[[up-hw,tail+2],[up-hw+3,tail],[up+hw-3,tail],[up+hw,tail+2],[tx+half,head],[tx-half,head]],k.black?'#4b4463':held?'#416e61':n.accent?'#254a4b':'#293f45',k.black?'#d1b6cb':'#a7bf9b',.9);
    const col=k.black?'#ddc4dd':k.tint;
    line(c,tx-half*.8,head-2,tx+half*.8,head-2,col,2.3+(held?1:0));
    const high=held&&k.id>6?m.high:m.mid;
    if(n.length&&head-tail>16){
      line(c,up,tail+3,tx,head-5,'#9db19a88',1);
      const pitch=Math.max(9,kw*.29),num=Math.min(8,Math.floor((head-tail-6)/pitch));
      for(let i=0;i<num;i++){const v=(i+.46)/num,x=mix(up,tx,v),yy=mix(tail,head,v),side=i%2?1:-1;
        c.strokeStyle=held?col:'#9aaf91';c.lineWidth=.75;c.beginPath();c.moveTo(x,yy+2);
        c.quadraticCurveTo(x+side*half*.35,yy,x+side*half*.42,yy-3.4);c.stroke()}
    }else if(head-tail>8){
      const r=Math.min(half*.35,(head-tail)*.21),yy=(tail+head)*.5;
      shape(c,[[tx-r,yy],[tx,yy-r*.8],[tx+r,yy],[tx,yy+r*.8]],col);
    }
    if(held||high>.25){c.globalAlpha=(held?.28:.10+.12*high)*soft;line(c,up-hw*.79,tail+3,tx-half*.79,head-4,col,1.5);c.globalAlpha=1}
  }
  function board(c){
    const {lo,kw,bw,depth,y}=g;
    for(let id=0;id<7;id++){
      const x=lo+id*kw+1,wide=kw-2,d=depression[id],h=depth*(1-.055*d);
      c.fillStyle='#676f5f';c.fillRect(x,y+4,wide,depth);
      shape(c,[[x,y],[x+wide,y],[x+wide,y+h-3],[x+wide-2,y+h],[x+2,y+h],[x,y+h-2]],
        pearl[id],'#9a9982',.8);
      if(d>.012){c.globalAlpha=.40*d;c.fillStyle=keys[id].tint;c.fillRect(x+1,y+1,wide-2,h-2);c.globalAlpha=1}
      line(c,x+2,y+3,x+2,y+h-3,'#fff5d6',1.2);
      line(c,x+3,y+h-3,x+wide-3,y+h-3,'#fff0c8',1.3);
      if(shine[id]>.025){
        const xx=x+wide*.50,rr=cap(kw*.16,3,10);
        c.globalAlpha=shine[id]*.56;oval(c,xx,y+h*.74,rr,rr*.39,'#b28b59');c.globalAlpha=1;
      }
    }
    for(let id=7;id<12;id++){
      const cx=keys[id].x,half=kw*.225,d=depression[id],bottom=y+depth*(.60-.045*d);
      shape(c,[[cx-half-1.8,y],[cx+half+1.8,y],[cx+half+1.8,bottom+4],[cx-half-1.8,bottom+4]],'#32413d');
      shape(c,[[cx-half,y],[cx+half,y],[cx+half*.9,bottom],[cx-half*.9,bottom]],d>.32?'#5c625b':'#2b3939','#667168',.8);
      line(c,cx-half*.70,y+2,cx-half*.70,bottom-2,'#788179',1);
      line(c,cx-half*.7,bottom-2,cx+half*.7,bottom-2,d>.2?'#e2c298':'#7c8573',.9);
    }
    line(c,lo,y-3,lo+bw,y-3,'#f2cf90',1.6);
  }
  function draw(c,w,h,dt,m,reduce){
    const soft=reduce?.40:1;time+=dt;
    velocity=mix(velocity,1.10+.73*m.mid+.32*m.energy,1-Math.exp(-dt*3.8));
    beat+=dt*velocity;glow*=Math.exp(-dt*3.3);score();
    // Clear visits virtually before scene entry, so opening is already populated
    // without a burst of "hits" for notes that were never on this screen.
    for(const n of notes)if(!n.down&&beat>=n.at){
      n.down=true;if(n.at<beat-.25&&!n.length)continue;
      press(n.id,beat,Math.max(beat+.13,n.at+n.length),n.accent?.92:.70,m);
    }
    notes=notes.filter(n=>beat<n.at+n.length+.10);if(notes.length>40)notes.splice(0,notes.length-40);
    if(m.beat&&time-accent>.11){
      accent=time;glow=Math.max(glow,m.beatStrength);lastHand=(lastHand+1)%3;
      // An immediate left-hand bass reply, independent from the decorative
      // roll. Strong attacks can form a two-note interval without a tempo lock.
      press(lastHand,beat,beat+.19,.78+m.beatStrength*.20,m,true);
      if(m.beatStrength>.60)press(lastHand+2,beat,beat+.21,.8,m);
    }
    if(m.highAttack>.20&&time-manual>.14){manual=time;press(7+(Math.floor(beat*2)%5),beat,beat+.1,.52+m.highAttack*.3,m)}
    for(let i=0;i<12;i++){
      const pressed=holdUntil[i]>beat;depression[i]=mix(depression[i],pressed?1:0,1-Math.exp(-dt*(pressed?17:8)));
      shine[i]*=Math.exp(-dt*4);
    }
    c.drawImage(bed,0,0,w,h);
    const {lo,bw,kw,y,top,span}=g;
    // Light from the canopy pools in the responding range. The architectural
    // roll itself never stops if no measured spectrum is available.
    for(let i=0;i<7;i++){
      const k=keys[i],v=i<2?m.bass:i<5?m.mid:m.high,d=depression[i];if(v+d<.02)continue;
      const x=k.x,x0=xpos(k,0);
      c.globalAlpha=soft*(.17*v+.11*d);
      shape(c,[[x0-kw*.32,top],[x0+kw*.32,top],[x+kw*.46,y],[x-kw*.46,y]],k.tint);
    }c.globalAlpha=1;
    if(m.detail){
      for(let j=0;j<40;j++){
        const u=(j+.5)/40,x=g.cx+(u-.5)*bw*.772,v=m.detail.bands[j];
        line(c,x,top+1,x,top+2+cap(span*.14,8,34)*v,'rgba(242,226,168,'+(.15+.43*v)+')',Math.max(1,kw*.026));
      }
    }
    c.save();c.beginPath();c.rect(0,top,w,span+1);c.clip();
    for(let i=notes.length-1;i>=0;i--)tile(c,notes[i],m,soft);c.restore();
    board(c);
    if(glow>.025){c.globalAlpha=glow*.44*soft;line(c,lo,y-4,lo+bw,y-4,'#fff0ad',2+2*glow);c.globalAlpha=1}
    for(const p of sparks){
      p.age+=dt;const f=p.age/p.duration;if(f>=1)continue;const k=keys[p.id],travel=cap(kw*.93,14,50);
      const x=k.x+p.dx*f*travel*soft,yy=y-4-(Math.sin(f*Math.PI*.83)*p.up+f*.25)*travel*soft,r=cap(kw*.052,1.15,3.3)*(1-f*.70);
      c.globalAlpha=(1-f)*p.power*.76;shape(c,[[x-r,yy],[x,yy-r*1.35],[x+r,yy],[x,yy+r*1.35]],k.tint);
    }c.globalAlpha=1;sparks=sparks.filter(p=>p.age<p.duration);
  }
  function touch(x,y){
    if(time-manual<.1||y<g.y-4||y>g.y+g.depth+5||x<g.lo||x>g.lo+g.bw)return;
    manual=time;let id=cap(Math.floor((x-g.lo)/g.kw),0,6);
    if(y<g.y+g.depth*.61){const k=keys.slice(7).find(k=>Math.abs(x-k.x)<g.kw*.23);if(k)id=k.id}
    press(id,beat,beat+.28,.97,null,true);
  }
  window.FjordRecital.mount({size,draw,touch});
})();
