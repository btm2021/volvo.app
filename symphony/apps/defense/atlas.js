// Hand-drawn sprite atlas. Rasterise once, then reuse the same images for all units.
window.makeCitadelArt = function() {
  const atlas = {};
  const ink='#142232', gold='#ffc565', stone='#c1d3d4', slate='#59768a';
  let c;
  function path(d,fill,stroke=ink,w=3){
    const p=new Path2D(d);
    if(fill){c.fillStyle=fill;c.fill(p)}
    if(stroke){c.lineWidth=w;c.strokeStyle=stroke;c.stroke(p)}
  }
  function sprite(id,paint){
    const img=atlas[id]=document.createElement('canvas');
    img.width=img.height=240;c=img.getContext('2d');c.scale(2.4,2.4);
    c.lineJoin=c.lineCap='round';
    c.fillStyle='#07152566';c.beginPath();c.ellipse(50,85,39,10,0,0,7);c.fill();
    paint();
  }
  function fort(x,y,s,roof){
    c.save();c.translate(x,y);c.scale(s,s);
    path('M-16 0H16L20 44H-20Z',stone);
    path('M0 2H15L18 42H0Z',slate,null);
    path('M-21 36H21V45H-21Z','#82979c');
    path('M-20 0L0 -30L20 0Z',roof);
    path('M-20 0L0 -30L-6 0Z','#ffffff49',null);
    path('M-21 0H21V6H-21Z',gold);
    path('M-3 24V14Q0 9 3 14V24Z',ink);
    path('M-14 29H-7M9 11H14',null,'#46617a',2);c.restore();
  }
  sprite('keep',()=>{
    path('M50 23V3L77 8L50 15','#ff8054',ink,2);
    fort(50,44,.98,'#e85f44');
    fort(20,52,.78,'#d94448');fort(80,52,.78,'#d94448');
    path('M30 86V59H39V64H46V59H54V64H61V59H70V86Z',stone);
    path('M41 86V76Q50 61 59 76V86Z','#603a37');
    path('M47 85V74M53 85V74',null,gold,1.4);
  });
  const colours={archer:'#84ee95',cannon:'#ff9955',frost:'#6ce7ff',tesla:'#d593ff'};
  for(const [id,h] of Object.entries(colours))sprite(id,()=>{
    path('M16 75L28 48H72L84 75V86L50 94L16 86Z',slate);
    path('M20 73L30 50H50V85L20 79Z',stone,null);
    path('M16 73L50 81L84 73V82L50 90L16 82Z',gold);
    path('M11 40L50 30L89 40V55L50 65L11 55Z',slate);
    path('M11 40L50 29L89 40L50 51Z',stone);
    path('M17 48L48 57M54 57L83 48',null,h,4);
    if(id==='archer'){
      path('M50 4L10 31L19 38L50 31L81 38L90 31Z','#228564');
      path('M50 4L19 29L44 24Z',h,null);
      path('M30 35Q48 57 70 35M50 49V16L42 25M50 16L58 25',null,gold,4);
    }else if(id==='cannon'){
      path('M31 41L39 10H61L69 41L50 49Z','#32465e');
      path('M30 28H70V36H30Z',h);
      path('M32 6H68V19H32Z',gold);
      path('M39 10H61V15H39Z',ink,null);
    }else{
      path('M24 41L15 18L36 32L50 44L68 31L85 18L76 41L50 51Z',h);
      path('M50 2L68 24L50 51L32 24Z',h);
      path('M50 5V44L35 24Z','#fff9',null);
      if(id==='tesla')path('M58 9L39 26H50L42 42L62 22H51Z','#fff',ink,1.6);
    }
  });
  for(const [id,col] of Object.entries({grunt:'#e87353',runner:'#f5b847',brute:'#a488ef',boss:'#f04545'}))sprite(id,()=>{
    path('M20 87L28 53L50 46L73 53L80 87L58 81L50 91L38 81Z',col);
    path('M18 50Q15 13 50 14Q85 13 82 50L69 71H31Z',ink);
    path('M15 45Q15 12 50 12Q85 12 85 45L50 36Z',col);
    path('M23 35Q28 20 46 18L39 30Z','#ffffff66',null);
    path('M28 47L44 52L41 59L30 55ZM72 47L56 52L59 59L70 55Z','#fff5a0',null);
    if(id==='runner')path('M17 54L2 23L26 38M83 54L98 23L74 38',gold);
    if(id==='boss'||id==='brute'){
      path('M23 41Q0 36 7 6Q16 25 31 22ZM77 41Q100 36 93 6Q84 25 69 22Z','#ffebc6');
      path('M6 68L18 55L36 65L26 81L6 79ZM94 68L82 55L64 65L74 81L94 79Z',col);
    }
    if(id==='boss')path('M32 31L24 6L42 16L50 2L58 16L76 6L68 31Z',gold);
  });
  for(let i=0;i<3;i++)sprite('pine'+i,()=>{
    path('M43 87V55H57V87Z','#8e6244');
    for(let j=0;j<3;j++){
      c.save();c.translate(50,76-j*20);c.scale(1-j*.17,1-j*.08);
      path('M-42 0L0 -46L42 0L17 -3L0 6L-22 -2Z',['#14514a','#176754','#286957'][i],'#103839',2);
      path('M-38 -2L0 -43L-8 -14L4 -14L-18 -6Z',['#389572','#76b169','#45978a'][i],null);c.restore();
    }
  });
  return atlas;
};
