// A paper-mask theatre in three acts. Static silk-print scenery is cached;
// the cast, traded shuttle and silk sleeves are drawn in stage coordinates.
window.FjordDuelArt=(()=>{
  'use strict';
  const tau=Math.PI*2,ink='#202433',ivory='#fff0cb',mint='#95ded0',gold='#ffc778',red='#ed765a';
  const paints=[
    ['#343749','#a9615d','#fab772','#765c69','#423c53','#fac58b'],
    ['#152c45','#586b79','#dd9b7f','#53687a','#32475b','#ffd39b'],
    ['#162f40','#457673','#98b09b','#416e71','#263e4d','#e8dcc0']
  ];
  const clip=(v,lo,hi)=>Math.max(lo,Math.min(hi,v));
  const smooth=(t)=>Math.sin(Math.PI*clip(t,0,1));
  function shape(c,xy,fill,edge=null,lw=1.5){
    c.beginPath();c.moveTo(xy[0],xy[1]);for(let n=2;n<xy.length;n+=2)c.lineTo(xy[n],xy[n+1]);c.closePath();
    if(fill){c.fillStyle=fill;c.fill();}if(edge){c.strokeStyle=edge;c.lineWidth=lw;c.stroke();}
  }
  function line(c,xy,col,lw=2){
    c.strokeStyle=col;c.lineWidth=lw;c.beginPath();c.moveTo(xy[0],xy[1]);for(let n=2;n<xy.length;n+=2)c.lineTo(xy[n],xy[n+1]);c.stroke();
  }
  function disc(c,x,y,r,col){c.fillStyle=col;c.beginPath();c.arc(x,y,Math.max(.1,r),0,tau);c.fill();}
  function oval(c,x,y,rx,ry,col,rot=0){
    c.beginPath();c.ellipse(x,y,Math.max(.1,rx),Math.max(.1,ry),rot,0,tau);c.fillStyle=col;c.fill();
  }
  function lantern(c,x,y,r,skin,lit){
    line(c,[x,y-r*2.3,x,y-r*.84],ink,1);oval(c,x,y,r*.65,r,skin);
    c.strokeStyle='rgba(104,54,48,.55)';c.lineWidth=1;
    for(const k of [-.32,0,.32]){c.beginPath();c.moveTo(x,y-r*.9);c.quadraticCurveTo(x+k*r*2,y,x,y+r*.9);c.stroke();}
    c.fillStyle=ink;c.fillRect(x-r*.38,y-r*.94,r*.76,r*.15);c.fillRect(x-r*.32,y+r*.87,r*.64,r*.12);
    line(c,[x,y+r,x,y+r*1.47],lit,1);line(c,[x-r*.14,y+r*1.55,x+r*.14,y+r*1.55],lit,1);
  }
  // All four masks have different silhouettes, not a color swap:
  // fox ears, long heron beak, lion mane and a carp's swept-back fin.
  function mask(c,style,shell,stroke){
    if(style==='fox'){
      shape(c,[-12,-73,-20,-92,-8,-90,-8,-105,3,-94,12,-97,14,-89,22,-87,16,-77,7,-70,-1,-65],ivory,ink,2);
      shape(c,[-16,-90,-10,-87,-10,-79],red);shape(c,[-6,-100,0,-93,-5,-92],red);
      shape(c,[-11,-81,-1,-83,7,-81,0,-77,-6,-77],ink);line(c,[5,-78,12,-82,16,-82],red,2.1);
      shape(c,[12,-76,18,-83,20,-82,16,-75],ink);line(c,[-9,-74,-5,-71,-2,-71],red,1.6);
    }else if(style==='heron'){
      shape(c,[-13,-72,-20,-85,-32,-97,-14,-92,-24,-104,-4,-95,7,-98,14,-88,18,-83,37,-80,17,-76,5,-67],ivory,ink,2);
      shape(c,[11,-84,37,-80,17,-78,8,-79],gold,ink,1);shape(c,[-13,-90,-2,-93,6,-87,-6,-85],red);
      line(c,[-3,-81,7,-83,11,-82],ink,2.4);line(c,[-15,-79,-9,-75,-3,-73],stroke,2);
    }else if(style==='lion'){
      shape(c,[-14,-68,-24,-74,-19,-80,-30,-89,-20,-90,-25,-100,-11,-96,-15,-105,-2,-99,7,-106,11,-96,23,-92,17,-84,22,-79,12,-68,-1,-64],gold,ink,2.3);
      shape(c,[-14,-79,-10,-89,3,-94,14,-87,16,-77,8,-70,-3,-68],shell,ink,1.4);
      disc(c,-6,-85,4.7,ivory);disc(c,7,-85,4.3,ivory);disc(c,-4.7,-85,1.9,ink);disc(c,8,-85,1.7,ink);
      shape(c,[1,-78,9,-80,12,-77,5,-74],ink);line(c,[-11,-73,-6,-71,-1,-73],ivory,2);
    }else{
      shape(c,[-15,-72,-14,-82,-27,-96,-16,-91,-24,-104,-9,-95,-6,-106,5,-93,15,-94,21,-83,18,-76,11,-71,0,-66],shell,ink,2);
      shape(c,[-9,-92,2,-98,6,-88,0,-83,-9,-84],ivory);disc(c,9,-83,5,ivory);disc(c,10,-84,2,ink);
      line(c,[14,-76,20,-78,24,-75],gold,1.7);line(c,[-10,-80,-3,-76,2,-77],ivory,1.5);
    }
  }
  function limbs(c,points,outer,inner,width){line(c,points,outer,width+3);line(c,points,inner,width);}
  function performer(c,p,act,t,mid,bass,x,y,unit,reduced){
    const atk=smooth(p.launch),dash=smooth(p.evade),par=smooth(p.parry),st=smooth(p.stagger);
    const step=Math.sin(p.step),side=p.dir;
    c.save();c.translate(x,y);c.scale(side*unit/100,unit/100);
    const bob=(reduced?.7:1)*(Math.sin(p.step*2)*1.1+2*st-15*dash);
    c.translate(0,bob);c.rotate(.12*atk-.14*dash-.13*st);
    const sil=p.i===0?'fox':['heron','lion','carp'][act],cloth=p.i===0?red:[mint,'#db915b','#a9b8d8'][act],trim=p.i===0?mint:gold;
    // Back leg and loose wide trousers read clearly even at small viewport sizes.
    limbs(c,[-5,-38,-12-step*2,-21,-17-8*atk,0],ink,'#45546a',9);
    limbs(c,[2,-38,12+4*atk,-20,10+5*atk+5*dash,-1],ink,'#52677a',9);
    shape(c,[-23-8*atk,-4,-15-6*atk,-4,-8-8*atk,1,-9-8*atk,3,-23-8*atk,3],ivory,ink,1.5);
    shape(c,[7+5*atk,-5,15+5*atk,-5,23+6*atk,0,24+6*atk,3,6+5*atk,3],ivory,ink,1.5);
    // Soft fabric has inertia even in a silent scene; mids change its lift, reach and bend.
    const sweep=Math.sin(t*3.1+p.phase)*3+mid*14+5*atk;
    c.fillStyle=trim;c.strokeStyle=ink;c.lineWidth=1.2;c.beginPath();c.moveTo(-4,-65);
    c.bezierCurveTo(-18,-68,-28,-56-sweep,-46,-62-sweep);c.quadraticCurveTo(-37,-50-sweep,-46,-45-sweep);
    c.bezierCurveTo(-23,-46-sweep,-19,-62,-5,-59);c.closePath();c.fill();c.stroke();
    shape(c,[-9,-68,4,-69,12,-64,17,-46,12,-35,16,-27,0,-29,-10,-26,-19,-36,-12,-48,-18,-57],cloth,ink,2);
    shape(c,[-12,-65,4,-59,11,-64,9,-56,-1,-46,-6,-52],ivory,ink,1.2);
    shape(c,[-13,-44,15,-48,16,-42,-12,-37],ink);shape(c,[2,-46,16,-48,13,-44,3,-44],gold);
    line(c,[-15,-36,-7,-33,-5,-37,3,-33,6,-38],trim,1.4);
    // Sleeve and fan/gauntlet separate visibly in guard vs riposte.
    limbs(c,[-8,-58,-19-4*dash,-45,-15,-37],ink,cloth,7);oval(c,-15,-38,5.8,5.2,trim);
    const wx=15+22*atk+6*par,wy=-46-11*atk-17*par;
    limbs(c,[7,-57,14+6*atk,-45-5*par,wx,wy],ink,ivory,7);
    shape(c,[wx-5,wy-2,wx-2,wy-7,wx+6,wy-9,wx+12,wy-4,wx+10,wy+2,wx+3,wy+5,wx-3,wy+3],trim,ink,1.8);
    if(p.glint>.02){c.globalAlpha=p.glint*.84;line(c,[wx-2,wy-9,wx+7,wy-12,wx+10,wy-9],ivory,1.3);c.globalAlpha=1;}
    if(par>.08){c.globalAlpha=par*.64;c.strokeStyle=ivory;c.lineWidth=1.8;c.beginPath();c.arc(wx-5,wy-2,15+bass*5,-1.25,1.1);c.stroke();c.globalAlpha=1;}
    c.save();c.rotate(.035*step+.055*atk);mask(c,sil,cloth,trim);c.restore();c.restore();
  }
  function create(canvas){
    const c=canvas.getContext('2d'),back=document.createElement('canvas'),b=back.getContext('2d');
    const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
    let w=1,h=1,g=1,u=1,mx=1,my=1,mr=1,act=0,col=paints[0];
    function roof(ctx,x,y,l,h,col){
      shape(ctx,[x-l*.52,y,x-l*.35,y-h*.20,x-l*.2,y-h*.63,x-l*.08,y-h*.9,x,y-h,x+l*.1,y-h*.89,x+l*.28,y-h*.43,x+l*.5,y,x+l*.56,y-h*.12,x+l*.47,y+h*.12,x-l*.48,y+h*.12,x-l*.55,y-h*.16],col);
    }
    function resize(width,height,env){
      if(width<1||height<1)return;
      w=width;h=height;act=env;col=paints[env];
      const d=Math.min(devicePixelRatio||1,1.6,Math.sqrt(1350000/(w*h)));
      canvas.width=Math.max(1,Math.round(w*d));canvas.height=Math.max(1,Math.round(h*d));c.setTransform(canvas.width/w,0,0,canvas.height/h,0,0);
      back.width=Math.max(1,Math.round(w*d));back.height=Math.max(1,Math.round(h*d));b.setTransform(back.width/w,0,0,back.height/h,0,0);
      g=h*.79;u=Math.max(22,Math.min(w*.285,h*.51,330));mx=w*(env===0?.64:env===1?.34:.56);my=g*.49;mr=Math.min(w*.19,g*.31);
      const grd=b.createLinearGradient(0,0,0,g);grd.addColorStop(0,col[0]);grd.addColorStop(.63,col[1]);grd.addColorStop(1,col[2]);b.fillStyle=grd;b.fillRect(0,0,w,h);
      b.fillStyle=col[5];b.globalAlpha=.78;disc(b,mx,my,mr,col[5]);b.globalAlpha=.12;
      for(let i=0;i<5;i++){const yy=my+mr*(.16+i*.13);line(b,[mx-mr*.95,yy,mx-mr*.23+mr*.08*i,yy],col[1],1+i*.5);}
      b.globalAlpha=.38;
      for(let k=0;k<4;k++){const xx=((k*.338+env*.11)%1)*w,yy=g*(.38+k*.055);oval(b,xx,yy,w*(.09+.012*k),g*.008,col[5]);oval(b,xx+w*.055,yy+g*.014,w*.061,g*.004,col[5]);}
      b.globalAlpha=1;
      for(let k=0;k<2;k++){
        b.fillStyle=col[k+3];b.beginPath();b.moveTo(0,g);
        for(let i=0;i<=42;i++){const x=i*w/42,yy=g*(.67+.08*k+.047*Math.sin(i*.24+env+k)+.04*Math.cos(i*.57+k));b.lineTo(x,yy);}
        b.lineTo(w,g);b.closePath();b.fill();
      }
      if(env===0){
        for(let i=-1;i<8;i++){const x=i*w/6,yy=g*(.83+.06*Math.sin(i*2.9)),l=w*(.14+.025*Math.cos(i));roof(b,x,yy,l,g*.14,col[4]);b.fillStyle=col[4];b.fillRect(x-l*.39,yy,l*.78,g-yy);line(b,[x+l*.12,yy+4,x+l*.30,yy+4],col[2],1.4);}
        roof(b,w*.15,g*.64,w*.16,g*.105,col[3]);b.fillStyle=col[3];b.fillRect(w*.114,g*.64,w*.072,g*.10);roof(b,w*.15,g*.76,w*.20,g*.108,col[3]);
      }else if(env===1){
        b.fillStyle=col[3];b.fillRect(0,g*.78,w,g*.22);
        for(let i=0;i<30;i++){const x=(i*73%127)/127*w,yy=g*(.81+(i%6)*.023);line(b,[x,yy,x+w*(.012+i%4*.008),yy],i%3===0?col[2]:col[4],1);}
        for(let i=0;i<4;i++){const xx=w*(i*.28-.02),yy=g*.78,hh=g*(.16+.045*Math.sin(i));line(b,[xx,yy,xx,yy-hh],col[4],2);shape(b,[xx+2,yy-hh,xx+2,yy-4,xx+w*.06,yy-4],col[4]);shape(b,[xx-w*.046,yy,xx+w*.071,yy,xx+w*.053,yy+4,xx-w*.024,yy+4],col[4]);}
      }else{
        for(let j=0;j<2;j++)for(let i=0;i<5;i++){
          const xx=j?w-w*.027*i:w*.025*i,sign=j?-1:1,top=g*(.23+.075*(i%3));line(b,[xx,g,xx+sign*w*.07,top],col[4],2.6);
          for(let k=0;k<4;k++){const x=xx+sign*w*.055*(1-k*.17),yy=top+k*g*.095;shape(b,[x,yy,x+sign*w*.027,yy-8,x+sign*w*.060,yy-7,x+sign*w*.023,yy-4],col[4]);}
        }
      }
      // Fine paper fibres are a reproducible static pattern, not animated noise.
      b.globalAlpha=.09;b.fillStyle=ivory;for(let i=0;i<320;i++)b.fillRect((i*97%317)/317*w,(i*53%311)/311*g,1+(i%4),.6);b.globalAlpha=1;
      const fg=b.createLinearGradient(0,g,0,h);fg.addColorStop(0,'#3e4249');fg.addColorStop(1,'#1e2937');b.fillStyle=fg;b.fillRect(0,g-2,w,h-g+2);
      for(let k=-7;k<12;k++)line(b,[w*.51+(k-.1)*w*.085,g,w*.51+k*w*.22,h], '#454653',1.2);
      for(let i=1;i<5;i++){const yy=g+(h-g)*Math.pow(i/5,1.8);line(b,[0,yy,w,yy],'#4c4c54',1);}
      line(b,[0,g-4,w,g-4],col[5],2);
      // Festival string stays above the combat area and frames the opening shot.
      b.strokeStyle=ink;b.lineWidth=1.4;b.beginPath();b.moveTo(0,-4);b.quadraticCurveTo(w*.52,g*.25,w,-g*.01);b.stroke();
      const n=w>700?7:5;
      for(let i=0;i<n;i++){const v=(i+.48)/n,yy=2*(1-v)*v*g*.25-4;lantern(b,w*v,yy+g*.046,Math.max(3,Math.min(12,g*.035))*(i%2?.73:1),i%2?col[5]:red,ivory);}
    }
    const reach=()=>clip(u/w*.32,.026,.099);
    function paint(s,f){
      c.drawImage(back,0,0,w,h);c.lineCap=c.lineJoin='round';
      const real=f.active,bass=real?f.bass:0,mid=real?f.mid:0,high=real?f.high:0,detail=real?f.detail?.bands:null;
      // Actual spectral lacquer along the moon: no reconstruction / fallback comb.
      if(real){
        c.save();c.globalAlpha=.16+.32*f.energy;c.strokeStyle=col[5];c.lineWidth=1.2;
        if(detail){for(let i=0;i<40;i++){const v=detail[i];if(v<.025)continue;const a=(-.98+i/39*1.96)*Math.PI,r=mr+2;line(c,[mx+Math.cos(a)*r,my+Math.sin(a)*r,mx+Math.cos(a)*(r+v*mr*.39),my+Math.sin(a)*(r+v*mr*.39)],col[5],1.35);}}
        else for(let i=0;i<3;i++){const v=[bass,mid,high][i];if(v<.025)continue;c.lineWidth=1+v*2;c.beginPath();c.arc(mx,my,mr+3+i*3,-2.8,-2.8+v*3);c.stroke();}
        c.restore();
      }
      for(const p of s.fighters){
        const x=p.x*w;oval(c,x,g+1,u*.29,u*.043,'#18212db5');
        c.save();c.globalAlpha=.15;c.translate(0,g*2+3);c.scale(1,-.98);performer(c,p,s.act,s.time,mid,bass,x,g,u,reduced);c.restore();
        performer(c,p,s.act,s.time,mid,bass,x,g,u,reduced);
      }
      const shuttle=s.disc;
      if(shuttle){
        const x=shuttle.x*w,y=g-shuttle.y*u,r=clip(u*.054,2.2,11)*(1+.60*shuttle.strength);
        const color=shuttle.from===0?gold:mint;
        for(let i=1;i<shuttle.trail.length;i++){
          const a=shuttle.trail[i-1],d=shuttle.trail[i],v=i/shuttle.trail.length;
          c.globalAlpha=v*.5;line(c,[a[0]*w,g-a[1]*u,d[0]*w,g-d[1]*u],color,(.3+1.18*v)*r);
        }c.globalAlpha=1;
        oval(c,x,g+2,r*(1.3+shuttle.y*.4),r*.2,'#d3b78a55');
        c.save();c.translate(x,y);c.rotate(s.time*5*shuttle.spin);shape(c,[-1.65*r,0,-r*.2,-r,1.65*r,0,r*.2,r],color,ink,1);disc(c,0,0,r*.45,ivory);c.restore();
      }
      for(const q of s.rings){
        const v=1-q.p,x=q.x*w,y=g-q.y*u,siz=u*(.06+.62*q.p)*(.76+.4*q.power);
        c.globalAlpha=v*v*(q.kind==='bass'?.57:.85);c.strokeStyle=q.kind==='hit'?gold:q.kind==='bass'?col[5]:mint;c.lineWidth=Math.max(.75,u*.016*v);
        c.beginPath();
        if(q.kind==='bass')c.ellipse(x,y+u*.08,siz*(reduced?1:1.5),Math.max(1,siz*.18),0,0,tau);
        else if(q.kind==='parry'||q.kind==='guard'||q.kind==='treble')c.ellipse(x,y,siz*.48,siz*.74,q.dir*.15,q.dir>0?-1.5:1.65,q.dir>0?1.5:4.6);
        else c.ellipse(x,y,siz*.8,siz*.46,-.2,0,tau);
        c.stroke();c.globalAlpha=1;
      }
      for(const q of s.sparks){c.globalAlpha=1-q.p;const x=q.x*w,y=g-q.y*u;line(c,[x,y,x+q.dx*w*.06,y-q.dy*u*.05],q.kind==='hit'?gold:ivory,1.6*(1-q.p)+.3);}c.globalAlpha=1;
      if(s.breakTime>.02){const dark=Math.sin(Math.PI*clip(s.breakTime/1.15,0,1))*.16;c.fillStyle='rgba(27,30,38,'+dark+')';c.fillRect(0,0,w,h);}
    }
    return {resize,paint,reach};
  }
  return {create};
})();
