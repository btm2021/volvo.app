// The playfield is an engraving plate; the moving instrument is a strip of iridescent foil.
// None of the visual envelopes writes to the snake, the board, its clock or its hitboxes.
window.makeSerpentSilk = function (ctx,v) {
  'use strict';
  const TAU = Math.PI * 2, clamp = (n,a,b) => Math.min(b,Math.max(a,n));
  const fronts = [], maxFronts = 9;
  const reduced = window.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches ? .55 : 1;
  let fold = .35, twist = .6, glint = 1.8, focusX = .51, focusY = .49;
  let W=0,H=0,plate=null,foil=null,rim=null;
  const gate=new Float32Array(40),relief=new Float32Array(40);
  const atmosphere=steps=>Float32Array.from({length:steps+1},(_,i)=>Math.sin(Math.PI*i/steps));
  const broadWindow=atmosphere(24),detailWindow=atmosphere(39);
  const face=Array.from({length:17},(_,j)=>{
    const t=j/16;return 'rgb('+Math.round(14+88*t)+','+Math.round(75-37*t)+','+Math.round(78+33*t)+')';
  });
  let anchorX,anchorY,px,py,nx,ny,width,seam,dist;
  function approach(a,b,dt,rise,fall){return a+(b-a)*(1-Math.exp(-dt*(b>a?rise:fall)))}
  function follow(dt,hx,hy){
    focusX=approach(focusX,hx,dt,4,4);focusY=approach(focusY,hy,dt,4,4);
    for(let i=fronts.length-1;i>=0;i--){fronts[i].age+=dt;if(fronts[i].age>=1)fronts.splice(i,1)}
    if(v.beat){
      if(fronts.length===maxFronts)fronts.shift();
      fronts.push({age:0,x:hx,y:hy,amplitude:v.beatStrength});
    }
    // No transport/BPM clock drives the art. At silence the cloth settles.
    fold=(fold+dt*(1.9*v.mid+.42*v.energy)*reduced)%TAU;
    twist=(twist+dt*(3.0*v.mid+.8*v.bass)*reduced)%TAU;
    glint=(glint+dt*(4.8*v.high+.8*v.shimmer)*reduced)%TAU;
  }
  function resize(w,h){
    W=w;H=h;
    plate=ctx.createLinearGradient(0,0,w,h);plate.addColorStop(0,'#0a1424');plate.addColorStop(.46,'#071821');plate.addColorStop(1,'#1d1020');
    foil=ctx.createLinearGradient(0,h*.15,w,h*.85);
    [[0,'#1d9e9b'],[.29,'#64e6c3'],[.53,'#7f9dd4'],[.75,'#e7a284'],[1,'#e6819e']].forEach(([x,c])=>foil.addColorStop(x,c));
    rim=ctx.createLinearGradient(w,0,0,h);rim.addColorStop(0,'#ff9ea0');rim.addColorStop(.47,'#ffe6b6');rim.addColorStop(1,'#6de4d0');
  }
  function field(b,cell,alpha,light){
    if(!plate)return;
    ctx.fillStyle=plate;ctx.fillRect(0,0,W,H);
    const w=b.w,h=b.h,x=b.x,y=b.y,ox=x+w*focusX,oy=y+h*focusY;
    const lo=v.bass,md=v.mid,hi=v.high,en=v.energy;
    const short=Math.min(w,h),long=Math.max(w,h);
    ctx.save();ctx.beginPath();ctx.rect(x,y,w,h);ctx.clip();
    light(166,ox,oy,w*(.46+.51*lo),short*(.55+.37*md),alpha*(.09+.16*en));
    light(323,x+w*(.82-.23*focusX),y+h*(.25+.5*focusY),w*.76,short*.72,alpha*(.055+.10*md));
    // Three interleaved groups of contour cuts form a single twisting sound field.
    // The dense curves are purposely behind the (opaque) wall and the edible notes.
    const spec=v.detail,rows=(w<h?28:22)-(spec?4:0),steps=spec?39:24;
    const sine=spec?detailWindow:broadWindow,focus=.20+.60*focusX;
    for(let k=0;k<=steps;k++){
      const a=k/steps-focus;gate[k]=1/(1+16*a*a);
      // A real bin at each column of the engraved plate. Isolated piano/voice
      // peaks cut a different fold from broad drums, even with equal overall volume.
      if(spec)relief[k]=Math.min(1,.74*spec.bands[k]+.34*Math.sqrt(spec.bands[k]))-.30*spec.energy;
    }
    ctx.lineCap='round';
    for(let c=0;c<3;c++){
      ctx.strokeStyle=['#59b9ad','#aabae7','#d68486'][c];
      ctx.globalAlpha=alpha*(.13+.18*en+(c===0?.11*lo:c===1?.09*md:.11*hi));
      ctx.lineWidth=(c===0?1.25:.75)*(1+.35*en);ctx.beginPath();
      for(let j=c;j<rows;j+=3){
        const t=(j+.5)/rows,z=(t-focusY)*2,seed=t*TAU;
        for(let k=0;k<=steps;k++){
          const u=k/steps,f=gate[k],window=sine[k];
          const fan=Math.sin(z*3.1+fold+u*2.4);
          const bow=(.046+.17*md)*fan*f + (.021+.043*en)*Math.sin(u*TAU*1.14-seed*.45-fold)*window;
          const ridge=(.026+.093*lo)*Math.sin(u*3.8+fold*.7)*Math.sin(seed+.46)*window;
          const etched=.021*hi*Math.sin(u*13+seed*1.35-glint)*f;
          const kickFold=.060*v.pulse*f*Math.sin(seed+u*3);
          const flute=spec?(.096*relief[k]*window*Math.sin(seed*1.23+u*4.5+.4*fold)):0;
          const sx=x+w*u,sy=y+h*(t+bow+ridge+etched+kickFold+flute);
          if(k===0)ctx.moveTo(sx,sy);else ctx.lineTo(sx,sy);
        }
      }
      ctx.stroke();
      if(c===2&&hi>.045){
        ctx.strokeStyle='#d7efdb';ctx.setLineDash([1.5+2.1*hi,37-13*hi]);ctx.lineDashOffset=-glint*14;
        ctx.globalAlpha=alpha*Math.min(.65,.64*hi+.2*v.shimmer);ctx.lineWidth=1.2;ctx.stroke();ctx.setLineDash([]);
      }
    }
    // Pressure travels out from the *played* head position, like lacquer grooves.
    // Only thin arcs are bright; the whole board never flashes at once.
    for(const f of fronts){
      const a=f.age,scale=(1-Math.pow(1-a,1.7))*(.60+.32*f.amplitude);
      const rad=cell*.62+scale*long,rx=rad,ry=rad*(.72+.12*md),fx=x+f.x*w,fy=y+f.y*h;
      ctx.globalAlpha=alpha*(1-a)*(1-a)*(.24+.44*f.amplitude);
      ctx.lineWidth=.85+2.0*(1-a)*f.amplitude;ctx.strokeStyle='#f0b57e';ctx.beginPath();
      ctx.ellipse(fx,fy,rx,ry,-.19,0,TAU);ctx.stroke();
      ctx.globalAlpha*=.55;ctx.lineWidth=1;ctx.strokeStyle='#99e8ca';ctx.beginPath();
      ctx.ellipse(fx,fy,rx*.95,ry*.95,-.19,2.58,5.47);ctx.stroke();
    }
    ctx.restore();
  }
  function capacity(n,p){
    if(!anchorX||anchorX.length<n){anchorX=new Float32Array(n+32);anchorY=new Float32Array(n+32)}
    if(!px||px.length<p){
      const s=p+64;px=new Float32Array(s);py=new Float32Array(s);nx=new Float32Array(s);ny=new Float32Array(s);
      width=new Float32Array(s);seam=new Float32Array(s);dist=new Float32Array(s);
    }
  }
  function ribbon(snake,lastTail,grid,b,progress,visible,alpha,light){
    const n=snake.length;if(n<2||visible<1||!alpha)return;
    const len=Math.min(visible,n),sub=clamp(Math.floor(240/len),1,9),size=Math.min(b.cw,b.ch);
    capacity(n+1,len*sub+1);
    const X=c=>b.x+(c%grid+.5)*b.cw,Y=c=>b.y+((c/grid|0)+.5)*b.ch;
    anchorX[0]=X(snake[1])+(X(snake[0])-X(snake[1]))*progress;
    anchorY[0]=Y(snake[1])+(Y(snake[0])-Y(snake[1]))*progress;
    for(let i=1;i<n;i++){anchorX[i]=X(snake[i]);anchorY[i]=Y(snake[i])}
    anchorX[n]=X(lastTail)+(X(snake[n-1])-X(lastTail))*progress;
    anchorY[n]=Y(lastTail)+(Y(snake[n-1])-Y(lastTail))*progress;
    // Interpolate inside the corridors: cubic handles never leave by more than
    // a small fraction of one cell. No twisting of the head/food hit positions.
    let count=1;px[0]=anchorX[0];py[0]=anchorY[0];dist[0]=0;
    for(let i=0;i<len;i++){
      const i0=Math.max(0,i-1),i1=i+1,i2=Math.min(n,i+2);
      for(let j=1;j<=sub;j++){
        const t=j/sub,t2=t*t,t3=t2*t,A=2*t3-3*t2+1,B=1-A,C=(t3-2*t2+t)*.37,D=(t3-t2)*.37;
        const x=A*anchorX[i]+B*anchorX[i1]+C*(anchorX[i1]-anchorX[i0])+D*(anchorX[i2]-anchorX[i]);
        const y=A*anchorY[i]+B*anchorY[i1]+C*(anchorY[i1]-anchorY[i0])+D*(anchorY[i2]-anchorY[i]);
        const dx=x-px[count-1],dy=y-py[count-1],dl=Math.hypot(dx,dy);
        if(dl<.075)continue;
        dist[count]=dist[count-1]+dl/size;px[count]=x;py[count]=y;count++;
      }
    }
    if(count<2)return;
    const lo=v.bass,md=v.mid,hi=v.high,full=Math.max(1,n-1+progress);
    for(let i=0;i<count;i++){
      const left=i>0?i-1:0,right=Math.min(count-1,i+1);
      const dx=px[right]-px[left],dy=py[right]-py[left],inv=1/(Math.hypot(dx,dy)||1),f=clamp(dist[i]/full,0,1);
      nx[i]=-dy*inv;ny[i]=dx*inv;
      // The native 40 bands are strung head-to-tail; their position, not just
      // their total level, shapes the foil. An older host uses the broad ribbon.
      const cut=v.detail?v.detail.bands[Math.round(39*f)]:0;
      const torsion=Math.sin(dist[i]*(1.65+.43*md)-twist+f*1.3+.78*cut);
      const belly=Math.max(.18,1-.76*Math.pow(f,.8));
      let press=0;for(const front of fronts){
        const d=Math.abs(dist[i]-front.age*(12+14*front.amplitude));
        if(d<1.7)press=Math.max(press,(1-d/1.7)*front.amplitude*(1-front.age));
      }
      width[i]=size*belly*Math.min(.45,.28+.095*lo+.055*(1+torsion)*md+.11*press+.065*cut);
      seam[i]=(.15+(.50+.27*md)*torsion)*width[i];
    }
    // Slip the foil's centreline with the melody, never the collision path.
    // Maximum slip is 0.05 cell; the head and the tail ends are pinned.
    for(let i=1;i<count-1;i++){
      const pin=Math.min(1,dist[i]*1.5,(dist[count-1]-dist[i])*1.5);
      const slip=size*.05*md*pin*Math.sin(dist[i]*1.3-twist+.6);
      px[i]+=nx[i]*slip;py[i]+=ny[i]*slip;
    }
    function point(i,off,start){
      const x=px[i]+nx[i]*off,y=py[i]+ny[i]*off; if(start)ctx.moveTo(x,y);else ctx.lineTo(x,y);
    }
    const strokeSpine=(factor,off=0)=>{
      ctx.beginPath();for(let i=0;i<count;i++)point(i,factor*width[i]+seam[i]*off,i===0);ctx.stroke();
    };
    ctx.save();
    // Sparse halo sampling keeps all occupied cells legible without a blur filter.
    for(let i=0;i<count;i+=Math.max(sub*2,Math.ceil(count/15))){
      light(i<count*.52?166:310,px[i],py[i],size*(1.6+1.6*lo),size*(1.6+1.6*lo),alpha*(.15+.26*v.energy));
    }
    ctx.lineJoin=ctx.lineCap='round';
    ctx.globalAlpha=alpha;ctx.beginPath();for(let i=0;i<count;i++)point(i,-width[i],i===0);
    for(let i=count-1;i>=0;i--)point(i,width[i],false);
    ctx.closePath();ctx.fillStyle=foil;ctx.fill();ctx.strokeStyle='#17252e';ctx.lineWidth=Math.max(1,size*.054);ctx.stroke();
    ctx.beginPath();for(let i=0;i<count;i++)point(i,-width[i],i===0);
    for(let i=count-1;i>=0;i--)point(i,seam[i],false);
    ctx.closePath();ctx.globalAlpha=alpha*(.68-.12*md);ctx.fillStyle=face[Math.round(clamp(.37+.65*md+.25*hi-.55*lo,0,1)*16)];ctx.fill();
    ctx.globalAlpha=.9*alpha;ctx.lineWidth=Math.max(1,size*(.047+.026*lo));
    ctx.strokeStyle=rim;strokeSpine(-.91);ctx.strokeStyle='#a2f7e3';strokeSpine(.89);
    ctx.globalAlpha=(.68+.28*hi)*alpha;ctx.lineWidth=Math.max(1,size*(.047+.045*hi));ctx.strokeStyle='#fff5d8';strokeSpine(0,1);
    // Copper scales: shimmering engravings, not particles or false rhythmic hits.
    ctx.strokeStyle='#fbdeab';ctx.lineWidth=Math.max(.75,size*.037);ctx.globalAlpha=alpha*(.30+.63*hi);
    ctx.beginPath();let next=.11;
    for(let i=1;i<count;i++){
      if(dist[i]<next)continue;
      const x=px[i],y=py[i],dx=ny[i],dy=-nx[i],w=width[i];
      const k=.48+.34*Math.sin(glint-3.65*dist[i]);
      ctx.moveTo(x+nx[i]*w*.73,y+ny[i]*w*.73);
      ctx.quadraticCurveTo(x+dx*w*.57+nx[i]*w*k,y+dy*w*.57+ny[i]*w*k,x+dx*w*.45+nx[i]*seam[i]*.22,y+dy*w*.45+ny[i]*seam[i]*.22);
      next=dist[i]+.42;
    }
    ctx.stroke();
    // A pale spearhead is the cursor; measured transients brighten its fins but
    // do not offset its eyes or change the cell where food can be collected.
    const x=px[0],y=py[0],ang=Math.atan2(Y(snake[0])-Y(snake[1]),X(snake[0])-X(snake[1]));
    const scale=size*(.36+.055*lo);
    light(168,x,y,size*(2.2+2*v.pulse),size*(2.2+2*v.pulse),alpha*(.29+.32*v.pulse));
    ctx.globalAlpha=alpha;ctx.translate(x,y);ctx.rotate(ang);ctx.scale(scale,scale);
    ctx.fillStyle='#d5f7dc';ctx.strokeStyle='#244a4e';ctx.lineWidth=.12;ctx.beginPath();ctx.moveTo(1.10,0);
    ctx.bezierCurveTo(.73,-.51,-.11,-1.02,-.83,-.64);ctx.quadraticCurveTo(-1.12,0,-.83,.64);
    ctx.bezierCurveTo(-.11,1.02,.73,.51,1.10,0);ctx.fill();ctx.stroke();
    ctx.fillStyle='#173642';ctx.beginPath();ctx.moveTo(.89,0);ctx.lineTo(-.68,-.28);ctx.lineTo(-.40,0);ctx.lineTo(-.68,.28);ctx.closePath();ctx.fill();
    ctx.strokeStyle='#182735';ctx.lineWidth=.20;
    for(const s of [-1,1]){ctx.beginPath();ctx.moveTo(.04,.48*s);ctx.lineTo(.43,.31*s);ctx.stroke()}
    const fin=.85+.38*md+.27*v.pulse;
    ctx.globalAlpha=alpha*(.48+.4*hi);ctx.strokeStyle='#ffe6a4';ctx.lineWidth=.072;ctx.beginPath();
    for(const s of [-1,1]){ctx.moveTo(.08,.61*s);ctx.quadraticCurveTo(-.63,fin*s,-1.1,(fin+.17)*s)}
    ctx.stroke();ctx.restore();
  }
  return {follow,field,ribbon,resize};
};
