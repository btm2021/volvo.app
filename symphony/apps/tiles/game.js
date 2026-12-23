// An illustrated piano roll on warm paper. Eight collected tiles fill a phrase;
// the black note's leading foot, rather than its center, lands on the narrow rule.
(() => {
  'use strict';
  const cap=(v,a,b)=>Math.max(a,Math.min(b,v)),TAU=Math.PI*2;
  const paths=[
    [0,1,2,1,3,2,1,0],[1,3,2,0,1,2,3,2],[3,1,0,2,1,3,2,0],[0,2,1,3,2,0,1,3]
  ];
  const bed=document.createElement('canvas');
  const flower=(c,x,y,r,fill,tilt=0)=>{
    c.save();c.translate(x,y);c.rotate(tilt);c.fillStyle=fill;
    c.beginPath();for(let k=0;k<5;k++){
      const a=TAU*k/5-.5*Math.PI;
      c.moveTo(0,0);c.quadraticCurveTo(Math.cos(a-.74)*r*.72,Math.sin(a-.74)*r*.72,Math.cos(a)*r,Math.sin(a)*r);
      c.quadraticCurveTo(Math.cos(a+.74)*r*.72,Math.sin(a+.74)*r*.72,0,0)
    }c.fill();c.fillStyle='#e4bd7a';c.beginPath();c.arc(0,0,r*.18,0,TAU);c.fill();c.restore();
  };
  const left=w=>w*.09,cw=w=>w*.82/4,line=h=>h*.80,entry=h=>h*.115;
  function cached(w,h,dpr){
    const d=Math.min(1,dpr);bed.width=Math.max(1,Math.round(w*d));bed.height=Math.max(1,Math.round(h*d));
    const c=bed.getContext('2d');c.setTransform(bed.width/w,0,0,bed.height/h,0,0);
    c.fillStyle='#5e776c';c.fillRect(0,0,w,h);
    const paper=c.createLinearGradient(0,0,w,h);paper.addColorStop(0,'#f6eed8');paper.addColorStop(.47,'#dbe2cf');paper.addColorStop(1,'#e8dcc5');
    c.fillStyle=paper;c.fillRect(w*.018,0,w*.964,h);
    let seed=70713;const noise=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
    for(let i=0;i<Math.max(380,w*h/420);i++){c.fillStyle=i%2?'#556b6420':'#fff8e780';c.fillRect(noise()*w,noise()*h,.5+noise()*1.48,.6+noise())}
    for(let k=0;k<4;k++){
      const xx=left(w)+k*cw(w);
      if(k%2===0){c.fillStyle='#ffffff1f';c.fillRect(xx,entry(h),cw(w),h-entry(h))}
      c.strokeStyle='#7a8b7966';c.lineWidth=.9;c.beginPath();c.moveTo(xx,entry(h));c.lineTo(xx,h);c.stroke();
      c.fillStyle='#6b7e6b';c.textAlign='center';c.font='italic '+cap(w*.024,10,17)+'px Georgia,serif';c.fillText(['i','ii','iii','iv'][k],xx+cw(w)*.50,h*.087)
    }
    c.beginPath();c.moveTo(left(w)+4*cw(w),entry(h));c.lineTo(left(w)+4*cw(w),h);c.stroke();
    // Printed plant studies occupy the margins, never masquerade as playable notes.
    for(const side of [-1,1]){
      const x=side<0?w*.052:w*.948;c.strokeStyle='#85947d';c.lineWidth=1;
      c.beginPath();c.moveTo(x,h*.21);c.bezierCurveTo(x+side*5,h*.38,x-side*8,h*.56,x,h*.79);c.stroke();
      for(let i=0;i<9;i++){
        const y=h*(.25+i*.056),l=Math.min(w*.025,13)*(1-(i%3)*.08),sign=i%2?1:-1;
        c.fillStyle=i%3?'#8ca18c88':'#b0aa859d';c.beginPath();c.moveTo(x,y);c.quadraticCurveTo(x+l*sign,y-l*.42,x+l*sign,y-l*1.35);
        c.quadraticCurveTo(x+l*.15*sign,y-l*.85,x,y);c.fill()
      }
    }
    c.strokeStyle='#a9a486';c.beginPath();c.moveTo(left(w),entry(h));c.lineTo(w-left(w),entry(h));c.stroke();
  }
  function tile(c,x,bottom,w,height,n,pressed,accent){
    const y=bottom-height,r=Math.min(8,w*.10,height*.18);
    // Continuous dark ceramic body with a leaf engraving and gold foot.
    c.fillStyle='#253e3c2c';c.fillRect(x+1.8,y+2,w,height);
    c.fillStyle=pressed?'#305d54':(n.index%8===0?'#20333d':'#233d3c');
    c.beginPath();c.moveTo(x+r,y);c.lineTo(x+w-r,y);c.quadraticCurveTo(x+w,y,x+w,y+r);
    c.lineTo(x+w,bottom-r);c.quadraticCurveTo(x+w,bottom,x+w-r,bottom);c.lineTo(x+r,bottom);
    c.quadraticCurveTo(x,bottom,x,bottom-r);c.lineTo(x,y+r);c.quadraticCurveTo(x,y,x+r,y);c.fill();
    c.strokeStyle='#639084';c.lineWidth=1;c.stroke();
    c.fillStyle=pressed?'#ffe29d':accent?'#ecc78c':'#acd0af';c.fillRect(x+w*.14,bottom-3.8,w*.72,2.2);
    if(n.hold){
      c.strokeStyle='#a5c7a9';c.lineWidth=1.2;c.setLineDash([2,5]);c.beginPath();c.moveTo(x+w*.50,y+r);c.lineTo(x+w*.50,bottom-r*2);c.stroke();c.setLineDash([]);
      const step=Math.max(18,w*.42);
      c.strokeStyle='#90b19b';for(let i=0;i<Math.min(6,Math.floor(height/step));i++){
        const yy=Math.min(bottom-r*1.5,y+step*.45+i*step),side=i%2?1:-1;c.beginPath();c.moveTo(x+w*.5,yy+2);
        c.quadraticCurveTo(x+w*(.5+.12*side),yy-1,x+w*(.5+.16*side),yy-7);c.stroke()}
    }else if(height>12){
      const rr=Math.min(w*.15,height*.26);flower(c,x+w*.5,y+height*.47,rr,accent?'#dfbc83':'#9fbba5',(n.index%5)*.34);
    }
  }
  function draw(c,f){
    const {W:w,H:h,now,lead,notes,m,held,flashes,rec,reduce}=f;c.globalAlpha=1;c.drawImage(bed,0,0,w,h);
    const l=left(w),key=cw(w),yBeat=line(h),top=entry(h),range=yBeat-top,soft=reduce?.38:1;
    c.save();c.beginPath();c.rect(l,top,key*4,h*.763);c.clip();
    // Fine staff ornaments take their shape from individual frequency bins when available.
    if(m.energy>.02||m.detail){
      c.strokeStyle='#649387';c.lineWidth=1;const bands=m.detail?.bands,count=bands?39:14;
      for(let a=0;a<3;a++){c.globalAlpha=soft*(.13+.14*m.energy);c.beginPath();
        for(let i=0;i<=count;i++){
          const u=i/count,v=bands?bands[i]:u<.33?m.bass:u<.67?m.mid:m.high;
          const y=h*(.42+a*.048)+Math.sin(u*TAU*1.1+a*.7)*h*(.009+.041*v)*soft;
          if(i)c.lineTo(l+4*key*u,y);else c.moveTo(l,y)
        }c.stroke()}
    }
    c.globalAlpha=1;
    for(let k=0;k<4;k++){
      if(flashes[k]<.02&&!held[k])continue;c.fillStyle='#89ac8d';
      c.globalAlpha=(.06+.17*flashes[k]);c.fillRect(l+k*key,top,key,h*.76)
    }c.globalAlpha=1;
    c.fillStyle='#aaa887';c.fillRect(l,yBeat-3,4*key,6);c.fillStyle='#fff3cb';c.fillRect(l,yBeat-1.8,4*key,2.5);
    for(let i=notes.length-1;i>=0;i--){
      const n=notes[i],k=31-Math.clz32(n.mask),u=1-(n.at-now)/lead;
      if(u<-.02)continue;
      const live=n.status==='holding',bt=live?yBeat:top+u*range;
      const short=cap(range*.119,16,47),end=top+(1-(n.end-now)/lead)*range;
      const height=n.hold?Math.max(9,bt-end+short*.45):short;
      tile(c,l+key*k+key*.065,bt,key*.87,height,n,live,n.index%8===0)
    }
    // An ink bloom opens exactly where the played tile touches the ivory line;
    // the engraved foot stays lit for the full duration of a held tile.
    for(let k=0;k<4;k++){
      const v=cap(flashes[k],0,1);if(v<=.02&&!held[k])continue;
      const xx=l+(k+.5)*key,span=Math.min(key*.36,32);
      c.fillStyle='#4c7768';c.globalAlpha=held[k]?.85:v*.72;
      c.fillRect(xx-span,yBeat-2,span*2,3);
      if(v>.02){
        const bloom=(1-v)*soft;
        c.globalAlpha=v*.84;flower(c,xx,yBeat-3-bloom*Math.min(16,h*.029),Math.min(10,key*.12)*(.55+bloom),'#456e5c',k*.36);
      }
    }
    c.restore();c.globalAlpha=1;
    // The score collects an eight-petal border per completed phrase.
    const filled=rec.hits%8,rr=cap(Math.min(w,h)*.013,3.3,7);
    for(let i=0;i<8;i++){const xx=w*.5+(i-3.5)*rr*2.45,yy=h*.029;
      if(i<filled)flower(c,xx,yy,rr,'#557c69',i*.29);
      else{c.strokeStyle='#82937d88';c.lineWidth=.8;c.beginPath();c.arc(xx,yy,rr*.42,0,TAU);c.stroke()}}
  }
  window.openLaneInstrument({practiceBpm:92,releaseAccent:true,wrongKey:true,sweep:false,
    autoHint:'Phím tự hạ theo nhịp, hoa nở ở vạch ngà. Chọn Chơi tay để chơi.',
    hint:'Chạm chân phím đen tại vạch ngà. Phím dài: giữ rồi nhả.',
    progress:r=>'Ô nhạc '+(1+Math.floor(r.hits/8))+' · '+r.hits%8+'/8',
    pattern(i){const p=paths[Math.floor(i/8)%paths.length],k=i%8;return {mask:1<<p[k],beats:k===6?.98:k===2?.65:0}},
    laneAt(x,y,w,h){if(y<h*.115)return -1;const k=Math.floor((x-left(w))/cw(w));return k<0||k>3?-1:k},
    paint:draw,refit:cached});
})();
