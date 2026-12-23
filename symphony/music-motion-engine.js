// Shared presentation layer; no playback ownership, event listeners or drawing.
// const motion = FjordMusicMotion.create();
// Each visible frame: const f = motion.update(fjordOutput.sample(), dtSeconds, monotonicSeconds);
// Pass f to every game/art layer. Never consume the native sample again for that frame.
// bass/mid/high and energy are display envelopes; raw* are linear 0..1 inputs.
// Optional f.detail contains 40 measured display bands (low to high, 0..1) and energy; null on v1/quiet/stale input.
// beat and *Attack are measured edges. phase goes 0..1 after a real attack, then stops.
(() => {
  'use strict';
  const unit=x=>Math.min(1,Math.max(0,x));
  function create(){
    const prev=new Float32Array(3),floor=new Float32Array(3),peak=new Float32Array(3);
    const levels=new Float32Array(3),raw=new Float32Array(3),edges=new Float32Array(3);
    const attackSpeed=[40,29,52],releaseSpeed=[6,7,12],gaps=[];
    const detail={bands:new Float32Array(40),energy:0};
    const frame={valid:false,active:false,detail:null,rawBass:0,rawMid:0,rawHigh:0,bass:0,mid:0,high:0,energy:0,
      beat:false,beatStrength:0,sequence:0,pulse:0,bassLift:0,midAttack:0,highAttack:0,shimmer:0,interval:0,phase:null};
    let had=false,lastBeat=-Infinity,previousTime=null;
    const ease=(a,b,dt,rise,fall)=>a+(b-a)*(1-Math.exp(-dt*(b>a?rise:fall)));
    function update(input,dt,now){
      if(!Number.isFinite(now))now=performance.now()/1000;
      dt=Number.isFinite(dt)?Math.min(.25,Math.max(0,dt)):0;
      const discontinuity=previousTime!==null && (now<previousTime || now-previousTime>.55);
      previousTime=now;
      const valid=!!(input && Number.isFinite(input.bass)&&Number.isFinite(input.mid)&&Number.isFinite(input.high));
      frame.valid=valid;frame.beat=false;frame.beatStrength=0;
      raw[0]=frame.rawBass=valid?unit(input.bass):0;
      raw[1]=frame.rawMid=valid?unit(input.mid):0;
      raw[2]=frame.rawHigh=valid?unit(input.high):0;
      frame.active=valid&&Math.max(raw[0],raw[1],raw[2])>.012;
      if(discontinuity){
        levels.fill(0);frame.pulse=frame.shimmer=frame.energy=frame.bassLift=0;had=false;
        gaps.length=0;lastBeat=-Infinity;frame.interval=0;
      }
      frame.pulse*=Math.exp(-dt*10);frame.shimmer*=Math.exp(-dt*12);
      let bassLift=0;
      for(let i=0;i<3;i++){
        const x=raw[i];
        if(!had){floor[i]=x;peak[i]=x;prev[i]=x}
        const lift=Math.max(0,x-floor[i]),d=Math.max(0,x-prev[i]);
        if(i===0)bassLift=lift;
        peak[i]=Math.max(x,peak[i]*Math.exp(-dt*.6));
        // Contrast rides on absolute amplitude so quiet passages don't inflate into loud ones.
        const contrast=Math.min(1,lift/(.085+.43*peak[i]));
        const target=valid?unit((.80*x+.41*Math.sqrt(x))*(.93+.21*contrast)):0;
        levels[i]=ease(levels[i],target,dt,attackSpeed[i],releaseSpeed[i]);
        edges[i]=valid&&had&&lift>.014&&d>.022?unit(d*2.8+.16*target):0;
        floor[i]=ease(floor[i],x,dt,2.4,2.4);prev[i]=x;
      }
      frame.bass=levels[0];frame.mid=levels[1];frame.high=levels[2];
      let targetEnergy=.40*levels[0]+.38*levels[1]+.22*levels[2];
      const extra=valid&&input.detail,spectrum=extra?.bands;
      let detailed=!!(spectrum && spectrum.length===40 && Number.isFinite(extra.energy) && extra.energy>=0 && extra.energy<=1);
      let audibleDetail=false;
      if(detailed)for(let i=0;i<40;i++){
        const b=spectrum[i];if(!Number.isFinite(b)||b<0||b>1){detailed=false;break}
        if(b>0)audibleDetail=true;
      }
      if(detailed&&audibleDetail){
        const prime=!frame.detail||discontinuity,up=1-Math.exp(-dt*44),down=1-Math.exp(-dt*10);
        for(let i=0;i<40;i++){
          const b=spectrum[i],p=detail.bands[i];detail.bands[i]=prime?b:p+(b-p)*(b>p?up:down);
        }
        detail.energy=prime?extra.energy:ease(detail.energy,extra.energy,dt,32,7);
        frame.detail=detail;targetEnergy=.67*targetEnergy+.33*detail.energy;
      }else frame.detail=null; // Never reconstruct a missing spectrum from three aggregate numbers.
      frame.energy=ease(frame.energy,targetEnergy,dt,29,5);
      frame.bassLift=ease(frame.bassLift,bassLift,dt,42,7);
      frame.midAttack=edges[1];frame.highAttack=edges[2];
      frame.shimmer=Math.max(frame.shimmer,edges[2]);
      // A native kick remains authoritative. The short gate only de-duplicates
      // locally inferred rises, not the stream and not gameplay event cooldowns.
      const edge=valid && frame.active && (input.beat===true ||
        (had&&now-lastBeat>.086&&raw[0]>.052&&edges[0]>.09&&bassLift>.025));
      if(edge){
        const delta=now-lastBeat;
        if(delta>=.12 && delta<=1.6){
          if(gaps.length===5)gaps.shift();
          gaps.push(delta);
          if(gaps.length>=2){const sorted=gaps.slice().sort((a,b)=>a-b);frame.interval=sorted[sorted.length>>1]}
        }else{gaps.length=0;frame.interval=0}
        frame.beat=true;frame.sequence++;frame.beatStrength=unit(.23+.69*levels[0]+.56*edges[0]+.22*raw[0]);
        frame.pulse=Math.max(frame.pulse,frame.beatStrength);lastBeat=now;
      }
      if(!valid||now-lastBeat>1.8){lastBeat=-Infinity;gaps.length=0;frame.interval=0}
      frame.phase=frame.beat?0:(frame.interval&&Number.isFinite(lastBeat)?unit((now-lastBeat)/frame.interval):null);
      had=valid;
      return frame;
    }
    return {frame,update};
  }
  window.FjordMusicMotion={create};
})();
