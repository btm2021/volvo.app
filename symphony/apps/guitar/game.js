// Lacquered four-string instrument. The frets project in depth; the note heads
// are picks, paired by a brass bail for chords. No synthesized sounds or clock.
(() => {
  'use strict';
  const TAU=Math.PI*2,clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
  const laneColour=['#f19a83','#8dd4c0','#edc17c','#c3acdf'],marks=['Ⅰ','Ⅱ','Ⅲ','Ⅳ'];
  const riff=[0,2,1,3,2,0,1,2, 3,1,2,0,1,3,2,0];
  const bed=document.createElement('canvas');
  function y(u,h){return h*(.115+.653*(.22*u+.78*Math.pow(Math.max(0,u),1.60)))}
  function width(u,w){return w*(.19+.57*Math.pow(Math.max(.001,u),.88))}
  function x(k,u,w){return w*.5+((k+.5)/4-.5)*width(u,w)}
  function path(c,a,fill,stroke){
    c.beginPath();a.forEach(([x,y],i)=>i?c.lineTo(x,y):c.moveTo(x,y));c.closePath();
    if(fill){c.fillStyle=fill;c.fill()}if(stroke){c.strokeStyle=stroke;c.stroke()}
  }
  function bedArt(w,h,s){
    const d=Math.min(1,s);bed.width=Math.max(1,Math.round(w*d));bed.height=Math.max(1,Math.round(h*d));
    const c=bed.getContext('2d');c.setTransform(bed.width/w,0,0,bed.height/h,0,0);
    const lamp=c.createRadialGradient(w*.52,h*.47,2,w*.50,h*.54,Math.max(w,h)*.66);
    lamp.addColorStop(0,'#8d5543');lamp.addColorStop(.38,'#63423d');lamp.addColorStop(.72,'#372831');lamp.addColorStop(1,'#211c28');
    c.fillStyle=lamp;c.fillRect(0,0,w,h);
    let seed=19014;const n=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
    for(let i=0;i<126;i++){const a=n(),dx=(n()-.5)*w*.09;c.beginPath();c.moveTo(a*w,-5);
      c.bezierCurveTo(w*a+dx,h*.24,w*a-dx*.8,h*.64,w*a+dx*.32,h+5);
      c.strokeStyle=i%4?'#351e2c29':'#e8a57428';c.lineWidth=.5+n()*1.1;c.stroke()}
    for(const side of [-1,1]){
      c.save();c.translate(w*(.5+.49*side),h*.49);c.scale(side,1);const ax=Math.min(w*.36,h*.37),ay=h*.43;
      for(let k=0;k<5;k++){
        c.strokeStyle=k%2?'#321f2c':'#b1886e88';c.lineWidth=k===0?2.4:1;
        c.beginPath();c.ellipse(0,0,ax*(.85+k*.035),ay*(.85+k*.035),-.10,.42*Math.PI,1.58*Math.PI);c.stroke()}
      c.strokeStyle='#d4a78476';c.lineWidth=.9;
      for(let i=0;i<38;i++){const a=Math.PI*(.49+1.01*i/37),ca=Math.cos(a),sa=Math.sin(a);
        c.beginPath();c.moveTo(ca*ax*.91,sa*ay*.91);c.lineTo(ca*ax*(i%4?.94:.97),sa*ay*(i%4?.94:.97));c.stroke()}
      c.restore();
    }
    const top=y(0,h),bottom=y(1,h),a=width(0,w)*.5,b=width(1,w)*.5;
    const grain=c.createLinearGradient(w*.22,0,w*.81,h*.02);grain.addColorStop(0,'#37282b');grain.addColorStop(.4,'#57403b');grain.addColorStop(.7,'#3d3031');grain.addColorStop(1,'#2d252b');
    path(c,[[w*.5-a,top],[w*.5+a,top],[w*.5+b,bottom],[w*.5-b,bottom]],grain,'#c5a181');
    for(let i=0;i<21;i++){
      const f=(i+.4)/21-.5;c.strokeStyle=i%2?'#ede0ba0e':'#191a280f';
      c.beginPath();c.moveTo(w*.5+f*a*2,top);c.lineTo(w*.5+f*b*2,bottom);c.stroke()
    }
    for(let j=0;j<=11;j++){
      const u=j/11,fy=y(u,h),hw=width(u,w)*.5;
      c.fillStyle='#2a242b';c.fillRect(w*.5-hw,fy,hw*2,1.3+u*2.0);
      c.strokeStyle='#c0ab92';c.lineWidth=.7+u*1.05;c.beginPath();c.moveTo(w*.5-hw,fy);c.lineTo(w*.5+hw,fy);c.stroke();
      if(j===4||j===6||j===8){const v=(j-.48)/11,yy=y(v,h),r=2.2+u*4.0;
        path(c,[[w*.5-r,yy],[w*.5,yy-r*.65],[w*.5+r,yy],[w*.5,yy+r*.65]],'#d4b98d')}
    }
    for(let i=0;i<4;i++){
      c.lineWidth=1.2+i*.28;c.strokeStyle='#bab5a190';c.beginPath();c.moveTo(x(i,0,w),top);
      c.lineTo(x(i,1,w),bottom);c.stroke();
    }
    c.textAlign='center';c.fillStyle='#e7cca6';c.font='small-caps '+clamp(w*.021,10,16)+'px Georgia,serif';
    c.fillText('L U T H I E R   •   I V',w*.5,h*.068);
  }
  function pick(c,cx,cy,ww,hh,tint,lane){
    c.save();c.translate(cx,cy);c.fillStyle='#1e1921c7';c.beginPath();c.ellipse(0,hh*.74,ww*.66,hh*.28,0,0,TAU);c.fill();
    c.fillStyle=tint;c.strokeStyle='#e3d2ba';c.lineWidth=Math.max(.85,ww*.038);c.beginPath();
    c.moveTo(0,hh);c.bezierCurveTo(-ww*.41,hh*.6,-ww*1.07,-hh*.15,-ww*.72,-hh*.60);
    c.bezierCurveTo(-ww*.44,-hh,ww*.46,-hh,ww*.72,-hh*.6);c.bezierCurveTo(ww*1.02,-hh*.14,ww*.47,hh*.64,0,hh);
    c.closePath();c.fill();c.stroke();
    c.beginPath();c.moveTo(-ww*.47,-hh*.45);c.quadraticCurveTo(0,-hh*.72,ww*.46,-hh*.42);
    c.strokeStyle='#fff8dfad';c.lineWidth=Math.max(1,ww*.048);c.stroke();
    if(ww>8){c.fillStyle='#342936';c.textAlign='center';c.textBaseline='middle';
      c.font='bold '+Math.max(7,ww*.64)+'px Georgia,serif';c.fillText(marks[lane],0,0)}
    c.restore();
  }
  function paint(c,f){
    const {W:w,H:h,now,lead,notes,flashes,m,reduce}=f;c.globalAlpha=1;c.drawImage(bed,0,0,w,h);
    const soft=reduce?.43:1,bar=y(1,h),hw=width(1,w)*.51;
    // Measured spectrum rides the strings. 3-band packets never invent 40 bins.
    c.lineCap='round';
    for(let k=0;k<4;k++){
      const broad=[m.bass,m.mid,m.mid,m.high][k];
      c.beginPath();for(let j=0;j<=22;j++){
        const u=j/22,q=m.detail?m.detail.bands[Math.min(39,Math.round(39*u))]:broad;
        const bend=Math.sin(Math.PI*u)*Math.sin(j*1.1+k+now*.013)*(q*.9+flashes[k]*1.5+(f.held[k]?.48:0)+m.pulse*.6)*soft*Math.min(w*.012,6);
        const xx=x(k,u,w)+bend,yy=y(u,h);if(!j)c.moveTo(xx,yy);else c.lineTo(xx,yy)
      }
      c.globalAlpha=.28+.48*broad+.22*flashes[k];c.strokeStyle=laneColour[k];c.lineWidth=.95+.8*m.pulse;c.stroke()
    }c.globalAlpha=1;
    // Target nut: the bottom tip of each pick meets this physical brass strip.
    c.fillStyle='#110e1ad9';c.fillRect(w*.5-hw,bar-1,hw*2,8);
    c.fillStyle='#d9b98c';c.fillRect(w*.5-hw,bar-2,hw*2,2.2);
    for(let i=notes.length-1;i>=0;i--){
      const n=notes[i],u=Math.min(1.13,1-(n.at-now)/lead);
      if(u<-.025)continue;
      const at=n.status==='holding'?1:Math.max(0,u),fy=y(at,h),ww=clamp(width(at,w)*.095,4,43),hh=clamp(h*(.011+.015*at),3,14);
      if(n.chord){
        const a=Math.log2(n.mask&-n.mask)|0,b=31-Math.clz32(n.mask);
        c.lineWidth=Math.max(2,ww*.23);c.strokeStyle='#392c30';c.beginPath();c.moveTo(x(a,at,w),fy-hh*.3);c.lineTo(x(b,at,w),fy-hh*.3);c.stroke();
        c.lineWidth=Math.max(1,ww*.12);c.strokeStyle='#f5db99';c.stroke()
      }
      for(let k=0;k<4;k++)if(n.mask&(1<<k)){
        const fx=x(k,at,w);
        if(n.hold){
          const tail=clamp(1-(n.end-now)/lead,0,1),tx=x(k,tail,w),ty=y(tail,h),s=ww*.28;
          c.globalAlpha=n.status==='holding'?.85:.52;
          path(c,[[fx-s,fy],[tx-s*.6,ty],[tx+s*.6,ty],[fx+s,fy]],laneColour[k]);
          c.globalAlpha=1;c.lineWidth=1.2;c.strokeStyle='#f7dec2';c.beginPath();c.moveTo(tx-s*.67,ty);c.lineTo(tx+s*.67,ty);c.stroke()
        }
        pick(c,fx,fy-hh,ww,hh,laneColour[k],k);
      }
    }
    for(let k=0;k<4;k++){
      const t=flashes[k]+(f.held[k]?.12:0);if(t<.02)continue;
      const xx=x(k,1,w);c.globalAlpha=t*.62;c.strokeStyle=laneColour[k];c.lineWidth=1.4;
      c.beginPath();c.ellipse(xx,bar,Math.min(30,w*.060)*(1+.25*(1-t)),3+4*t,0,0,TAU);c.stroke();
      // A pluck travels back up its own string from the brass bridge.
      const at=clamp(1-(1-clamp(flashes[k],0,1))*.26,.74,1),px=x(k,at,w),py=y(at,h);
      c.globalAlpha=Math.min(.84,flashes[k]*.80)*soft;c.strokeStyle='#ffebc8';c.lineWidth=1.8;
      c.beginPath();c.moveTo(px-3.3,py);c.quadraticCurveTo(px,py-3.4,px+3.3,py);c.stroke()
    }c.globalAlpha=1;
  }
  window.openLaneInstrument({practiceBpm:100,sweep:true,wrongKey:false,
    autoHint:'Đàn tự gảy và giữ dây theo bài. Chọn Chơi tay để vào đàn.',
    hint:'Gõ, quét hai dây cho hợp âm hoặc giữ nốt có đuôi.',
    pattern(index){
      const t=((index%16)+16)%16,lane=riff[t];
      if(t===3||t===11){const left=Math.min(2,lane);return {mask:3<<left}}
      return {mask:1<<lane,beats:t===5||t===13?.82:0};
    },laneAt(px,py,w,h){
      if(py<h*.13)return -1;
      const u=clamp(Math.pow(Math.max(0,(py/h-.115)/.653),1/1.45),0,1),ww=width(u,w),v=(px-w*.5)/ww+.5;
      return v<0||v>=1?-1:Math.floor(v*4)
    },paint,refit:bedArt});
})();
