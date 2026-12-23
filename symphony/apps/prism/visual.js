(()=>{
 // Opt in to the exact floating transport used by the games. The stage never reserves its height.
 document.body.classList.add('chill');
 const mesh=document.querySelector('#mesh'),canvas=document.querySelector('#tunnel'),stage=mesh.parentNode;
 const ctx=mesh.getContext('2d'),gl=canvas.getContext('webgl',{antialias:false,alpha:true,depth:true,stencil:false,preserveDrawingBuffer:false,powerPreference:'low-power'});
 const engine=window.FjordMusicMotion.create(),wire=window.makePrismWire();
    const vertexShaderSource = `
      attribute vec2 a_position;
      void main() {
        gl_Position = vec4(a_position, 0.0, 1.0);
      }
    `;

    const fragmentShaderSource = `
      #ifdef GL_FRAGMENT_PRECISION_HIGH
      precision highp float;
      #else
      precision mediump float;
      #endif
      uniform vec2 u_resolution;
      uniform float u_time;
      uniform float u_travel;
      uniform float u_bass;
      uniform float u_mid;
      uniform float u_treble;
      uniform float u_strike;
      uniform float u_segments;
      uniform float u_pattern;
      uniform float u_palette;
      uniform sampler2D u_spectrum;
      uniform float u_detail;

      const float PI = 3.14159265359;

      mat2 rot(float a) {
        float c = cos(a), s = sin(a);
        return mat2(c, -s, s, c);
      }

      vec2 hash2(vec2 p) {
        p = vec2(dot(p, vec2(127.1, 311.7)), dot(p, vec2(269.5, 183.3)));
        return fract(sin(p) * 43758.5453123);
      }

      float voronoi(vec2 x) {
        vec2 n = floor(x);
        vec2 f = fract(x);
        float md = 8.0;
        for (int j = -1; j <= 1; j++) {
          for (int i = -1; i <= 1; i++) {
            vec2 g = vec2(float(i), float(j));
            vec2 o = hash2(n + g);
            o = 0.5 + 0.45 * sin(u_time * 0.8 + 6.2831 * o);
            vec2 r = g + o - f;
            float d = dot(r, r);
            if (d < md) md = d;
          }
        }
        return sqrt(md);
      }

      vec3 paletteColor(float t, float mode) {
        if (mode < 0.5) {
          return 0.5 + 0.5 * cos(6.28318 * (t + vec3(0.0, 0.33, 0.67)));
        } else if (mode < 1.5) {
          return 0.5 + 0.5 * cos(6.28318 * (t * 0.65 + vec3(0.55, 0.82, 0.98)));
        } else if (mode < 2.5) {
          return 0.5 + 0.5 * cos(6.28318 * (t * 0.5 + vec3(0.02, 0.14, 0.32)));
        } else {
          return 0.5 + 0.5 * cos(6.28318 * (t * 0.6 + vec3(0.25, 0.08, 0.48)));
        }
      }

      void main() {
        vec2 uv = (gl_FragCoord.xy - 0.5 * u_resolution.xy) / min(u_resolution.x, u_resolution.y);
        float r = length(uv);
        float angle = atan(uv.y, uv.x);
        float where = clamp(abs(angle) / PI, 0.0, 1.0);
        float measured = u_detail > 0.5 ? texture2D(u_spectrum, vec2((where*39.0+0.5)/40.0,0.5)).r :
          (where < 0.33 ? u_bass : (where < 0.67 ? u_mid : u_treble));
        angle += measured * 0.14;

        // Kaleidoscope radial symmetry folding
        float seg = max(4.0, u_segments);
        float sector = 2.0 * PI / seg;
        angle = mod(angle + u_time * 0.12 + u_mid * 0.56, sector);
        angle = abs(angle - sector * 0.5);

        // Tunnel depth mapping
        float depth = (0.54 + 0.24 * u_bass + 0.13 * measured) / (r + 0.06) + u_travel * 1.1;
        vec2 tunnelUV = vec2(angle * seg * 0.38, depth);
        float mask = smoothstep(0.02, 0.18, r);
        vec3 col = vec3(0.0);

        if (u_pattern < 0.5) {
          // 0: Voronoi Glow
          float v = voronoi(tunnelUV * 2.2);
          float edge = smoothstep(0.15, 0.65, v);
          float glow = pow(1.0 - edge, 1.8) + 0.35 * sin(depth * 4.0);
          vec3 c = paletteColor(v * 0.8 + depth * 0.15 + u_treble * 0.2, u_palette);
          col = c * (0.35 + glow * (1.2 + u_treble * 0.8)) * mask;
        } else if (u_pattern < 1.5) {
          // 1: Mandala Rays
          float wave = sin(tunnelUV.x * 8.0) * cos(tunnelUV.y * 5.0);
          float ring = smoothstep(0.1, 0.9, abs(sin(depth * 3.5 + wave * 1.2)));
          vec3 c = paletteColor(depth * 0.2 + abs(wave) * 0.4 + u_treble * 0.2, u_palette);
          col = c * (0.2 + ring * (1.1 + u_bass * 0.7)) * mask;
        } else if (u_pattern < 2.5) {
          // 2: Geometric Grid
          vec2 g = abs(fract(tunnelUV * 1.8 - 0.5) - 0.5);
          float d = min(g.x, g.y);
          float line = (1.0 - smoothstep(0.01, 0.08 + u_bass * 0.03, d));
          vec3 c = paletteColor(depth * 0.25 + tunnelUV.x * 0.1 + u_treble * 0.25, u_palette);
          col = c * (0.12 + line * (1.6 + u_treble * 0.9)) * mask;
        } else {
          // 3: Recursive KIFS Fractal
          vec2 fp = (uv * (1.2 - u_bass * 0.18));
          vec3 acc = vec3(0.0);
          float scale = 1.0;
          for (int i = 0; i < 6; i++) {
            fp = abs(fp) - vec2(0.45 + sin(u_time * 0.4) * 0.08);
            fp *= rot(0.35 + u_mid * 0.25 + u_time * 0.08 + measured * 0.15);
            fp *= 1.38;
            scale *= 1.38;
            float d = length(fp) / scale;
            float glow = 0.018 / (abs(d - 0.18) + 0.02);
            vec3 c = paletteColor(float(i) * 0.18 + u_travel * 0.15 + u_treble * 0.2, u_palette);
            acc += c * glow * (0.28 + u_bass * 0.12);
          }
          col = acc * mask;
        }

        // A kick sends a moving rim through the tunnel; only a measured hit can launch it.
        float rim = 1.0 - smoothstep(0.010, 0.030, abs(r - (0.68 - 0.50 * u_strike)));
        col += vec3(0.25, 0.70, 0.90) * (u_strike * rim);
        col *= 0.85 + 0.40*measured;
        // Vignette & core hole
        col *= smoothstep(0.0, 0.09, r);
        col = pow(clamp(col, 0.0, 1.8), vec3(0.92));
        gl_FragColor = vec4(col, 1.0);
      }
    `;

 // Compile only the active family; the first mesh does not wait for the expensive tunnel shader.
 function link(vertex,fragment){
   if(!gl)return null;
   function compile(type,src){const sh=gl.createShader(type);if(!sh)return null;
     gl.shaderSource(sh,src);gl.compileShader(sh);
     if(gl.getShaderParameter(sh,gl.COMPILE_STATUS))return sh;gl.deleteShader(sh);return null;
   }
   const v=compile(gl.VERTEX_SHADER,vertex),f=compile(gl.FRAGMENT_SHADER,fragment);
   if(!v||!f){if(v)gl.deleteShader(v);if(f)gl.deleteShader(f);return null}
   const p=gl.createProgram();if(!p){gl.deleteShader(v);gl.deleteShader(f);return null}
   gl.attachShader(p,v);gl.attachShader(p,f);gl.linkProgram(p);gl.deleteShader(v);gl.deleteShader(f);
   if(gl.getProgramParameter(p,gl.LINK_STATUS))return p;gl.deleteProgram(p);return null;
 }
 let tunnel=null,wireReady=null,tunnelTried=false;
 const bytes=new Uint8Array(40),zeroes=new Uint8Array(40);
 function initTunnel(){
   const p=link(vertexShaderSource,fragmentShaderSource);if(!p)return false;
   gl.useProgram(p);const loc=n=>gl.getUniformLocation(p,n);
   const u={};for(const name of ['resolution','time','travel','bass','mid','treble','strike','segments','pattern','palette','detail','spectrum'])u[name]=loc('u_'+name);
   const quad=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,quad);
   // A single oversized triangle covers the viewport, avoiding diagonal overlap.
   gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),gl.STATIC_DRAW);
   const texture=gl.createTexture();gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,texture);
   gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);
   gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);
   gl.pixelStorei(gl.UNPACK_ALIGNMENT,1);gl.texImage2D(gl.TEXTURE_2D,0,gl.LUMINANCE,40,1,0,gl.LUMINANCE,gl.UNSIGNED_BYTE,zeroes);
   gl.uniform1i(u.spectrum,0);bytes.fill(0);tunnel={p,u,quad,texture,pos:gl.getAttribLocation(p,'a_position')};return true;
 }
 function drawTunnel(mode,w,h,t,travel,f){
   const {p,u,quad,pos,texture}=tunnel;gl.useProgram(p);gl.disable(gl.DEPTH_TEST);gl.disable(gl.BLEND);
   gl.bindBuffer(gl.ARRAY_BUFFER,quad);gl.enableVertexAttribArray(pos);gl.vertexAttribPointer(pos,2,gl.FLOAT,false,0,0);
   gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,texture);
   if(f.detail){
     let dirty=false;for(let i=0;i<40;i++){const b=Math.round(f.detail.bands[i]*255);if(b!==bytes[i]){bytes[i]=b;dirty=true}}
     if(dirty)gl.texSubImage2D(gl.TEXTURE_2D,0,0,0,40,1,gl.LUMINANCE,gl.UNSIGNED_BYTE,bytes);
   }
   gl.uniform1f(u.detail,f.detail?1:0);gl.uniform2f(u.resolution,w,h);
   gl.uniform1f(u.time,t);gl.uniform1f(u.travel,travel);gl.uniform1f(u.bass,.72*f.bass+.28*f.pulse);
   gl.uniform1f(u.mid,f.mid);gl.uniform1f(u.treble,f.high);gl.uniform1f(u.strike,f.pulse);
   gl.uniform1f(u.segments,6+(mode-6)*2);gl.uniform1f(u.pattern,mode-6);gl.uniform1f(u.palette,mode-6);
   gl.drawArrays(gl.TRIANGLES,0,3);gl.disableVertexAttribArray(pos);
 }

 const select=document.querySelector('#scene');
 const names=['Quỹ đạo','Siêu khối','Nút thắt','Sóng âm','Dải Möbius','Địa hình','Tinh vân','Mandala','Lăng kính','Vô cực'];
 names.forEach((s,i)=>select.add(new Option(String(i+1).padStart(2,'0')+'  ·  '+s,i)));
 let mode=0,down=null,useGL=false,prior=-1,transitionTime=0;
 function change(){
   const newMode=select.selectedIndex;
   prior=newMode!==mode&&mode<5&&newMode<5?mode:-1;transitionTime=performance.now();mode=newMode;useGL=false;
   if(gl && !gl.isContextLost()){
     if(mode<5){if(wireReady===null)wireReady=wire.init(gl,link);useGL=wireReady}
     else if(mode>=6){if(!tunnelTried){tunnelTried=true;initTunnel()}useGL=!!tunnel}
   }
   mesh.hidden=useGL;canvas.hidden=!useGL;dirtySize=true;resetBudget();
 }
 select.onchange=change;
 function step(d){select.selectedIndex=(mode+d+names.length)%names.length;change()}
 document.querySelector('#left').onclick=()=>step(-1);document.querySelector('#right').onclick=()=>step(1);
 const toggleControls=()=>document.body.classList.toggle('cinema');
 stage.onpointerdown=e=>{if(!e.isPrimary||e.button!==0)return;
   stage.setPointerCapture(e.pointerId);down={id:e.pointerId,x:e.clientX,y:e.clientY};
 };
 stage.onpointerup=e=>{if(!down||down.id!==e.pointerId)return;
   const dx=e.clientX-down.x,dy=e.clientY-down.y;down=null;
   if(Math.abs(dx)>38&&Math.abs(dx)>Math.abs(dy)*1.25)step(dx<0?1:-1);
   else if(Math.hypot(dx,dy)<16)toggleControls();
 };
 stage.onlostpointercapture=stage.onpointercancel=()=>{down=null};
 stage.onkeydown=e=>{
   if(e.key==='ArrowLeft'||e.key==='ArrowRight'){e.preventDefault();step(e.key==='ArrowLeft'?-1:1)}
   else if((e.key==='Enter'||e.key===' ')&&!e.repeat){e.preventDefault();toggleControls()}
 };
 canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();change()});
 canvas.addEventListener('webglcontextrestored',()=>{wire.resetGL();wireReady=null;tunnel=null;tunnelTried=false;change()});

 // Geometry and pixel limits are independent. In particular Voronoi and KIFS never
 // shade a full native-DPR car screen. Hysteresis avoids reallocating buffers on beats.
 const profiles=[
   {side:720,px:345600,dpr:.87,shader:488,terrain:16,cols:40,rings:13,spokes:48},
   {side:990,px:630000,dpr:1.12,shader:630,terrain:23,cols:56,rings:19,spokes:64},
   {side:1240,px:920000,dpr:1.32,shader:760,terrain:30,cols:72,rings:23,spokes:80}
 ];
 let tier=1,dirtySize=true,width=0,height=0,ratio=1,cssW=1,cssH=1,gradient=null;
 let frameCount=0,slow=0,comfortable=0;
 function resetBudget(){frameCount=slow=comfortable=0}
 function observe(gap,cpu){
   frameCount++;if(cpu>17 || gap>47)slow++;
   if(cpu<10 && gap<42)comfortable++;else comfortable=Math.max(0,comfortable-2);
   if(frameCount<45)return;
   if(slow>=8 && tier>0){tier--;dirtySize=true;resetBudget()}
   else if(comfortable>=250 && tier<2){tier++;dirtySize=true;resetBudget()}
   else{frameCount=0;slow=0}
 }
 function invalidSize(){dirtySize=true}
 if(typeof ResizeObserver==='function')new ResizeObserver(invalidSize).observe(stage);
 window.addEventListener('resize',invalidSize);
 function fit(){
   cssW=Math.max(1,stage.clientWidth);cssH=Math.max(1,stage.clientHeight);
   const p=profiles[tier],shader=useGL&&mode>=6;
   ratio=Math.min(window.devicePixelRatio||1,p.dpr,(shader?p.shader:p.side)/Math.max(cssW,cssH),Math.sqrt(p.px/(cssW*cssH)));
   width=Math.max(1,Math.round(cssW*ratio));height=Math.max(1,Math.round(cssH*ratio));
   const el=useGL?canvas:mesh;
   if(el.width!==width||el.height!==height){el.width=width;el.height=height}
   if(useGL)gl.viewport(0,0,width,height);
   else{
     const size=Math.min(width,height);
     ctx.save();ctx.translate(width/2,height/2);gradient=ctx.createLinearGradient(-size*.43,-size*.28,size*.43,size*.27);
     gradient.addColorStop(0,'#48c6bb');gradient.addColorStop(.24,'#a1fff0');gradient.addColorStop(.55,'#b5a2f0');
     gradient.addColorStop(.78,'#f99f7e');gradient.addColorStop(1,'#ffe4ac');ctx.restore();
   }
   dirtySize=false;
 }
 const landscapes=new Map(),circles=new Map();
 function terrain(t,f){
   const p=profiles[tier],n=p.cols;let lut=landscapes.get(n);
   if(!lut){
     lut=new Float32Array((n+1)*7);
     for(let i=0;i<=n;i++){const x=i/n*2-1,k=i*7;lut[k]=x;
       for(let q=0;q<3;q++){const a=[6,12,23][q]*x;lut[k+1+q*2]=Math.sin(a);lut[k+2+q*2]=Math.cos(a)}
     }landscapes.set(n,lut);
   }
   const rows=p.terrain,size=Math.min(width,height),drive=.68*f.bass+.32*f.pulse,bins=f.detail?.bands;
   for(let j=0;j<rows;j++){
     const d=(j+(t*6)%1)/rows,a=t+d*7,b=-d*5,c=d*12+t*2,ca=Math.cos(a),sa=Math.sin(a),cb=Math.cos(b),sb=Math.sin(b),cc=Math.cos(c),sc=Math.sin(c);
     ctx.globalAlpha=.24+.51*d+.08*f.high;ctx.beginPath();
     for(let i=0;i<=n;i++){
       const k=i*7,x=lut[k],real=bins?bins[Math.round(i*39/n)]:i<n/3?f.bass:i<n*2/3?f.mid:f.high;
       const ridge=.12*(lut[k+1]*ca+lut[k+2]*sa)+.09*(lut[k+4]*cb-lut[k+3]*sb)+.07*(lut[k+5]*cc+lut[k+6]*sc);
       const xx=x*width*(.53+d),yy=height*(d*d-.18)-size*(ridge*(.55+drive+.57*f.mid)+real*(.032+.071*d));
       if(!i)ctx.moveTo(xx,yy);else ctx.lineTo(xx,yy);
     }ctx.stroke();
   }
 }
 function fallbackTunnel(t,f){
   const p=profiles[tier],n=p.spokes,size=Math.min(width,height),bins=f.detail?.bands,key=mode+':'+n;
   let lut=circles.get(key);
   if(!lut){
     lut=new Float32Array((n+1)*6);
     for(let i=0;i<=n;i++){const a=i/n*Math.PI*2,k=i*6;
       lut[k]=Math.cos(a);lut[k+1]=Math.sin(a);lut[k+2]=Math.sin(a*mode);lut[k+3]=Math.cos(a*mode);
       lut[k+4]=Math.sin(a*mode*2);lut[k+5]=Math.cos(a*mode*2);
     }circles.set(key,lut);
   }
   const ct=Math.cos(t),st=Math.sin(t);
   for(let j=0;j<p.rings;j++){
     const z=((j+t*3)%p.rings)/p.rings,sz=Math.sin(z),cz=Math.cos(z),phase=t+z*8,ca=Math.cos(phase),sa=Math.sin(phase);
     ctx.globalAlpha=.67*(1-z);ctx.beginPath();
     for(let i=0;i<=n;i++){
       const k=6*i,u=1-Math.abs(i/n*2-1),voice=bins?bins[Math.round(u*39)]:u<.33?f.bass:u<.67?f.mid:f.high;
       const r=size*(.84+.30*f.bass+.10*f.pulse)*z*z*(.72+.17*(lut[k+2]*ca+lut[k+3]*sa)+.09*(lut[k+5]*ct+lut[k+4]*st)+.14*voice);
       const x=r*(lut[k]*cz-lut[k+1]*sz),y=r*(lut[k]*sz+lut[k+1]*cz);
       if(!i)ctx.moveTo(x,y);else ctx.lineTo(x,y);
     }ctx.stroke();
   }
 }
 let t=0,travel=0,last=0,next=0;
 function tick(ms){
   requestAnimationFrame(tick);
   if(document.hidden){last=next=0;return}
   if(next && ms+.5<next)return;
   const target=1000/30,gap=last?ms-last:target,dt=Math.min(.12,gap*.001);last=ms;
   next=next&&ms-next<target ? next+target : ms+target;
   const begin=performance.now();
   // Both Android Music and the standalone widget publish real spectra here.
   // A missing/stale source decays to a dry idle form; never call the BPM clock.
   const f=engine.update(window.fjordOutput?.sample(),dt,ms*.001);
   t+=dt*(.20+.70*f.mid+.54*f.energy);travel+=dt*(.055+.52*f.bass+.32*f.energy);
   if(dirtySize)fit();
   const k=prior>=0?Math.min(1,Math.max(0,(ms-transitionTime)/320)):1,blend=k*k*(3-2*k);
   if(k===1)prior=-1;
   if(useGL){if(mode<5)wire.geometryPass(gl,mode,tier,width,height,t,f,prior,blend);else drawTunnel(mode,width,height,t,travel,f)}
   else{
     ctx.clearRect(0,0,width,height);ctx.save();ctx.translate(width/2,height/2);const size=Math.min(width,height);
     ctx.strokeStyle=gradient;ctx.lineWidth=ratio*(.84+.35*f.energy+.73*f.high);ctx.lineJoin='round';
     if(mode<5)wire.canvasPass(ctx,mode,tier,size,t,f,gradient,ratio,prior,blend);
     else if(mode===5)terrain(t,f);else fallbackTunnel(t,f);
     if(f.pulse>.025){
       ctx.globalAlpha=.47*f.pulse;ctx.lineWidth=ratio*(1.2+1.3*f.pulse);ctx.beginPath();
       ctx.arc(0,0,size*(.53-.34*f.pulse),0,Math.PI*2);ctx.stroke();
     }ctx.restore();
   }
   if(gap<300)observe(gap,performance.now()-begin);
 }
 document.addEventListener('visibilitychange',()=>{last=next=0;resetBudget()});
 stage.classList.add('rendering');change();requestAnimationFrame(tick);
})();
