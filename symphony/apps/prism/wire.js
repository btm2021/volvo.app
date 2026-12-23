// Geometry, normals and index topology are static. Each rendered frame supplies
// five transforms, the shared music envelopes, and at most one small band buffer.
window.makePrismWire = function () {
  'use strict';
  const TAU=Math.PI*2, lod=[[28,6],[48,8],[64,12]], geometries=new Map(),topologies=new Map();
  let gpu=null, gpuMeshes=new Map(),gpuTopology=new Map();
  const vs=`
    attribute vec3 a_p,a_n,a_oldP,a_oldN;attribute vec2 a_phase;attribute float a_freq;
    uniform vec4 u_spin,u_audio;uniform vec2 u_fit,u_phase;uniform float u_size,u_mix;
    varying vec3 v_color;varying float v_edge;
    void main(){
      float wave=dot(a_phase,u_phase),freq=a_freq,lo=u_audio.x,md=u_audio.y,hi=u_audio.z,hit=u_audio.w;
      vec3 p=a_p,n=a_n;if(u_mix<1.){p=mix(a_oldP,p,u_mix);n=mix(a_oldN,n,u_mix);}
      p.xz*=1.+.084*freq+.054*hit;p.y=p.y*(1.+.17*md)+(.075+.12*md)*freq+.20*md*wave;
      float v=p.x*u_spin.y+p.z*u_spin.x;
      vec3 q=vec3(p.x*u_spin.x-p.z*u_spin.y,p.y*u_spin.z+v*u_spin.w,v*u_spin.z-p.y*u_spin.w);
      float nz=(n.x*u_spin.y+n.z*u_spin.x)*u_spin.z-n.y*u_spin.w;
      float side=clamp((q.x+.35*q.y)*.19+.5,0.,1.);
      vec3 ink=mix(vec3(.16,.88,.74),vec3(.75,.55,.94),smoothstep(.08,.70,side));
      ink=mix(ink,vec3(1.,.63,.36),smoothstep(.46,.99,side));
      float foil=.19+.46*abs(nz)+.17*freq;
      v_edge=clamp(.47+.25*abs(nz)+.24*freq+.14*hi,0.,1.);
      v_color=ink*foil+vec3(.15,.18,.14)*pow(abs(nz),5.)*(.4+hi);
      float proj=u_size/(1.-.060*q.z);
      gl_Position=vec4(q.xy*proj*u_fit,-q.z*.19,1.);
    }`;
  const fs=`
    precision mediump float;
    uniform float u_lines;varying vec3 v_color;varying float v_edge;
    void main(){
      vec3 edge=clamp(v_color*1.22+vec3(.25,.33,.30),0.,1.);
      gl_FragColor=vec4(mix(v_color,edge,u_lines),mix(1.,v_edge*.84,u_lines));
    }`;
  function topology(tier){
    if(topologies.has(tier))return topologies.get(tier);
    const [U,V]=lod[tier],stride=U+1,tri=[],lines=[],cadence=tier===0?4:6;
    for(let j=0;j<=V;j++)for(let i=0;i<=U;i++){
      const p=j*stride+i;
      if(j<V && i<U)tri.push(p,p+1,p+stride,p+1,p+stride+1,p+stride);
      if(i<U)lines.push(p,p+1);
      if(j<V && i%cadence===0 && i<U)lines.push(p,p+stride);
    }
    const t={U,V,stride,tri:new Uint16Array(tri),lines:new Uint16Array(lines)};
    topologies.set(tier,t);return t;
  }
  function get(mode,tier){
    const key=mode*3+tier;
    if(geometries.has(key))return geometries.get(key);
    const top=topology(tier),{U,V,stride}=top,N=stride*(V+1);
    const data=new Float32Array(N*8),bins=new Uint8Array(stride),column=new Float32Array(stride);
    for(let i=0;i<=U;i++)bins[i]=Math.round((.5-.5*Math.cos(TAU*i/U))*39);
    for(let j=0;j<=V;j++)for(let i=0;i<=U;i++){
      const t=i/U,u=t*TAU,v=j/V*TAU,cu=Math.cos(u),su=Math.sin(u),p=(j*stride+i)*8;
      let x,y,z,r,R,cv,sv;
      if(mode===0){r=.62+.14*Math.sin(3*u);R=1.95;cv=Math.cos(v+2*u);sv=Math.sin(v+2*u);
        x=(R+r*cv)*cu;y=r*sv*1.25;z=(R+r*cv)*su;}
      else if(mode===1){R=1.75+.35*Math.cos(4*u);r=.58;cv=Math.cos(v+u);sv=Math.sin(v+u);
        x=(R+r*cv)*cu;y=(R+r*cv)*su*.55+r*sv*.85;z=(R+r*cv)*su;}
      else if(mode===2){R=1.5+.55*Math.cos(3*u);r=.38;cv=Math.cos(v+2*u);sv=Math.sin(v+2*u);
        x=(R+r*cv)*Math.cos(2*u);y=.65*Math.sin(3*u)+r*sv;z=(R+r*cv)*Math.sin(2*u);}
      else if(mode===3){const ridge=.28*Math.sin(6*u)+.18*Math.cos(3*u);R=2.05+ridge;r=.45+.15*Math.sin(2*v);
        x=(R+r*Math.cos(v+u))*cu;y=r*Math.sin(v+u)*1.1+ridge*.8;z=(R+r*Math.cos(v+u))*su;}
      else { // The two ends meet in reverse across the width: a single half-twist, not a tube.
        const w=(2*j/V-1)*.84,twist=.5*u;R=1.86+w*Math.cos(twist);
        x=R*cu;y=w*Math.sin(twist)+.15*Math.sin(2*u);z=R*su;}
      data[p]=x;data[p+1]=y;data[p+2]=z;data[p+6]=Math.sin(3*u);data[p+7]=Math.cos(3*u);
    }
    for(let j=0;j<=V;j++)for(let i=0;i<=U;i++){
      const p=j*stride+i,q=p*8,L=(p-(i?1:0))*8,R=(p+(i<U?1:0))*8,A=(p-(j?stride:0))*8,B=(p+(j<V?stride:0))*8;
      const ax=data[R]-data[L],ay=data[R+1]-data[L+1],az=data[R+2]-data[L+2],bx=data[B]-data[A],by=data[B+1]-data[A+1],bz=data[B+2]-data[A+2];
      const nx=ay*bz-az*by,ny=az*bx-ax*bz,nz=ax*by-ay*bx,inv=1/(Math.hypot(nx,ny,nz)||1);
      data[q+3]=nx*inv;data[q+4]=ny*inv;data[q+5]=nz*inv;
    }
    const m={key,top,data,bins,column,weights:new Float32Array(N),screen:new Float32Array(N*2)};
    m.weights.fill(-1);geometries.set(key,m);return m;
  }
  function fill(m,f){
    const d=f.detail?.bands,{U,V,stride}=m.top;
    let changed=false;
    for(let i=0;i<=U;i++){const b=m.bins[i],v=d?d[b]:b<13?f.bass:b<27?f.mid:f.high;
      const quant=Math.round(v*255)/255;if(m.weights[i]!==Math.fround(quant))changed=true;m.column[i]=quant;}
    if(changed)for(let j=0;j<=V;j++)m.weights.set(m.column,j*stride);
    return changed;
  }
  function init(gl,link){ // link compiles a WebGL 1.0 program; no vertex texture fetch needed.
    const p=link(vs,fs);if(!p)return false;
    const att=n=>gl.getAttribLocation(p,n),uni=n=>gl.getUniformLocation(p,n);
    gpu={p,pos:att('a_p'),normal:att('a_n'),phase:att('a_phase'),weight:att('a_freq'),
      oldP:att('a_oldP'),oldN:att('a_oldN'),mix:uni('u_mix'),spin:uni('u_spin'),audio:uni('u_audio'),fit:uni('u_fit'),time:uni('u_phase'),size:uni('u_size'),lines:uni('u_lines')};
    return true;
  }
  function resetGL(){gpu=null;gpuMeshes=new Map();gpuTopology=new Map()}
  function geometryPass(gl,mode,tier,w,h,t,f,prior,blend){
    const m=get(mode,tier),changed=fill(m,f),a=gpu;
    gl.useProgram(a.p);
    let buffers=gpuMeshes.get(m.key);
    if(!buffers){
      buffers={v:gl.createBuffer(),f:gl.createBuffer()};
      gl.bindBuffer(gl.ARRAY_BUFFER,buffers.v);gl.bufferData(gl.ARRAY_BUFFER,m.data,gl.STATIC_DRAW);
      gl.bindBuffer(gl.ARRAY_BUFFER,buffers.f);gl.bufferData(gl.ARRAY_BUFFER,m.weights,gl.DYNAMIC_DRAW);
      gpuMeshes.set(m.key,buffers);
    }else if(changed){gl.bindBuffer(gl.ARRAY_BUFFER,buffers.f);gl.bufferSubData(gl.ARRAY_BUFFER,0,m.weights)}
    let idx=gpuTopology.get(tier);
    if(!idx){
      idx={tri:gl.createBuffer(),lines:gl.createBuffer()};
      for(const name of ['tri','lines']){gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,idx[name]);gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,m.top[name],gl.STATIC_DRAW)}
      gpuTopology.set(tier,idx);
    }
    gl.bindBuffer(gl.ARRAY_BUFFER,buffers.v);
    for(const [id,size,offset] of [[a.pos,3,0],[a.normal,3,12],[a.phase,2,24]]){
      gl.enableVertexAttribArray(id);gl.vertexAttribPointer(id,size,gl.FLOAT,false,32,offset);
    }
    const old=prior>=0&&blend<1?gpuMeshes.get(prior*3+tier):null;
    if(old){
      gl.bindBuffer(gl.ARRAY_BUFFER,old.v);gl.enableVertexAttribArray(a.oldP);gl.enableVertexAttribArray(a.oldN);
      gl.vertexAttribPointer(a.oldP,3,gl.FLOAT,false,32,0);gl.vertexAttribPointer(a.oldN,3,gl.FLOAT,false,32,12);
    }else{gl.disableVertexAttribArray(a.oldP);gl.disableVertexAttribArray(a.oldN)}
    gl.uniform1f(a.mix,old?blend:1);
    gl.bindBuffer(gl.ARRAY_BUFFER,buffers.f);gl.enableVertexAttribArray(a.weight);gl.vertexAttribPointer(a.weight,1,gl.FLOAT,false,0,0);
    const A=t*.42+.49*f.mid,B=.70+.36*Math.sin(t*.41)+.26*f.mid,s=Math.min(w,h);
    gl.uniform4f(a.spin,Math.cos(A),Math.sin(A),Math.cos(B),Math.sin(B));
    gl.uniform4f(a.audio,f.bass,f.mid,f.high,f.pulse);
    gl.uniform2f(a.fit,s/w,-s/h);gl.uniform2f(a.time,Math.cos(t*.7),Math.sin(t*.7));
    gl.uniform1f(a.size,.31+.047*f.bass+.024*f.pulse);
    gl.clearColor(0,0,0,0);gl.depthMask(true);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
    gl.enable(gl.DEPTH_TEST);gl.depthFunc(gl.LEQUAL);gl.disable(gl.CULL_FACE);gl.disable(gl.BLEND);
    gl.enable(gl.POLYGON_OFFSET_FILL);gl.polygonOffset(1,1);gl.uniform1f(a.lines,0);
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,idx.tri);gl.drawElements(gl.TRIANGLES,m.top.tri.length,gl.UNSIGNED_SHORT,0);
    gl.disable(gl.POLYGON_OFFSET_FILL);gl.enable(gl.BLEND);gl.blendFunc(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA);
    gl.depthMask(false);gl.uniform1f(a.lines,1);gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,idx.lines);
    gl.drawElements(gl.LINES,m.top.lines.length,gl.UNSIGNED_SHORT,0);
    gl.depthMask(true);gl.disable(gl.BLEND);gl.disable(gl.DEPTH_TEST);
    for(const id of [a.pos,a.normal,a.phase,a.weight,a.oldP,a.oldN])gl.disableVertexAttribArray(id);
  }
  function canvasPass(ctx,mode,tier,s,t,f,gradient,ratio,prior,blend){
    const m=get(mode,tier),{data,screen,top}=m,{U,V,stride}=top;fill(m,f);
    const A=t*.42+.49*f.mid,B=.70+.36*Math.sin(t*.41)+.26*f.mid;
    const ca=Math.cos(A),sa=Math.sin(A),cb=Math.cos(B),sb=Math.sin(B),ct=Math.cos(t*.7),st=Math.sin(t*.7);
    const scale=s*(.155+.0235*f.bass+.012*f.pulse);
    // Blend only during an actual preset change, never over thousands of idle coordinates.
    const old=prior>=0&&blend<1?get(prior,tier).data:null;
    for(let i=0,p=0;i<m.weights.length;i++,p+=8){
      const k=m.weights[i],r=1+.084*k+.054*f.pulse;
      const x=(old?old[p]+(data[p]-old[p])*blend:data[p])*r;
      const z=(old?old[p+2]+(data[p+2]-old[p+2])*blend:data[p+2])*r;
      const y=(old?old[p+1]+(data[p+1]-old[p+1])*blend:data[p+1])*(1+.17*f.mid)+(.075+.12*f.mid)*k+.20*f.mid*(data[p+6]*ct+data[p+7]*st);
      const v=x*sa+z*ca,zoom=scale/(1-.060*(v*cb-y*sb));
      screen[i*2]=(x*ca-z*sa)*zoom;screen[i*2+1]=(y*cb+v*sb)*zoom;
    }
    // Batch projected strips. On GPU-less consoles the ribbon outlines remain airy
    // without per-line gradients, per-vertex trigonometry, depth sort or blur.
    ctx.strokeStyle=gradient;ctx.lineJoin='round';ctx.lineWidth=ratio*(.85+.56*f.high);
    for(let group=0;group<3;group++){
      ctx.beginPath();ctx.globalAlpha=.41+.12*group+.16*f.energy;
      for(let j=group;j<=V;j+=3){
        let q=j*stride*2;ctx.moveTo(screen[q],screen[q+1]);
        for(let i=1;i<=U;i++){q+=2;ctx.lineTo(screen[q],screen[q+1])}
      }ctx.stroke();
    }
    ctx.globalAlpha=.26+.20*f.high;ctx.beginPath();
    for(let i=0;i<U;i+=6){
      let q=2*i;ctx.moveTo(screen[q],screen[q+1]);
      for(let j=1;j<=V;j++){q+=2*stride;ctx.lineTo(screen[q],screen[q+1])}
    }ctx.stroke();
  }
  return {init,resetGL,geometryPass,canvasPass};
};
