// Transparent glass over the painted street. All positions are normalized; a resize
// keeps a falling drop attached to the same pavement, including when the player hides.
window.FjordRainArt=(() => {
  const ink=['252,201,142','155,224,215','207,187,240','171,198,211'];
  const x=[.20,.50,.80],y=[.755,.665,.785], tau=2*Math.PI;
  const rgba=(i,a)=>'rgba('+ink[i]+','+Math.max(0,Math.min(.95,a))+')';
  function pearl(i){
    const layer=document.createElement('canvas');layer.width=layer.height=96;
    const c=layer.getContext('2d'),g=c.createRadialGradient(48,48,0,48,48,48);
    g.addColorStop(0,rgba(i,.89));g.addColorStop(.20,rgba(i,.52));g.addColorStop(.55,rgba(i,.15));g.addColorStop(1,rgba(i,0));
    c.fillStyle=g;c.fillRect(0,0,96,96);return layer;
  }
  function create(canvas,buttons){
    const ctx=canvas.getContext('2d'),halos=ink.map((_,i)=>pearl(i));
    let w=0,h=0,rx=0,ry=0,unit=1;
    function resize(width,height){
      if(width<1 || height<1)return;
      w=width;h=height;
      const dpr=Math.min(devicePixelRatio||1,1.5,Math.sqrt(1410000/(w*h)));
      canvas.width=Math.max(1,Math.round(w*dpr));canvas.height=Math.max(1,Math.round(h*dpr));
      ctx.setTransform(canvas.width/w,0,0,canvas.height/h,0,0);
      rx=Math.min(w*.125,h*.24,144);ry=Math.max(7,Math.min(h*.035,rx*.32));
      unit=Math.max(.65,Math.min(1.6,Math.sqrt(w*h)/530));
      buttons.forEach((b,i)=>{
        const hitH=Math.max(50,ry*3.6);
        Object.assign(b.style,{left:(x[i]*100)+'%',top:(y[i]*h+ry*.66)+'px',width:Math.max(56,rx*2.1)+'px',height:hitH+'px'});
        b.style.setProperty('--pool',rgba(i,.94));
      });
    }
    function halo(i,px,py,width,height,a){
      if(a<.014)return;
      ctx.globalAlpha=Math.min(.88,a);ctx.drawImage(halos[i],px-width*.5,py-height*.5,width,height);ctx.globalAlpha=1;
    }
    function arc(cx,cy,wide,high,alpha,i,line=1,a=0,b=tau){
      ctx.lineWidth=line*unit;ctx.strokeStyle=rgba(i,alpha);
      ctx.beginPath();ctx.ellipse(cx,cy,Math.max(.1,wide),Math.max(.1,high),0,a,b);ctx.stroke();
    }
    function dropsRain(list){
      ctx.lineCap='round';
      for(const d of list){
        if(d.t<0)continue;
        const p=Math.min(1,d.t/d.flight),fall=p*(.48+.52*p);
        const px=(d.x0+(d.x-d.x0)*p)*w,py=(d.y0+(d.y-d.y0)*fall)*h;
        const length=(3.5+8*d.weight+6*p)*unit;
        const width=(.55+d.weight*.96)*unit;
        ctx.lineWidth=width;ctx.strokeStyle=rgba(d.i,(d.i===3 ? .26 : .46)+d.weight*.21);
        ctx.beginPath();ctx.moveTo(px+length*.17,py-length);ctx.lineTo(px,py);ctx.stroke();
        if(d.weight>.68){
          ctx.fillStyle=rgba(d.i,.88);ctx.beginPath();ctx.ellipse(px,py,width*.82,width*1.42,.13,0,tau);ctx.fill();
        }
      }
    }
    function reflections(f) {
      const bins=f.detail?.bands;
      if(!bins){
        // Three actual broad envelopes on older players. No invented fine spectrum.
        for(let i=0;i<3;i++){
          const v=i===0?f.bass:i===1?f.mid:f.high;
          if(v>.018) halo(i,x[i]*w,(y[i]-.060)*h,rx*(1.1+1.8*v),h*(.10+.27*v),.4*v);
        }
        return;
      }
      // Bands are ordered left to right like wet panes lit by shopfronts;
      // each one creases its own reflection instead of drawing a bar graph.
      for(let j=0;j<40;j++){
        const v=bins[j];if(v<.021)continue;
        const i=j<13?0:j<27?1:2;
        const a=Math.sqrt(v),px=(.05+.90*j/39)*w;
        const py=(.56+.29*((j*11)%23)/23)*h,ahead=(3+a*(.015*w))*unit;
        ctx.strokeStyle=rgba(i,.08+.42*a);ctx.lineWidth=(.66+a*.8)*unit;
        ctx.beginPath();ctx.moveTo(px-ahead,py);ctx.quadraticCurveTo(px,py-2*a,px+ahead*.78,py);
        ctx.moveTo(px-ahead*.43,py+3.2*unit);ctx.lineTo(px+ahead*.50,py+3.6*unit);ctx.stroke();
      }
    }
    function paint(f,s){
      if(!w||!h)return;
      ctx.clearRect(0,0,w,h);ctx.lineCap='round';
      for(let i=0;i<3;i++){
        const px=x[i]*w,py=y[i]*h;
        ctx.fillStyle='rgba(12,27,41,.30)';ctx.beginPath();ctx.ellipse(px,py,rx*1.12,ry*1.12,-.025,0,tau);ctx.fill();
        const v=i===0?f.bass:i===1?f.mid:f.high;
        halo(i,px,py,rx*(2.3+.67*v),ry*(3.8+2*v),.20+.27*v);
        arc(px,py,rx*(1+.07*v),ry, .3+.24*v,i,1,.17,2.8);
        arc(px,py,rx*.97,ry*.95,.16+.20*v,i,.9,3.35,5.65);
      }
      ctx.globalCompositeOperation='lighter';reflections(f);
      dropsRain(s.drops);
      for(const r of s.rings){
        const t=Math.min(1,r.t/r.life),ease=1-(1-t)*(1-t);
        const a=(1-t)*(1-t)*r.a,wide=(.035+ease*r.rad)*rx,high=wide*.24;
        if(a<.018)continue;
        arc(r.x*w,r.y*h,wide,high,a,r.i,1.15);
        if(r.a>.48 && t>.08)arc(r.x*w,r.y*h,wide*.71,high*.69,a*.68,r.i,.9,.13,5.68);
      }
      for(const b of s.beads){
        const p=b.t/b.life,px=(b.x+b.vx*b.t)*w,py=(b.y+b.vy*b.t+.5*.60*b.t*b.t)*h;
        ctx.fillStyle=rgba(b.i,.78*(1-p));ctx.beginPath();ctx.arc(px,py,Math.max(.5,b.r*(1-.55*p)*unit),0,tau);ctx.fill();
      }
      // A playable echo always has a bright centre and a travelling rim.
      // The latter is the timing cue, not just a score light.
      for(let i=0;i<3;i++){
        const n=s.notes[i];if(!n||n.used)continue;
        const age=s.time-n.at;if(age<0||age>=n.window)continue;
        const p=age/n.window,px=x[i]*w,py=y[i]*h;
        halo(i,px,py,rx*(.55+.65*(1-p)),ry*(1.8+1.4*(1-p)),.48*(1-p));
        arc(px,py,rx*(.23+.68*p),ry*(.23+.68*p),.82*(1-p),i,1.7);
      }
      ctx.globalCompositeOperation='source-over';
      if(s.feedback && s.time-s.feedback.at<.72){
        const n=s.feedback,p=(s.time-n.at)/.72;ctx.globalAlpha=Math.min(1,(1-p)*2);
        ctx.textAlign='center';ctx.font='650 '+Math.round(16*unit)+'px system-ui';
        ctx.fillStyle='#142337';ctx.fillText(n.text,x[n.i]*w+1,(y[n.i]-.07)*h-14*unit*p+1);
        ctx.fillStyle=rgba(n.i,.95);ctx.fillText(n.text,x[n.i]*w,(y[n.i]-.07)*h-14*unit*p);
        ctx.globalAlpha=1;
      }
    }
    return {resize,paint};
  }
  return {create,x,y};
})();
