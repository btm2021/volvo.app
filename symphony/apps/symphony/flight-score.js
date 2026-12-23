// Three relay routes. A note is an actual rising band, never a note made from elapsed time/BPM.
window.createFlightScore = function () {
  const prev = [0,0,0], floor = [0,0,0], notes = [];
  let primed = false, gate = 0, hold = 0;
  const plan = {
    notes, chain:0, signal:false, flare:0, lane:1,
    reset(){notes.length=0; this.chain=0; this.flare=0; this.signal=false; primed=false; gate=hold=0},
    hear(dt, audio, pace){
      gate=Math.max(0,gate-dt); this.flare=Math.max(0,this.flare-dt*2);
      if(!audio.measured){primed=false;hold=0;this.signal=false;return}
      let selected=-1, strongest=0;
      const blend=1-Math.exp(-dt*2.8);
      for(let i=0;i<3;i++){
        const v=i===0?audio.bass:i===1?audio.mid:audio.treble;
        if(!primed){prev[i]=floor[i]=v;continue}
        const jump=v-prev[i],over=v-floor[i];
        const onset=v>.065 && jump>.036 && over>.043;
        const weight=(onset ? .7*jump+.3*over : 0)+(i===0 && audio.beat ? .115 : 0);
        if(weight>strongest){strongest=weight;selected=i}
        floor[i]+=blend*over;prev[i]=v;
      }
      primed=true;
      const audible=Math.max(audio.bass,audio.mid,audio.treble)>.015;
      hold=audible ? .35 : Math.max(0,hold-dt);this.signal=hold>0;
      if(selected<0||!audible||gate>0||notes.length>=5)return;
      const power=selected===0?audio.bass:selected===1?audio.mid:audio.treble;
      notes.push({lane:selected,y:.10,velocity:.34*Math.min(1.28,Math.max(.82,pace)),power});
      gate=.39;this.lane=selected;this.flare=1;
    },
    advance(dt, width, height, ship, collect) {
      const radius=Math.min(width*.14,Math.max(35,width*.10));
      for(let i=notes.length-1;i>=0;i--){
        const n=notes[i],prevY=n.y*height;
        n.y+=dt*n.velocity;const y=n.y*height,x=width*(.20+.30*n.lane);
        if(Math.abs(x-ship.x)<=radius && y>=ship.y-22 && prevY<=ship.y+22){
          this.chain++;notes.splice(i,1);collect(n,this.chain,x,y);
        }else if(n.y>1.06){this.chain=0;notes.splice(i,1)}
      }
    }
  };
  return plan;
};
