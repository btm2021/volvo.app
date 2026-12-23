const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const path=require('node:path');
for(const adapter of ['../symphony/apps/prism/signal.js','rhythm.js']){
  let time=0,timer,badge;
  const nodes={};
  const el=id=>nodes[id]??=element();
  function element(){
    return {style:{},after(node){badge=node},append(){},querySelector:el,
      close(){this.open=false},showModal(){this.open=true}};
  }
  const ctx={document:{body:element(),getElementById:el,createElement:element,
    addEventListener(){},querySelector:el},localStorage:{getItem:()=>null,setItem(){}},
    performance:{now:()=>time},setInterval:fn=>timer=fn};
  ctx.window=ctx;
  vm.createContext(ctx);
  for(const file of [adapter,'android-output.js']){
    vm.runInContext(fs.readFileSync(path.join(__dirname,file),'utf8'),ctx);
  }
  const {rhythm:r,fjordSpectrum:poll}=ctx;
  assert.equal(poll('permission',null),0);
  el('.primary').onclick();
  assert.equal(poll('permission',null),2);
  r.status(true);
  function feed(input){
    time+=40;
    assert.equal(poll('ready',input),1);
    return r.sample();
  }
  for(let i=0;i<15;i++){
    feed([0,0,0]);
    assert.equal(badge.textContent,'FFT · 0');
    assert.equal(ctx.fjordOutput.sample(),null);
  }
  for(let i=0;i<70;i++)feed([620,570,320]);
  assert.equal(badge.textContent,'FFT tĩnh');
  const base=feed([620,570,320]);
  const peak=feed([690,570,320]);
  assert(peak.bass-base.bass>.30);
  assert(Math.abs(peak.mid-base.mid)<.002);
  assert(peak.beat);
  assert(!r.sample().beat);
  assert.equal(badge.textContent,'FFT ✓');
  badge.onclick();
  assert.match(el('#mixStats').textContent,/Trầm 69 · Trung 57 · Cao 32/);
  assert(feed([620,700,320]).mid>base.mid);
  assert(feed([620,570,550]).high>base.high);
  time+=1500;feed([0,0,0]);assert.equal(badge.textContent,'FFT · 0');
  time+=2000;timer();assert.equal(badge.textContent,'Mất kết nối');
  r.status(false);assert.equal(poll('ready',null),0);
  assert.equal(badge.textContent,'FFT bật');
  assert.equal(ctx.fjordOutput.sample(),null);
  r.status(true);
  for(let i=0;i<8;i++){time+=40;poll('ready',[400+50*i,500,600])}
  assert.equal(badge.textContent,'FFT …');
  console.log(adapter,'PASS, compressed bass step 0.07 ->',(peak.bass-base.bass).toFixed(3));
}
