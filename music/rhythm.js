// SoundCloud supplies a transport clock, not PCM. Never infer a tempo from elapsed time alone.
window.rhythm=(()=>{
  const badge=document.createElement('button');
  badge.id='tempo';
  document.querySelector('#deck>.row').append(badge);
  const dialog=document.createElement('dialog');
  dialog.id='rhythmTools';
  dialog.innerHTML=`<div class="row"><b>Đồng bộ nhịp</b><button id="doneTempo" aria-label="Đóng">×</button></div>
    <p id="tempoState"></p>
    <button id="tapTempo" class="primary">Gõ theo nhịp</button>
    <small>Gõ ít nhất 4 lần theo tiếng trống. Nhịp được lưu riêng cho từng bài.</small>
    <button id="autoTempo">Dùng BPM của bài</button>`;
  document.body.append(dialog);
  const el=id=>document.getElementById(id);
  const clock=()=>performance.now();
  let key='',meta=0,bpm=0,offset=0,base=0,stamp=0,playing=false,last=null;
  let taps=[],manual=false,trackId=null,revision=0;
  const position=()=>base+(playing?Math.min(1500,Math.max(0,clock()-stamp)):0);
  function label(message){
    const value=bpm?Math.round(bpm)+' BPM':'Nhịp';
    badge.textContent=value;
    el('tempoState').textContent=message||(bpm?(manual?'Gõ tay · ':'Theo bài · ')+value:'Bài chưa có BPM. Chạm theo tiếng trống để căn nhịp.');
  }
  function restore(){
    manual=false;bpm=meta;offset=0;taps=[];last=null;
    try{
      const saved=JSON.parse(localStorage.getItem(key));
      if(key&&saved?.bpm>=40&&saved.bpm<=240&&Number.isFinite(saved.offset)){
        manual=true;bpm=saved.bpm;offset=saved.offset;
      }
    }catch{}
    label();
  }
  function track(sound){
    const id=sound?.id||sound?.permalink_url;
    const next=id?'fjord.beat.'+id:'';
    if(next&&key===next)return;
    key=next;trackId=id??null;revision++;
    const v=Number(sound?.bpm)||Number(sound?.title?.match(/\b(\d{2,3})\s*bpm\b/i)?.[1]);
    meta=v>=40&&v<=240?v:0;

    restore();

  }
  function progress(ms){
    if(!Number.isFinite(ms))return;
    if(Math.abs(ms-position())>250){last=null;revision++}
    base=ms;stamp=clock();
  }
  function status(on){
    window.fjordOutput?.status(on);
    base=position();stamp=clock();if(playing!==on)revision++;playing=on;last=null;
    if(!on)taps=[];
  }
  function median(values){
    const sorted=values.slice().sort((a,b)=>a-b);
    const i=Math.floor(sorted.length/2);
    return sorted.length%2?sorted[i]:(sorted[i-1]+sorted[i])/2;
  }
  function estimate(times){
    const gaps=times.slice(1).map((t,i)=>t-times[i]);
    const period=median(gaps);
    const aligned=gaps.filter(d=>Math.abs(d-period)<period*.15);
    return aligned.length>=Math.max(3,gaps.length*.6)?60000/median(aligned):0;
  }
  badge.onclick=()=>{taps=[];label();dialog.showModal()};
  el('doneTempo').onclick=()=>dialog.close();
  el('autoTempo').onclick=()=>{
    try{if(key)localStorage.removeItem(key)}catch{}
    restore();
  };
  el('tapTempo').onclick=()=>{

    if(!playing)return label('Hãy phát nhạc trước khi gõ.');
    const now=clock(),gap=now-taps[taps.length-1];
    if(gap<250)return;
    if(gap>1500)taps=[];
    taps.push(now);taps=taps.slice(-12);
    if(taps.length<4)return label('Đã gõ '+taps.length+' / 4');
    const value=estimate(taps);
    if(!value)return label('Gõ đều hơn theo tiếng trống.');
    manual=true;bpm=value;offset=position();last=null;
    try{if(key)localStorage.setItem(key,JSON.stringify({bpm,offset}))}catch{}
    label();
  };
  function sample(){
    const now=clock();
    const output=window.fjordOutput?.sample();
    if(output)return output;
    if(!playing||now-stamp>1500)return {pulse:0,beat:false};
    if(!bpm)return {pulse:0,beat:false};
    const phase=(position()-offset)*bpm/60000;
    const n=Math.floor(phase),beat=n!==last&&phase-n<.32;
    last=n;
    return {beat,pulse:Math.exp(-6*(phase-n))};
  }
  function transport(){
    return {source:'web',trackId,positionMs:position(),sampledAtMs:stamp,revision,
      playing:playing&&!document.hidden&&clock()-stamp<=1500,buffering:false,seeking:false};
  }
  restore();
  return {track,status,progress,sample,position,transport};
})();
