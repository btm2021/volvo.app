(()=>{
 // Opt in to the exact floating transport used by the games. The stage never reserves its height.
 document.body.classList.add('chill');
 const mesh=document.querySelector('#mesh'),canvas=document.querySelector('#tunnel'),stage=mesh.parentNode;
 const ctx=mesh.getContext('2d'),gl=canvas.getContext('webgl',{antialias:false,alpha:false});
 const U_SEGS=96,V_SEGS=24;
        function generateShapePositions(shapeIndex) {
            const verts = new Float32Array((U_SEGS + 1) * (V_SEGS + 1) * 3);
            let ptr = 0;

            for (let j = 0; j <= V_SEGS; j++) {
                const v = (j / V_SEGS) * Math.PI * 2;
                for (let i = 0; i <= U_SEGS; i++) {
                    const u = (i / U_SEGS) * Math.PI * 2;
                    let x = 0, y = 0, z = 0;

                    if (shapeIndex === 0) {
                        // Torus 4D xoắn
                        const twist = u * 2.0;
                        const r = 0.62 + 0.14 * Math.sin(u * 3.0);
                        const R = 1.95;
                        const cv = Math.cos(v + twist), sv = Math.sin(v + twist);
                        x = (R + r * cv) * Math.cos(u);
                        y = r * sv * 1.25;
                        z = (R + r * cv) * Math.sin(u);
                    } else if (shapeIndex === 1) {
                        // Tesseract 4D xoắn
                        const twist = u * 1.0;
                        const R = 1.75 + 0.35 * Math.cos(u * 4.0);
                        const r = 0.58;
                        const cv = Math.cos(v + twist), sv = Math.sin(v + twist);
                        x = (R + r * cv) * Math.cos(u);
                        y = (R + r * cv) * Math.sin(u) * 0.55 + r * sv * 0.85;
                        z = (R + r * cv) * Math.sin(u);
                    } else if (shapeIndex === 2) {
                        // Nút thắt 5D (Torus Knot)
                        const p = 2, q = 3;
                        const R = 1.5 + 0.55 * Math.cos(q * u);
                        const r = 0.38;
                        const cx = R * Math.cos(p * u);
                        const cy = 0.65 * Math.sin(q * u);
                        const cz = R * Math.sin(p * u);
                        x = cx + r * Math.cos(v + u * 2.0) * Math.cos(p * u);
                        y = cy + r * Math.sin(v + u * 2.0);
                        z = cz + r * Math.cos(v + u * 2.0) * Math.sin(p * u);
                    } else if (shapeIndex === 3) {
                        // Vòng sóng siêu thanh
                        const wave = Math.sin(u * 6.0) * 0.28 + Math.cos(u * 3.0) * 0.18;
                        const R = 2.05 + wave;
                        const r = 0.45 + 0.15 * Math.sin(v * 2.0);
                        x = (R + r * Math.cos(v + u)) * Math.cos(u);
                        y = r * Math.sin(v + u) * 1.1 + wave * 0.8;
                        z = (R + r * Math.cos(v + u)) * Math.sin(u);
                    } else {
                        // Vòng Klein / Mobius kép
                        const R = 1.85;
                        const r = 0.55 + 0.22 * Math.sin(u * 2.0);
                        const half = u * 1.0;
                        const cv = Math.cos(v + half), sv = Math.sin(v + half);
                        x = (R + r * cv) * Math.cos(u);
                        y = r * sv + 0.45 * Math.sin(u * 2.0);
                        z = (R + r * cv) * Math.sin(u);
                    }

                    verts[ptr++] = x;
                    verts[ptr++] = y;
                    verts[ptr++] = z;
                }
            }
            return verts;
        }
    const vertexShaderSource = `
      attribute vec2 a_position;
      void main() {
        gl_Position = vec4(a_position, 0.0, 1.0);
      }
    `;

    const fragmentShaderSource = `
      precision highp float;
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

        // Kaleidoscope radial symmetry folding
        float seg = max(4.0, u_segments);
        float sector = 2.0 * PI / seg;
        angle = mod(angle + u_time * 0.12 + u_mid * 0.56, sector);
        angle = abs(angle - sector * 0.5);

        // Tunnel depth mapping
        float depth = (0.54 + 0.24 * u_bass) / (r + 0.06) + u_travel * 1.1;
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
            fp *= rot(0.35 + u_mid * 0.25 + u_time * 0.08);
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
        // Vignette & core hole
        col *= smoothstep(0.0, 0.09, r);
        col = pow(clamp(col, 0.0, 1.8), vec3(0.92));
        gl_FragColor = vec4(col, 1.0);
      }
    `;

    function compileShader(type, source) {
      if (!gl) return null;
      const shader = gl.createShader(type);
      gl.shaderSource(shader, source);
      gl.compileShader(shader);
      if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
        console.error('Shader compile error:', gl.getShaderInfoLog(shader));
        gl.deleteShader(shader);
        return null;
      }
      return shader;
    }

    let uniforms = {};
    function init(){if (!gl)return;
      const vs = compileShader(gl.VERTEX_SHADER, vertexShaderSource);
      const fs = compileShader(gl.FRAGMENT_SHADER, fragmentShaderSource);
      const program = gl.createProgram();
      if (vs && fs) {
        gl.attachShader(program, vs);
        gl.attachShader(program, fs);
        gl.linkProgram(program);
        if(!gl.getProgramParameter(program,gl.LINK_STATUS))return; gl.useProgram(program);

        const posBuffer = gl.createBuffer();
        gl.bindBuffer(gl.ARRAY_BUFFER, posBuffer);
        gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([
          -1, -1,  1, -1, -1,  1,
          -1,  1,  1, -1,  1,  1
        ]), gl.STATIC_DRAW);

        const posLoc = gl.getAttribLocation(program, 'a_position');
        gl.enableVertexAttribArray(posLoc);
        gl.vertexAttribPointer(posLoc, 2, gl.FLOAT, false, 0, 0);

        uniforms = {
          resolution: gl.getUniformLocation(program, 'u_resolution'),
          time: gl.getUniformLocation(program, 'u_time'),
          travel: gl.getUniformLocation(program, 'u_travel'),
          bass: gl.getUniformLocation(program, 'u_bass'),
          mid: gl.getUniformLocation(program, 'u_mid'),
          treble: gl.getUniformLocation(program, 'u_treble'),
          strike: gl.getUniformLocation(program, 'u_strike'),
          segments: gl.getUniformLocation(program, 'u_segments'),
          pattern: gl.getUniformLocation(program, 'u_pattern'),
          palette: gl.getUniformLocation(program, 'u_palette')
        };
      }
    }
 init();
 const shapes=Array.from({length:5},(_,i)=>generateShapePositions(i)), points=shapes[0].slice();
 const select=document.querySelector('#scene');
 ['Quỹ đạo','Siêu khối','Nút thắt','Sóng âm','Klein','Địa hình','Tinh vân','Mandala','Lăng kính','Vô cực'].forEach((s,i)=>select.add(new Option(String(i+1).padStart(2,'0')+'  ·  '+s,i)));
 let mode=0,last=0,down,useGL=false;
 function change(){
   mode=select.selectedIndex;
   useGL=mode>=6&&!!uniforms.resolution&&!gl.isContextLost();
   mesh.hidden=useGL;canvas.hidden=!useGL
 }
 select.onchange=change;
 function step(d){select.selectedIndex=(mode+d+10)%10;change()}
 document.querySelector('#left').onclick=()=>step(-1);
 document.querySelector('#right').onclick=()=>step(1);
 const toggleControls=()=>document.body.classList.toggle('cinema');
 stage.onpointerdown=e=>{
   if(!e.isPrimary||e.button!==0)return;
   stage.setPointerCapture(e.pointerId);down={id:e.pointerId,x:e.clientX,y:e.clientY};
 };
 stage.onpointerup=e=>{
   if(!down||down.id!==e.pointerId)return;
   const dx=e.clientX-down.x,dy=e.clientY-down.y;down=null;
   if(Math.abs(dx)>38&&Math.abs(dx)>Math.abs(dy)*1.25)step(dx<0?1:-1);
   else if(Math.hypot(dx,dy)<16)toggleControls();
 };
 stage.onlostpointercapture=stage.onpointercancel=()=>{down=null};
 stage.onkeydown=e=>{
   if(e.key==='ArrowLeft'||e.key==='ArrowRight'){e.preventDefault();step(e.key==='ArrowLeft'?-1:1)}
   else if((e.key==='Enter'||e.key===' ')&&!e.repeat){e.preventDefault();toggleControls()}
 };
 canvas.onwebglcontextlost=e=>{e.preventDefault();change()};
 canvas.onwebglcontextrestored=()=>{uniforms={};init();change()};
 const {sin,cos,PI}=Math;
 const band=n=>Number.isFinite(n)?Math.min(1,Math.max(0,n)):0;
 let lo=0,body=0,air=0,strike=0;
 // The Android bridge returns three measured bands, not a full spectrum. BPM-only samples
 // deliberately target zero. Short release tails ease the transition back to the dry scene.
 function react(s,dt){
   const follow=(from,to)=>from+(to-from)*(1-Math.exp(-dt*(to>from?24:8)));
   const live=Number.isFinite(s.bass)&&Number.isFinite(s.mid)&&Number.isFinite(s.high);
   lo=follow(lo,live?band(s.bass):0);body=follow(body,live?band(s.mid):0);air=follow(air,live?band(s.high):0);
   strike=live&&s.beat?1:strike*Math.exp(-dt*5.5);
 }
 function draw(t,dt){
   const el=useGL?canvas:mesh,ratio=Math.min(useGL?1:1.6,(useGL?760:1280)/Math.max(stage.clientWidth,stage.clientHeight));
   const w=Math.max(1,Math.round(stage.clientWidth*ratio)),h=Math.max(1,Math.round(stage.clientHeight*ratio));
   if(el.width!==w||el.height!==h){el.width=w;el.height=h}
   react(window.rhythm.sample(),dt); // sample once so transient kicks are not consumed twice
   const level=.50*lo+.32*body+.18*air,drive=.72*lo+.28*strike;
   stage.classList.add('rendering');
   if(useGL){
     gl.viewport(0,0,w,h);gl.uniform2f(uniforms.resolution,w,h);
     gl.uniform1f(uniforms.time,t);gl.uniform1f(uniforms.travel,t*.46);
     gl.uniform1f(uniforms.bass,drive);gl.uniform1f(uniforms.mid,body);gl.uniform1f(uniforms.treble,air);gl.uniform1f(uniforms.strike,strike);
     gl.uniform1f(uniforms.segments,6+(mode-6)*2);gl.uniform1f(uniforms.pattern,mode-6);gl.uniform1f(uniforms.palette,mode-6);
     gl.drawArrays(gl.TRIANGLES,0,6);return
   }
   ctx.clearRect(0,0,w,h);ctx.save();ctx.translate(w/2,h/2);
   const size=Math.min(w,h),g=ctx.createLinearGradient(-size*.4,-size*.32,size*.4,size*.32);
   const hue=198-80*body;
   g.addColorStop(0,'hsl('+hue+' 90% 61%)');g.addColorStop(.24,'#9cfff4');
   g.addColorStop(.54,'hsl('+(235+66*air)+' 88% 74%)');g.addColorStop(.79,'#ff9973');g.addColorStop(1,'#ffe5b5');
   ctx.strokeStyle=g;ctx.globalCompositeOperation='lighter';
   if(strike>.015){
     const radius=size*(.68-.50*strike);
     ctx.globalAlpha=.5*strike;ctx.lineWidth=ratio*(1.5+2*strike);
     ctx.beginPath();ctx.arc(0,0,radius,0,2*PI);ctx.stroke();
   }
   ctx.lineWidth=ratio*(.75+.45*level+1.1*air);
   if(mode<5){
     const target=shapes[mode],a=t*.46+.64*body,b=.76+.45*sin(t*.58)+.24*body,ca=cos(a),sa=sin(a),cb=cos(b),sb=sin(b);
     for(let k=0;k<points.length;k++)points[k]+=(target[k]-points[k])*.08;
     let k=0;
     for(let j=0;j<V_SEGS;j++){
       ctx.beginPath();ctx.globalAlpha=.29+.21*cos(j*.26+t)+level*.3+air*.16;
       for(let i=0;i<=U_SEGS;i++){
         const x=points[k++],y=points[k++],z=points[k++],v=x*sa+z*ca;
         const scale=size*(.137+.089*drive+.015*air+.01*sin(t*1.1+i*PI/24))/(1-.062*(v*cb-y*sb));
         ctx.lineTo(scale*(x*ca-z*sa),scale*(y*cb+v*sb))
       }
       ctx.stroke()
     }
   }else if(mode===5){
     for(let j=0;j<54;j++){
       const d=(j+t*9%1)/54;ctx.globalAlpha=.14+.65*d;ctx.beginPath();
       for(let i=-60;i<=60;i++){
         const x=i/60;ctx.lineTo(x*w*(.53+d),h*(d*d-.18)-size*(.12*sin(6*x+t+d*7)+.09*cos(12*x-d*5)+.07*sin(23*x+d*12+t*2))*(.58+1.25*drive+.64*body))
       }ctx.stroke()
     }
   }else{
     for(let j=0;j<32;j++){
       const z=((j+t*4)%32)/32;ctx.globalAlpha=.75*(1-z);ctx.beginPath();
       for(let i=0;i<=192;i++){
         const a=i*PI/96,r=size*(.86+.37*drive+.13*air)*z*z*(.72+.18*sin(a*mode+t+z*8)+.09*cos(a*mode*2-t));
         ctx.lineTo(r*cos(a+z),r*sin(a+z))
       }ctx.stroke()
     }
   }
   ctx.restore()
 }
 function tick(ms){if(!document.hidden&&ms-last>=32){const dt=Math.min(.12,(ms-last)*.001);last=ms;draw(window.rhythm.position()*.001,dt)}requestAnimationFrame(tick)}
 requestAnimationFrame(tick)
})();
