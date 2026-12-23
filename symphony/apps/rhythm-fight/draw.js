// Screen-printed shapes, jointed characters and a time ruler. The scenery is
// painted once per size; the same per-frame FFT drives the amps and clothing.
window.FjordDuelArt=(()=>{
  const ink='#17192e',cream='#fff0cc',mint='#89ded6',sun='#ffd06d',tau=Math.PI*2;
  const clip=(x,a=0,b=1)=>Math.max(a,Math.min(b,x));
  function path(c,pts,fill,stroke=ink,weight=2){
    c.beginPath();c.moveTo(pts[0],pts[1]);for(let i=2;i<pts.length;i+=2)c.lineTo(pts[i],pts[i+1]);
    c.closePath();if(fill){c.fillStyle=fill;c.fill();}if(stroke){c.strokeStyle=stroke;c.lineWidth=weight;c.stroke();}
  }
  function dot(c,x,y,r,fill,stroke,weight=2){
    c.beginPath();c.arc(x,y,Math.max(.15,r),0,tau);if(fill){c.fillStyle=fill;c.fill();}if(stroke){c.strokeStyle=stroke;c.lineWidth=weight;c.stroke();}
  }
  function bone(c,pts,col,width){
    c.beginPath();c.moveTo(pts[0],pts[1]);for(let i=2;i<pts.length;i+=2)c.lineTo(pts[i],pts[i+1]);
    c.lineCap=c.lineJoin='round';c.strokeStyle=ink;c.lineWidth=width+4;c.stroke();c.strokeStyle=col;c.lineWidth=width;c.stroke();
  }
  function text(c,t,x,y,size,col,max){c.fillStyle=col;c.textAlign='center';c.font='800 '+size+'px system-ui';c.fillText(t,x,y,max);}
  function pulse(now,at,length){const p=(now-at)/length;return p>=0&&p<1?Math.sin(Math.PI*p):0;}
  function actor(c,a,d,sw,f){
    // Espresso courier: earcups, sash, taped gloves and split-sole shoes.
    c.save();c.rotate(-.15*d+.09*a+sw*.29);
    bone(c,[-5,-35,-17-5*d,-17,-21-10*a,0],'#374458',8);
    bone(c,[3,-35,11+8*a,-19,13+9*a,0],'#69898d',9);
    path(c,[-25-8*a,-5,-15-8*a,-5,-9-8*a,0,-8-8*a,3,-27-8*a,3],cream);
    path(c,[8+8*a,-5,18+8*a,-4,26+8*a,1,25+8*a,4,7+8*a,4],cream);
    const scarf=6*f.mid+5*f.bassLift;
    path(c,[0,-63,-9,-56,-27-6*a,-58+scarf,-42-5*a,-51+scarf,-31,-65+scarf,-35,-70+scarf,-13,-66],mint);
    path(c,[-8,-62,2,-67,14,-59,15,-42,4,-33,-11,-38,-16,-52],'#e77a55');
    path(c,[-7,-61,0,-58,10,-60,6,-52,-1,-50],cream);
    bone(c,[-10,-56,-22-3*d,-43,-19,-37],'#cf624b',7);dot(c,-19,-37,6.1,mint,ink);
    const fistX=22+a*28;
    bone(c,[9,-55,16+a*9,-50-a*4,fistX,-57-a*6],cream,7);
    path(c,[fistX-4,-62-a*6,fistX+5,-66-a*6,fistX+12,-62-a*6,fistX+12,-55-a*6,fistX+5,-51-a*6,fistX-4,-53-a*6],mint);
    c.save();c.translate(a*2,-d*1.5);
    path(c,[-3,-90,8,-89,15,-82,14,-77,17,-74,11,-72,8,-65,1,-63,-8,-68,-12,-80], '#c18573');
    path(c,[-12,-73,-16,-84,-11,-91,-16,-91,-7,-98,9,-95,17,-90,11,-84,1,-86,-5,-81,-6,-72],ink);
    c.strokeStyle=sun;c.lineWidth=3;c.beginPath();c.arc(-2,-81,10,3.45,5.95);c.stroke();
    dot(c,-9,-77,5.3,'#f5ba68',ink,1.5);bone(c,[5,-79,10,-80],ink,1);
    c.restore();c.restore();
  }
  function robot(c,round,tint,wind,flinch,f){
    // Each opponent has a different readable silhouette: monitor, brass, conductor.
    c.save();c.rotate(-.12*wind+.16*flinch);
    bone(c,[-10,-29,-17,-14,-19,1],'#69768b',8);bone(c,[10,-29,17,-13,17,1],'#777a91',8);
    path(c,[-27,-3,-13,-5,-11,3,-30,4],cream);path(c,[10,-3,22,-5,29,2,26,4,10,4],cream);
    const shell=round===0?[-20,-77,16,-81,26,-61,21,-33,2,-27,-23,-35,-28,-55]:
      round===1?[-23,-70,4,-84,24,-74,30,-49,19,-28,-18,-30,-30,-51]:
      [-26,-75,0,-86,29,-73,25,-38,7,-24,-24,-33,-32,-52];
    path(c,shell,tint,ink,3);
    if(round===1){path(c,[-20,-67,-37,-69,-48,-80,-48,-55,-37,-60,-23,-58],sun);path(c,[17,-68,29,-74,36,-86,40,-67,30,-61,19,-58],cream);}
    if(round===2){path(c,[-23,-79,-32,-101,-14,-94,-5,-108,5,-91,25,-98,20,-78],sun);dot(c,-4,-99,2.1,cream);}
    dot(c,-2,-53,18,ink,'#f9e1b5',2);dot(c,-2,-53,13+2*f.bass,tint);dot(c,-2,-53,7+3*f.pulse,'#292c47',ink,1.4);
    path(c,[-17,-73,-8,-71,-6,-68,-18,-69],cream,null);path(c,[-2,-73,11,-75,9,-70,-1,-69],cream,null);
    bone(c,[-24,-57,-34-7*wind,-50-7*wind,-36-18*wind,-55-7*wind],tint,7);
    dot(c,-38-18*wind,-54-7*wind,7,round===0?cream:mint,ink);bone(c,[23,-56,31,-44,28,-36],tint,7);
    c.restore();
  }
  function create(canvas){
    const c=canvas.getContext('2d'),back=document.createElement('canvas'),b=back.getContext('2d');
    let w=1,h=1,ground=1,railY=1,scale=1,p1=0,p2=0;
    const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
    function resize(width,height){
      if(!width||!height)return;w=width;h=height;
      const d=Math.min(devicePixelRatio||1,1.5,Math.sqrt(1340000/(w*h)));
      canvas.width=Math.max(1,Math.round(w*d));canvas.height=Math.max(1,Math.round(h*d));c.setTransform(canvas.width/w,0,0,canvas.height/h,0,0);
      back.width=w;back.height=h;
      const keyH=h<240?45:58;railY=h-keyH-13;ground=Math.max(36,railY-Math.min(52,Math.max(20,h*.10)));
      p1=w*.255;p2=w*.73;
      scale=Math.max(.25,Math.min(w*.32,(ground-39)*.82,195)/100);
      const g=b.createLinearGradient(0,0,w*.35,ground);g.addColorStop(0,'#272b49');g.addColorStop(.56,'#3e4862');g.addColorStop(1,'#705b70');b.fillStyle=g;b.fillRect(0,0,w,h);
      b.save();b.beginPath();b.rect(0,0,w,ground);b.clip();
      dot(b,w*.81,ground*.51,Math.min(w*.26,ground*.42),'#ce8975');
      b.fillStyle='rgba(255,225,177,.17)';for(let j=0;j<14;j++)for(let i=0;i<22;i++){const xx=w*.60+i*w*.021,yy=ground*.10+j*ground*.045;b.fillRect(xx+(j%2)*2,yy,1.7,1.7);}
      for(let i=0;i<19;i++){
        const x=i*w/17,base=ground*.86,top=ground*(.52+.085*Math.sin(i*2.4)+.043*Math.cos(i*1.15)),bw=w*.064;
        path(b,[x-2,base,x-2,top+3,x+bw*.24,top+3,x+bw*.24,top-3,x+bw,top,x+bw,base],'#39415b',null);
        b.fillStyle='#85849a';b.fillRect(x+3,top+7,Math.max(2,bw*.19),1.7);
      }
      b.strokeStyle='#20283d';b.lineWidth=1.4;b.beginPath();b.moveTo(0,ground*.31);b.quadraticCurveTo(w*.43,ground*.55,w,ground*.15);b.stroke();
      b.restore();
      path(b,[0,ground-12,w,ground-21,w,h,0,h],'#30334a',null);
      b.strokeStyle='#555668';b.lineWidth=1;for(let i=-5;i<12;i++){b.beginPath();b.moveTo(w*.47,ground-17);b.lineTo(w*i/5,h);b.stroke();}
      path(b,[0,ground-6,w,ground-12,w,ground-7,0,ground],mint,null);
      b.fillStyle='#171c33';b.fillRect(0,railY-10,w,20);
    }
    function rail(s,now){
      const grid=s.grid,hit=w*.23,dy=railY,sp=Math.min(w*.20,99),sy=Math.max(8,Math.min(12,h*.045));
      c.strokeStyle='#6c7181';c.lineWidth=1.6;c.beginPath();c.moveTo(0,dy);c.lineTo(w,dy);c.stroke();
      if(grid?.locked && grid.source!=='waiting'){
        for(const n of s.notes){
          if(n.kind==='-')continue;
          const x=hit+(n.timeMs-now)/grid.periodMs*sp;if(x<-sy||x>w+sy)continue;
          const col=n.kind==='H'?sun:mint;c.globalAlpha=n.done ? .30 : .95;
          path(c,[x-sy,dy-sy*.72,x+sy*.75,dy-sy*.72,x+sy,dy+sy*.72,x-sy*.76,dy+sy*.72],col,ink,2);
          text(c,n.kind==='H'?'✦':'»',x,dy+sy*.37,sy*1.36,ink,2*sy);c.globalAlpha=1;
        }
      }else{text(c,'TỰ DO   ·   CHỜ NHỊP',w*.63,dy+3,10,'#c1c5d0',w*.6);}
      c.strokeStyle=cream;c.lineWidth=2;c.strokeRect(hit-sy-2,dy-sy-3,sy*2+4,sy*2+6);
      path(c,[hit-4,dy-sy-7,hit+4,dy-sy-7,hit,dy-sy-3],cream,null);
    }
    function paint(s,f,now){
      c.drawImage(back,0,0,w,h);c.lineJoin=c.lineCap='round';
      const a=pulse(now,s.hitAt,305),d=pulse(now,s.dodgeAt,365),sw=pulse(now,s.specialAt,460);
      const hurt=pulse(now,s.hurtAt,280),hit=pulse(now,s.foeHitAt,250);
      const grid=s.grid,period=grid?.periodMs||550;
      const ev=grid?.locked?s.notes.find(n=>n.kind==='E'&&!n.done&&n.timeMs>=now-142):null;
      const warn=ev?clip(1-(ev.timeMs-now)/(period*1.25)):0;
      const actorX=p1+a*(p2-p1)*.30-d*scale*13,oppX=p2+hit*scale*4;
      // Speaker-front paint: 40 real stitches if available; older hosts get
      // three long seams. Silence never synthesizes a spectrum.
      const bins=f.detail?.bands;
      if(bins){const span=w/40;for(let i=0;i<40;i++){const z=bins[i];if(z<.024)continue;c.fillStyle='rgba(161,220,211,'+(.13+.55*z)+')';c.fillRect(i*span,ground+1,(span*.76),2+Math.sqrt(z)*10*scale);}}
      else{for(let i=0;i<3;i++){const z=i===0?f.bass:i===1?f.mid:f.high;if(z<.03)continue;c.fillStyle='rgba(255,209,109,'+z*.68+')';c.fillRect(w*(.04+.32*i),ground+2,w*.25*(.3+.7*z),2+3*z);}}
      for(const x of [actorX,oppX]){c.fillStyle='#1e2134bb';c.beginPath();c.ellipse(x,ground+2,28*scale,5*scale,0,0,tau);c.fill();}
      if(warn>0){
        const x=p2-(p2-p1)*warn,gain=warn*.55+.14;
        c.strokeStyle='rgba(126,234,227,'+gain+')';c.lineWidth=2.5*scale;c.beginPath();
        c.moveTo(x+13*scale,ground-50*scale);c.quadraticCurveTo(x-12*scale,ground-29*scale,x+12*scale,ground-4*scale);c.stroke();
        path(c,[x+10*scale,ground-32*scale,x,ground-28*scale,x+9*scale,ground-23*scale],mint,null);
      }
      c.save();c.translate(actorX,ground-12*scale*d+hurt*2*scale);c.scale(scale,scale);actor(c,a,d,sw,f);c.restore();
      c.save();c.translate(oppX,ground+scale*Math.min(3,f.pulse*3));c.scale(scale*(s.round===2?1.10:1),scale*(s.round===2?1.10:1));robot(c,s.round,s.profile.tint,warn,hit,f);c.restore();
      if(sw>.025){
        c.save();c.translate((actorX+oppX)/2,ground-scale*45);
        for(let j=0;j<3;j++){c.strokeStyle=j===1?mint:sun;c.globalAlpha=sw*(j===1 ? .63 : .80);c.lineWidth=(3-j*.55)*scale;c.beginPath();c.ellipse(0,0,Math.max(8,(oppX-actorX)*(.48+j*.08)),scale*(11+j*5),-.26,.4+j*.45,4.35+j*.24);c.stroke();}c.restore();
      }else if(a>.2){
        const xx=actorX+scale*(28+a*18),yy=ground-54*scale;c.strokeStyle='rgba(255,207,108,'+a*.75+')';c.lineWidth=scale*2;
        c.beginPath();c.moveTo(xx,yy);c.lineTo(xx+scale*(7+a*(reduced?10:20)),yy-2*scale);c.stroke();
      }
      const age=now-s.messageAt;
      if(age>=0&&age<950 && s.mode!=='end'){
        c.save();c.globalAlpha=clip((950-age)/170);const size=clip(scale*14,11,23),x=w*.50,y=Math.max(53,ground-scale*102);
        c.font='800 '+size+'px system-ui';const tw=Math.min(w*.79,c.measureText(s.message).width+20);
        path(c,[x-tw/2,y-size*.91,x+tw/2+3,y-size*.91,x+tw/2,y+5,x-tw/2-3,y+5],ink,null);
        text(c,s.message,x,y,size,cream,w*.76);c.restore();
      }
      rail(s,now);
    }
    return {resize,paint};
  }
  return {create};
})();
