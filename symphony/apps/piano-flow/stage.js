// Original canvas instrument. The full-bleed illustration beneath the clear
// canvas is static. Only the four graphite tiles, key caps and light respond.
(() => {
  'use strict';
  const tau=Math.PI*2,clamp=(a,l,h)=>Math.min(h,Math.max(l,a)),lerp=(a,b,p)=>a+(b-a)*p;
  const ink=['#E4B989','#DBC296','#A8D5BE','#79C9CB'];
  const road=document.createElement('canvas');let G=null;
  const line=(c,x,y,u,v,s,d=1)=>{c.beginPath();c.moveTo(x,y);c.lineTo(u,v);c.strokeStyle=s;c.lineWidth=d;c.stroke()};
  function round(c,x,y,w,h,r){
    r=Math.max(0,Math.min(r,w*.5,h*.5));c.beginPath();c.moveTo(x+r,y);c.lineTo(x+w-r,y);c.quadraticCurveTo(x+w,y,x+w,y+r);
    c.lineTo(x+w,y+h-r);c.quadraticCurveTo(x+w,y+h,x+w-r,y+h);c.lineTo(x+r,y+h);c.quadraticCurveTo(x,y+h,x,y+h-r);
    c.lineTo(x,y+r);c.quadraticCurveTo(x,y,x+r,y);c.closePath();
  }
  function polygon(c,points,color){
    c.beginPath();for(let i=0;i<points.length;i+=2){if(i)c.lineTo(points[i],points[i+1]);else c.moveTo(points[i],points[i+1])}
    c.closePath();c.fillStyle=color;c.fill();
  }
  function grad(c,x1,y1,x2,y2,stops){const g=c.createLinearGradient(x1,y1,x2,y2);for(const [p,col] of stops)g.addColorStop(p,col);return g}
  function at(u){return .963+.037*u}
  function laneX(k,u){return G.cx+((k+.5)/4-.5)*G.width*at(u)}
  function yAt(u){return G.top+G.span*(.92*u+.08*u*u)}
  function resize(w,h,dpr){
    const width=Math.max(1,Math.min(w*(w<410?.935:.88),h*1.07,730)),cx=w/2,top=Math.max(13,h*.049),
      strike=h*.753,depth=Math.min(h*.18,width*.23),bottom=strike+depth+6;
    G={w,h,width,cx,top,strike,depth,span:Math.max(1,strike-top),bottom,left:cx-width/2,lane:width/4};
    const D=Math.min(dpr,1.35),cw=Math.max(1,Math.round(w*D)),ch=Math.max(1,Math.round(h*D));
    road.width=cw;road.height=ch;const c=road.getContext('2d');c.setTransform(cw/w,0,0,ch/h,0,0);
    const {left,lane}=G,topL=cx-width*at(0)/2,topR=cx+width*at(0)/2;
    // The frame is a tapered satin-black casting. The top is open so a note
    // can enter the instrument instead of materialising inside a floating box.
    c.save();c.shadowColor='#0209099c';c.shadowBlur=12;c.shadowOffsetY=4;
    polygon(c,[topL-6,top-5,topR+6,top-5,left+width+8,strike+1,left+width+7,bottom+7,left-7,bottom+7,left-8,strike+1],'#17262d');c.restore();
    const panel=grad(c,left,top,left+width*.73,strike,[[0,'#c0c7bd'],[.25,'#e9e8d8'],[.52,'#efead6'],[.78,'#d3d7ca'],[1,'#dcdcc9']]);
    polygon(c,[topL,top,topR,top,left+width,strike,left,strike],panel);
    c.save();c.clip();
    for(let k=0;k<4;k++){
      if(k%2===1)polygon(c,[topL+width*at(0)*k/4,top,topL+width*at(0)*(k+1)/4,top,left+lane*(k+1),strike,left+lane*k,strike],'#a7c4bc24')
    }
    let seed=98431;const noise=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
    for(let j=0;j<42;j++){
      const x=left+width*noise(),a=(noise()-.5)*lane*.88,dy=noise()*h*.2;
      c.beginPath();c.moveTo(x,top-dy);c.bezierCurveTo(x+a*.31,top+G.span*.36,x-a*.22,top+G.span*.63,x+a,strike+dy);
      c.strokeStyle=j%3?'#6f8a8020':'#ffffef45';c.lineWidth=.35+noise()*.55;c.stroke()
    }
    for(let j=0;j<Math.min(2200,width*G.span/120+190);j++){c.fillStyle=j%3?'#87988620':'#ffffed6b';c.fillRect(left+noise()*width,top+noise()*G.span,.53+noise(),.55+noise()*.57)}
    c.restore();
    for(let k=0;k<=4;k++){
      const x0=topL+width*at(0)*k/4,x1=left+lane*k,edge=k===0||k===4;
      line(c,x0,top,x1,strike,edge?'#a2987a':'#84928b',edge?2.1:1);
      if(!edge)line(c,x0+1.08,top,x1+1.1,strike,'#ffffedb3',.8);
    }
    const casing=grad(c,0,strike,0,bottom,[[0,'#5a675e'],[.17,'#283b38'],[.85,'#1e3338'],[1,'#111f2a']]);
    c.fillStyle=casing;c.fillRect(left-5,strike-1,width+10,depth+9);
    line(c,left-4,bottom+3,left+width+4,bottom+3,'#98856b',.85);
    for(let side=0;side<2;side++){
      const x=side===0?left-2.8:left+width+2.8;
      line(c,side===0?topL-2.8:topR+2.8,top,x,strike,'#e2c298',1.4);
      line(c,x,strike,x,bottom,'#b5a183',1.2);
    }
    G.keyWash=grad(c,0,strike,0,bottom,[[0,'#bfc4b5'],[.13,'#e6e5d4'],[.52,'#f4ecd5'],[.88,'#f0e4c8'],[1,'#d0c5ad']]);
    G.keyDark=grad(c,0,strike,0,bottom,[[0,'#abb9ac'],[.22,'#d9e0ce'],[.74,'#e8dfc5'],[1,'#c7b99c']]);
    G.noteG=grad(c,left,0,left+width,0,[[0,'#192a34'],[.33,'#2c4045'],[.66,'#202e37'],[1,'#1b2d3b']]);
  }
  function drawTile(c,n,state){
    const g=G,u=clamp(1-(n.at-state.flow)/state.look,0,1);if(n.at-state.flow>state.look+.02)return;
    const head=n.hit?g.strike:yAt(u),k=n.lane,cx=laneX(k,u),width=g.lane*.865*at(u),
      short=clamp(g.span*.108,14,43),tailU=clamp(1-(n.end-state.flow)/state.look,0,1);
    let height=n.hold?Math.max(3,head-yAt(tailU)+short*.42):short;
    const age=n.hit?state.time-n.hitTime:0,elapsed=n.hold?Math.max(0,state.flow-n.end)/state.speed:age;
    if(n.hit&&(!n.hold||state.flow>=n.end)){
      const f=clamp(elapsed/.105,0,1);if(f>=1)return;height*=1-f;
    }
    const left=cx-width/2,tail=head-height,r=clamp(width*.055,2,7);
    const a=n.hit&&(!n.hold||state.flow>=n.end)?Math.max(0,1-elapsed/.12):1;
    c.globalAlpha=a;
    if(height>3){
      round(c,left+1.1,tail+2.3,width,height,r);c.fillStyle='#29414242';c.fill();
      round(c,left,tail,width,height,r);c.fillStyle=g.noteG;c.fill();
      c.strokeStyle=n.hit?'#a5c6b5':'#52716e';c.lineWidth=.85;c.stroke();
      line(c,left+2.1,tail+Math.min(r+1,height*.45),left+2.1,head-Math.min(r+1,height*.45),'#7d929063',1);
    }
    const band=n.lane<2?state.m.bass:n.lane===2?state.m.mid:state.m.high;
    const tint=n.power>.7?'#efd49b':n.lane<2?'#d7b981':'#a8cdc0';
    if(n.hold&&height>10){
      const pad=Math.min(width*.12,9),mid=cx;
      line(c,mid,tail+3,mid,head-4,n.hit?'#cab887':'#798d84',.84);
      const steps=clamp(Math.floor(height/17),1,16);
      for(let j=1;j<steps;j++){
        const y=lerp(tail+3,head-3,j/steps),wide=(j%3===0?.39:.19)*pad;
        line(c,mid-wide,y,mid+wide,y,n.hit?'#e3d09c':'#92a094',.72);
      }
      line(c,left+pad,tail+2,left+width-pad,tail+2,'#bdc6ad65',1);
    }else if(height>12){
      const yy=tail+height*.44,rr=Math.min(width*.049,height*.15),mx=cx;
      polygon(c,[mx-rr,yy,mx,yy-rr*.56,mx+rr,yy,mx,yy+rr*.56],n.double?'#d2bb91':'#96a89d');
    }
    c.globalAlpha=a*(.69+.17*band+.11*n.power);line(c,left+width*.09,head-1.4,left+width*.91,head-1.4,tint,n.hit?2.8:2);
    c.globalAlpha=1;
  }
  function keybed(c,s){
    const g=G,{left,lane,strike,depth}=g,front=clamp(depth*.11,2.5,8);
    for(let k=0;k<4;k++){
      const x=left+lane*k+1,ww=lane-2,d=s.keys[k].press,v=s.keys[k].shine,drop=d*clamp(depth*.1,2.2,6.5);
      const top=strike+.4+drop*.60,heel=strike+depth+drop*.35,lip=Math.max(.9,front-drop*.73);
      round(c,x,top+1,ww,heel-top+lip,clamp(ww*.046,1,6));c.fillStyle='#9e9988';c.fill();
      round(c,x,top,ww,heel-top,clamp(ww*.046,1,6));c.fillStyle=d>.55?g.keyDark:g.keyWash;c.fill();
      // The fallboard shadow and sloping polished side change with travel.
      line(c,x+2,top+2,x+2,heel-3,'#fff9e0',1);
      line(c,x+ww-1.2,top+1,x+ww-1.2,heel-1,'#96a296',.89);
      line(c,x+3,heel-1.4,x+ww-3,heel-1.4,'#fff3cf',1.3);
      if(d>.018||v>.018){
        const lamp=grad(c,0,top,0,heel,[[0,'rgba(255,213,141,'+(.23*d+.21*v)+')'],[.5,'rgba(255,226,162,'+(.17*d)+')'],[1,'rgba(182,151,104,0)']]);
        c.fillStyle=lamp;c.fillRect(x+1,top+2,ww-2,heel-top-3);
      }
      c.globalAlpha=.22+.31*v;
      const mid=x+ww*.5,yy=heel-Math.min(12,depth*.22);
      line(c,mid-ww*.10,yy,mid+ww*.10,yy,'#867758',.84);c.globalAlpha=1;
    }
    // One continuous seam. A normal tile, an explicit measured accent hammer
    // or a touch can depress a cap. Ambient lighting alone never does.
    line(c,left,strike-2.2,left+g.width,strike-2.2,'#636750',3.7);
    line(c,left,strike-2.5,left+g.width,strike-2.5,'#f4d8a2',1.5);
    for(let k=0;k<4;k++){
      const kx=left+(k+.5)*lane,hit=s.keys[k].shine;if(hit<.018)continue;
      const half=lane*(.13+(1-hit)*.32);
      c.globalAlpha=hit*.79;line(c,kx-half,strike-2.7,kx+half,strike-2.7,'#fff4cd',1.9+hit);c.globalAlpha=1;
    }
  }
  function paint(c,state){
    if(!G)return;const g=G,{w,h}=g,m=state.m,soft=state.reduce?.43:1;
    c.clearRect(0,0,w,h);
    // The venue is outside the roll. Measured light glances off the side
    // balustrades, so it never obscures a tile or pretends to hit a key.
    const ambience=m.energy+m.bass*.32;if(ambience>.018){
      const r=Math.max(1,Math.min(h,g.width)*.82),cy=g.strike*.72;
      for(let side=-1;side<=1;side+=2){
        const cx=g.cx+side*g.width*.55,rim=c.createRadialGradient(cx,cy,0,cx,cy,r);
        const a=(.08*m.energy+(side<0?.19*m.bass:.20*m.high))*soft;
        rim.addColorStop(0,side<0?'rgba(228,177,105,'+a+')':'rgba(84,197,185,'+a+')');rim.addColorStop(1,'rgba(30,68,69,0)');
        c.fillStyle=rim;c.fillRect(cx-r,cy-r,r*2,r*2)
      }
    }
    c.drawImage(road,0,0,w,h);
    c.save();const topW=g.width*at(0);
    polygon(c,[g.cx-topW/2,g.top,g.cx+topW/2,g.top,g.left+g.width,g.strike,g.left,g.strike],'rgba(0,0,0,0)');c.clip();
    for(let k=0;k<4;k++){
      const v=k<2?m.bass:k===2?m.mid:m.high,shine=state.keys[k].shine;
      if(v+shine<.02)continue;
      c.globalAlpha=(.19*v+.18*shine)*soft;
      const x0=laneX(k,0),x1=laneX(k,1);
      polygon(c,[x0-g.lane*at(0)*.49,g.top,x0+g.lane*at(0)*.49,g.top,x1+g.lane*.49,g.strike,x1-g.lane*.49,g.strike],ink[k])
    }c.globalAlpha=1;
    for(let i=state.notes.length-1;i>=0;i--)drawTile(c,state.notes[i],state);
    c.restore();keybed(c,state);
    // Measured accents have their own short hammer at the contact line, not
    // a phantom falling tile. Flash the contact now, then retract the hammer.
    for(const e of state.ornaments){
      const f=e.age/e.life,p=1-f,x=laneX(e.lane,1),dy=Math.sin(f*1.57)*Math.min(9,g.lane*.12)*soft,
        y=g.strike-2-dy,ww=g.lane*(.13+.08*e.power),ht=Math.min(8,g.lane*.10)*(.75+p*.28),
        color=e.kind===2?'#79d5c7':e.kind===1?'#ded5a9':'#f4c98c';
      c.globalAlpha=clamp(p*1.15,0,1);
      polygon(c,[x-ww,y-ht,x-ww*.76,y-ht*1.25,x,y-ht*.47,x+ww*.76,y-ht*1.25,x+ww,y-ht,x,y+1],color);
      line(c,x-ww*.48,y-ht*.46,x,y,'#655d46',.8);c.globalAlpha=1;
    }
    // Secondary reflection below the keys. 40-bin detail is never fabricated.
    const bench=g.bottom+5;
    if(m.detail){
      const bins=m.detail.bands,W=g.width*.89,L=g.cx-W/2;
      for(let j=0;j<40;j++){const v=bins[j];if(v<.012)continue;
        const x=L+(j+.5)*W/40,len=(2+Math.min(11,h*.027)*v)*soft;
        c.globalAlpha=.28+.52*v;line(c,x,bench+1,x,bench+1+len,j<19?'#ecd3a2':'#82ccbf',Math.max(1,Math.min(2.2,W/168)));
      }c.globalAlpha=1;
    }
    if(state.pulse>.015){
      const p=state.pulse,a=1-p,r=p*.5;
      for(let side=-1;side<=1;side+=2){
        const x=g.cx+side*(a*g.width*.48),l=(.09+.15*p)*g.width;
        const x0=clamp(x-l/2,g.left,g.left+g.width),x2=clamp(x+l/2,g.left,g.left+g.width);
        c.globalAlpha=r*soft;line(c,x0,bench,x2,bench,'#f7d494',2.1);c.globalAlpha=1;
      }
    }
    for(const p of state.motes){
      const f=p.age/p.life;if(f>=1)continue;const x=laneX(p.lane,1)+g.lane*p.x+g.lane*p.drift*f*soft,
        y=g.strike-3-(Math.sin(f*Math.PI*.83)*p.height+f*.18)*Math.min(h*.078,38)*soft,r=clamp(g.lane*.029,.7,3.2)*(1-f*.66);
      c.globalAlpha=(1-f)*p.opacity*.82;polygon(c,[x-r,y,x,y-r*1.44,x+r,y,x,y+r*1.44],p.tint);c.globalAlpha=1;
    }
  }
  function laneAt(x,y){
    if(!G||y<G.top-4||y>G.bottom+4)return -1;
    const u=clamp((y-G.top)/G.span,0,1),width=G.width*at(u),pos=(x-G.cx)/width+.5;
    return pos>=0&&pos<1?Math.floor(pos*4):-1;
  }
  window.PianoFlowStage={resize,paint,laneAt};
})();
