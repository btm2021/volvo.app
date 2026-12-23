// Shared painter lifecycle only. No tempo acquisition, player commands, or substitute FFT.
(() => {
  'use strict';
  window.FjordRecital={
    mount(scene){
      const stage=document.getElementById('recitalStage'),canvas=document.getElementById('recitalCanvas');
      const ctx=canvas.getContext('2d'),motion=window.FjordMusicMotion.create(),body=document.body,
        btn=document.getElementById('recitalMusic'),reduced=matchMedia('(prefers-reduced-motion: reduce)');
      body.classList.add('chill','recital');body.classList.toggle('recitalMusic',!matchMedia('(max-height:460px)').matches);
      let w=0,h=0,dpr=0,raf=0,previous=null;
      function size(){
        const b=stage.getBoundingClientRect(),nw=Math.max(1,Math.round(b.width)),nh=Math.max(1,Math.round(b.height));
        const nd=Math.min(devicePixelRatio||1,1.6,Math.sqrt(1200000/(nw*nh)));
        if(w===nw&&h===nh&&nd===dpr)return;
        w=nw;h=nh;dpr=nd;canvas.width=Math.max(1,Math.round(w*nd));canvas.height=Math.max(1,Math.round(h*nd));
        ctx?.setTransform(canvas.width/w,0,0,canvas.height/h,0,0);scene.size?.(w,h,nd);
      }
      function bar(){
        const open=body.classList.contains('recitalMusic')&&!body.classList.contains('cinema');
        btn.setAttribute('aria-expanded',String(open));btn.title=open?'Ẩn trình phát nhạc':'Hiện trình phát nhạc';
      }
      btn.onclick=()=>{
        const open=btn.getAttribute('aria-expanded')==='true';body.classList.remove('cinema');
        body.classList.toggle('recitalMusic',!open);bar();
      };
      new MutationObserver(bar).observe(body,{attributes:true,attributeFilter:['class']});bar();
      new ResizeObserver(size).observe(stage);window.addEventListener('resize',size);size();
      function loop(t){
        raf=0;if(document.hidden)return;
        const dt=previous===null?1/60:Math.max(0,Math.min(.075,(t-previous)/1000));previous=t;
        // One read: transport supplies measured bands only; the choreography has its own motion.
        const raw=window.fjordOutput?.sample(),m=motion.update(raw,dt,t*.001);
        if(ctx)scene.draw(ctx,w,h,dt,m,reduced.matches);
        raf=requestAnimationFrame(loop);
      }
      function run(){if(raf)cancelAnimationFrame(raf);raf=0;previous=null;if(!document.hidden)raf=requestAnimationFrame(loop)}
      canvas.addEventListener('pointerdown',e=>{
        if(sceneless()||e.button!==0)return;
        const b=canvas.getBoundingClientRect();scene.touch?.(e.clientX-b.left,e.clientY-b.top,w,h);
      });
      function sceneless(){return !scene.touch||document.hidden}
      document.addEventListener('visibilitychange',run);window.addEventListener('pageshow',e=>{if(e.persisted)run()});run();
    }
  };
})();
