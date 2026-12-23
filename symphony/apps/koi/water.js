// Hồ Koi: draws the pond floor and the fish, then looks at them through moving water.
window.koiWater = canvas => {
  const gl = canvas.getContext('webgl', { alpha: false, antialias: false, premultipliedAlpha: true, powerPreference: 'high-performance' });
  if (!gl) return null;
  const MAX = 16;
  function program(vs, fs) {
    const p = gl.createProgram();
    for (const [type, src] of [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, fs]]) {
      const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s);
      if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s));
      gl.attachShader(p, s);
    }
    gl.bindAttribLocation(p, 0, 'aPos'); gl.bindAttribLocation(p, 1, 'aUv'); gl.linkProgram(p);
    if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p));
    const u = {};
    for (let i = 0; i < gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); i++) { const name = gl.getActiveUniform(p, i).name.replace('[0]', ''); u[name] = gl.getUniformLocation(p, name); }
    return { p, u };
  }
  const HEAD = '#ifdef GL_FRAGMENT_PRECISION_HIGH\nprecision highp float;\n#else\nprecision mediump float;\n#endif\n';
  const SPRITE = program(
    'attribute vec2 aPos;attribute vec2 aUv;uniform vec2 uRes;varying vec2 vUv;void main(){vUv=aUv;gl_Position=vec4(aPos.x/uRes.x*2.-1.,1.-aPos.y/uRes.y*2.,0.,1.);}',
    HEAD + `varying vec2 vUv;uniform sampler2D uTex;uniform float uAlpha,uShadow,uHaze,uBias,uLit;uniform vec3 uWater,uGlow;
    void main(){
      vec4 c=texture2D(uTex,vUv,uBias);
      if(uLit>0.){gl_FragColor=vec4(uGlow*c.a*uAlpha,0.);return;}
      if(uShadow>0.){gl_FragColor=vec4(0.,0.,0.,c.a*uShadow);return;}
      c.rgb=mix(c.rgb,uWater*c.a,uHaze);
      gl_FragColor=c*uAlpha;
    }`);
  const WATER = program(
    'attribute vec2 aPos;varying vec2 v;void main(){v=aPos*.5+.5;gl_Position=vec4(aPos,0.,1.);}',
    HEAD + `varying vec2 v;uniform sampler2D uScene,uCaustic;uniform vec2 uRes,uOrigin;uniform float uTime,uUnit,uBeat,uKick,uMid,uHigh,uFlow;uniform vec3 uSky,uLight;uniform vec4 uRip[${MAX}];
    void main(){
      vec2 p=vec2(v.x,1.-v.y)*uRes;
      vec2 off=vec2(sin(p.y*.022+uTime*.9)+sin((p.x+p.y)*.013-uTime*.7),cos(p.x*.019-uTime*.8)+sin((p.x-p.y)*.016+uTime*.6))*1.5*uUnit;
      vec2 stream=vec2(sin(p.y*.009+uFlow),cos(p.x*.008-uFlow));
      off+=stream*(uMid*4.2)*uUnit;
      vec2 delta=(p-uOrigin*uRes)/max(1.,min(uRes.x,uRes.y));
      float lens=max(0.,1.-length(delta)*2.8);
      off-=delta*lens*uKick*14.*uUnit;
      float crest=0.;
      for(int i=0;i<${MAX};i++){
        vec4 r=uRip[i];
        if(r.w>0.){
          vec2 d=p-r.xy;float l=length(d)+.001,x=(l-r.z)/(12.*uUnit);
          if(abs(x)<2.6){float e=exp(-x*x)*r.w;off+=d/l*sin(x*3.)*e*10.*uUnit;crest+=e*cos(x*3.)*dot(d/l,vec2(-.6,-.8));}
        }
      }
      vec3 col=texture2D(uScene,v+vec2(off.x,-off.y)/uRes).rgb;
      vec2 c=(p+off*3.)/(300.*uUnit);
      float a=texture2D(uCaustic,c+uTime*vec2(.022,.014)+stream*.033*uMid).r;
      float b=texture2D(uCaustic,c*1.27+uTime*vec2(-.017,.02)).r;
      float web=.52*min(a,b)+.48*max(a,b);
      vec3 caustic=mix(uLight,vec3(.49,.98,.80),uMid*.55);
      col+=caustic*web*(.12+.49*uKick+.29*uMid)*(col*1.38+.32);
      col+=vec3(.17,.11,.035)*lens*uKick*(.22+.78*web);
      vec2 q=(p-uRes*vec2(.86,.04))/max(uRes.x,uRes.y);
      float sky=max(0.,1.-length(q)*1.35);
      float swell=sin(p.x*.011+uTime*.5+sin(p.y*.017-uTime*.4)*2.)*sin(p.y*.009-uTime*.3);
      col+=uSky*(sky*sky*(.2+uBeat*.07)+max(0.,swell)*.028);
      col+=uSky*max(crest,0.)*.55-max(-crest,0.)*.1;
      float glint=pow(max(0.,sin(p.x*.09+off.y*.9+uTime*1.3)*sin(p.y*.075+off.x*.8-uTime)),18.);
      col+=vec3(glint)*sky*(.25+uHigh*.9);
      vec2 e=v-.5;col*=1.-dot(e,e)*.42;
      gl_FragColor=vec4(col,1.);
    }`);

  const mesh = gl.createBuffer(), quad = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, quad); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
  const cache = new Map();
  let frame = 0, w = 1, h = 1, scene = null, fbo = null;
  function upload(source, kind) {
    const tex = gl.createTexture(), pot = kind === 'sprite', repeat = kind === 'tile';
    gl.bindTexture(gl.TEXTURE_2D, tex);
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, source);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, repeat ? gl.REPEAT : gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, repeat ? gl.REPEAT : gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, pot ? gl.LINEAR_MIPMAP_LINEAR : gl.LINEAR);
    if (pot) gl.generateMipmap(gl.TEXTURE_2D);
    return tex;
  }
  // Textures are made on first use and dropped once nothing has drawn them for a while.
  function texture(source, kind = 'sprite') {
    let item = cache.get(source);
    if (!item) cache.set(source, item = { tex: upload(source, kind) });
    item.used = frame;
    return item.tex;
  }
  function resize(cssW, cssH, dpr) {
    w = cssW; h = cssH;
    canvas.width = Math.max(1, Math.floor(w * dpr)); canvas.height = Math.max(1, Math.floor(h * dpr));
    if (scene) { gl.deleteTexture(scene); gl.deleteFramebuffer(fbo); }
    scene = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, scene);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, canvas.width, canvas.height, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
    for (const [k, val] of [[gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE], [gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR]]) gl.texParameteri(gl.TEXTURE_2D, k, val);
    fbo = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, fbo);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, scene, 0);
  }
  // vertices: x, y, u, v for each corner of a triangle strip.
  function draw(source, vertices, { alpha = 1, shadow = 0, haze = 0, bias = 0, water = [0, 0, 0], kind = 'sprite', glow = null } = {}) {
    const tex = texture(source, kind), u = SPRITE.u;
    gl.useProgram(SPRITE.p);
    gl.uniform2f(u.uRes, w, h); gl.uniform1f(u.uAlpha, alpha); gl.uniform1f(u.uShadow, shadow); gl.uniform1f(u.uHaze, haze); gl.uniform1f(u.uBias, bias); gl.uniform3fv(u.uWater, water);
    gl.uniform1f(u.uLit, glow ? 1 : 0); if (glow) gl.uniform3fv(u.uGlow, glow);
    gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, tex);
    gl.bindBuffer(gl.ARRAY_BUFFER, mesh); gl.bufferData(gl.ARRAY_BUFFER, vertices, gl.STREAM_DRAW);
    gl.enableVertexAttribArray(0); gl.enableVertexAttribArray(1);
    gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 16, 0); gl.vertexAttribPointer(1, 2, gl.FLOAT, false, 16, 8);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, vertices.length / 4);
  }
  function begin() {
    frame++;
    gl.bindFramebuffer(gl.FRAMEBUFFER, fbo);
    gl.viewport(0, 0, canvas.width, canvas.height);
    gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
  }
  const rip = new Float32Array(MAX * 4);
  // Show the scene through the water. Anything drawn after this is above the surface.
  function surface(caustics, o) {
    const u = WATER.u;
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    gl.viewport(0, 0, canvas.width, canvas.height);
    gl.disable(gl.BLEND);
    gl.useProgram(WATER.p);
    rip.fill(0);
    o.ripples.slice(-MAX).forEach((r, i) => rip.set(r, i * 4));
    gl.uniform4fv(u.uRip, rip);
    gl.uniform2f(u.uRes, w, h); gl.uniform1f(u.uTime, o.time); gl.uniform1f(u.uUnit, o.unit); gl.uniform1f(u.uBeat, o.beat); gl.uniform1f(u.uKick, o.kick); gl.uniform1f(u.uMid, o.mid); gl.uniform1f(u.uHigh, o.high);gl.uniform1f(u.uFlow,o.flow);gl.uniform2f(u.uOrigin,o.origin.x,o.origin.y);
    gl.uniform3fv(u.uSky, o.sky); gl.uniform3fv(u.uLight, o.light);
    gl.uniform1i(u.uScene, 0); gl.uniform1i(u.uCaustic, 1);
    gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, texture(caustics, 'tile'));
    gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, scene);
    gl.bindBuffer(gl.ARRAY_BUFFER, quad); gl.disableVertexAttribArray(1); gl.enableVertexAttribArray(0);
    gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    gl.enable(gl.BLEND);
    if (frame % 240 === 0) for (const [source, item] of cache) if (frame - item.used > 240) { gl.deleteTexture(item.tex); cache.delete(source); }
  }
  return { resize, begin, draw, surface, lost: () => gl.isContextLost(), textures: () => cache.size };
};
