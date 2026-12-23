// Original hand-drawn lacquer puppets, instruments and theatre. Static engraving
// is cached once; only the armatures, water, ribbons and flying swallows move.
(() => {
  'use strict';
  const TAU=Math.PI*2, ink='#292c32',gold='#f5cf8a',paper='#f2cc9b',skin='#e9a977';
  const palettes=[['#c7503c','#ee9268','#762f37'],['#33847b','#9ac9a3','#265350'],['#c69248','#eed090','#80513b']];
  const path=(c,d,fill,stroke,w=1)=>{const p=new Path2D(d);if(fill){c.fillStyle=fill;c.fill(p)}if(stroke){c.strokeStyle=stroke;c.lineWidth=w;c.stroke(p)}};
  function oval(c,x,y,rx,ry,colour,link,lw=1){if(rx<=0||ry<=0)return;c.beginPath();c.ellipse(x,y,rx,ry,0,0,TAU);if(colour){c.fillStyle=colour;c.fill()}if(link){c.strokeStyle=link;c.lineWidth=lw;c.stroke()}}
  function line(c,x,y,X,Y,col,w){c.beginPath();c.moveTo(x,y);c.lineTo(X,Y);c.strokeStyle=col;c.lineWidth=w;c.stroke()}
  function sprite(draw,i){const cv=document.createElement('canvas');cv.width=352;cv.height=402;const c=cv.getContext('2d');c.setTransform(2,0,0,2,172,350);c.lineCap=c.lineJoin='round';draw(c,i);return cv}
  function puppet(c,i){const [robe,light,dark]=palettes[i];
    // A lacquer foot block and pleated silk skirt, woven collar and brocade sash.
    path(c,'M-50-12Q-48-29-44-42L-15-34-6-13-5-8Q-12-2-25-5L-34-13Q-47-3-54-5Z',dark,ink,2);
    path(c,'M-44-23Q-50-17-59-13Q-61-9-52-9L-36-14M-18-16Q-11-14-2-9Q0-6-7-6L-24-9',ink);
    path(c,'M-38-105Q-26-111-15-105L-7-96-7-62Q0-41 7-22Q-14-12-35-21L-49-18-55-23Q-43-55-49-83L-48-98Z',robe,ink,2.8);
    path(c,'M-42-102-28-87-14-104-10-98-26-77-45-93Z',gold,dark,1.2);
    path(c,'M-42-95-26-80-16-92M-30-80Q-32-60-29-42M-48-24Q-26-30 1-24',null,dark,1.5);
    path(c,'M-48-60Q-30-53-7-60L-6-52Q-29-46-48-52Z',gold,ink,1.2);
    path(c,'M-19-55Q-5-57 2-43L0-31Q-9-36-15-49L-20-40-25-43Z',light,dark,1.2);
    for(let n=0;n<5;n++){const x=-46+n*9;path(c,`M${x}-31l3-4 3 4-3 3z`,light)}
    path(c,'M-41-79q3-5 7 0l-4 4zM-20-70q4-5 7 0l-4 4z',light);
    // Painted profile, arched brow, ear, lip and tied headdress.
    path(c,'M-36-113-32-101Q-28-97-23-103L-22-117Z',skin,ink,1.8);
    path(c,'M-48-132Q-47-146-31-146Q-12-147-9-133L-9-127-4-122Q-3-120-9-119L-10-113Q-14-104-26-106Q-39-109-44-118Q-52-120-48-132Z',skin,ink,2.5);
    path(c,'M-42-135Q-23-143-12-135L-10-131Q-19-137-31-134L-37-122Q-45-126-45-119L-48-130Z',ink);
    path(c,'M-27-130q9-5 13-1M-24-125q5-4 10-1',null,ink,2);oval(c,-17,-125,1.5,1.8,ink);path(c,'M-10-114q-6 4-12 0',null,'#9d4338',1.8);
    oval(c,-37,-122,3.6,4.3,paper,dark,.8);oval(c,-21,-119,3.5,2,'#d68166');oval(c,-38,-116,1.6,2.3,gold);
    if(i===0){path(c,'M-48-130Q-56-140-52-147L-44-148Q-49-156-40-159Q-27-167-21-156Q-4-155-5-140L-11-135Q-27-143-48-130Z',dark,ink,2.5);path(c,'M-48-137Q-25-148-8-141L-6-137Q-29-144-48-132Z',light);oval(c,-29,-149,4,4.7,gold,ink,.8);path(c,'M-48-138-58-130-52-126-62-119-49-123-43-133Z',robe,ink,1.2)}
    else if(i===1){path(c,'M-54-132Q-51-143-41-150L-32-161Q-21-149-8-145L2-138Q-21-139-50-129Z',light,ink,2.8);path(c,'M-50-132Q-27-144-3-138M-34-155-28-140',null,dark,1.4);path(c,'M-45-129Q-36-109-22-113',null,gold,1.4)}
    else{oval(c,-42,-144,9,9.5,ink);path(c,'M-52-133Q-50-147-33-149Q-16-152-7-141L-8-136Q-27-143-50-130Z',dark,ink,2);path(c,'M-48-136Q-31-145-13-140',null,gold,2.7);for(let n=0;n<5;n++){const a=n*TAU/5;oval(c,-45+Math.cos(a)*4,-145+Math.sin(a)*4,2.4,2.6,'#f3b382')}oval(c,-45,-145,2.3,2.3,gold)}
  }
  function instrument(c,i){
    if(i===0){path(c,'M-6-22-15 2-9 3 8-18m38-3 12 23 7-2-8-25','#754738',ink,2);
      path(c,'M-15-52Q-16-29-9-21Q14-8 48-18Q63-21 66-49Z','#ac493a',ink,2.4);
      path(c,'M-11-45-5-23 3-36 9-19 18-33 26-17 36-33 44-20 53-37 58-26 63-44',null,'#edb880',1.9);
      path(c,'M-9-21q35 15 67-3',null,'#632f36',3);oval(c,25,-51,41,15,'#844638',ink,2.5);oval(c,25,-52,36.5,12,'#ebc292','#d9a575',1.4);
      oval(c,25,-52,17,6.4,null,'#b87d5f',1.3);oval(c,25,-52,10.6,3.9,'#b36049');
      for(let n=0;n<9;n++){const a=n/8*Math.PI;oval(c,25+39*Math.cos(a),-50+13.3*Math.sin(a),1.15,1.05,gold)}
    }else if(i===1){path(c,'M-9-45-11-7-4-6l7-27m34-1 12 25 6-1-8-34','#73483b',ink,2);
      path(c,'M-16-51 34-65 61-51 56-27 3-18-14-31Z','#a76b46',ink,2.3);
      path(c,'M-15-51 35-65 61-51 5-38Z','#e4b376',ink,2);path(c,'M-2-48q12-8 21-9l8 4q-5 5-21 8zM31-51q5-6 12-5l4 3-11 4z','#553b38');
      path(c,'M1-36 3-21m6-5 7-5 7 2 7-5 7 2 8-5 8 2',null,'#f0ca88',1.4);
    }else{
      path(c,'M-4-4 12-16 49-8M15-17 27-64',null,ink,5);path(c,'M-4-5 12-16 47-9M15-17 26-64',null,'#b98757',2.4);
      path(c,'M-17-48Q1-48 10-59Q14-67 22-67Q28-67 34-58Q45-49 61-49Q48-36 18-37Q-6-38-17-48Z','#cf9e58',ink,2.4);
      path(c,'M-16-49Q11-33 59-49M-9-49Q13-39 50-49M15-60Q22-65 29-58',null,'#f6d58d',1.45);oval(c,22,-65,3.4,2.4,gold,ink,1);
    }
  }
  function cloud(c,x,y,k){c.save();c.translate(x,y);c.scale(k,k);const d='M-88 7q15 0 24-11t27-4q12-18 34-4 13-11 30-4 15-5 25 2t39 7m-151 17q13-2 24-10t22-3 29-5 30-5 28 3m-94 22q16-10 33-8t28-4';path(c,d,null,'#ecba855e',1.35);c.restore()}
  function landscape(cv,W,H,pX,pY){const c=cv.getContext('2d'),sx=cv.width/W,sy=cv.height/H;c.setTransform(sx,0,0,sy,0,0);const sky=c.createLinearGradient(0,0,W*.40,H);sky.addColorStop(0,'#28303e');sky.addColorStop(.39,'#68474b');sky.addColorStop(.66,'#b57e62');sky.addColorStop(1,'#39575a');c.fillStyle=sky;c.fillRect(0,0,W,H);
    const r=Math.min(W*.27,H*.19),cx=pX,cy=pY;oval(c,cx,cy,r,r,'#e7a86d');oval(c,cx,cy,r*1.07,r*1.07,null,'#e6b77d63',1);oval(c,cx,cy,r*1.13,r*1.13,null,'#e6b77d45',1);
    c.save();c.beginPath();c.arc(cx,cy,r,0,TAU);c.clip();for(let i=0;i<13;i++){const y=cy-r+(i+.6)*r*2/13;line(c,cx-r,y,cx+r,y,'#bf81696b',i%3?1:2)}c.restore();
    cloud(c,W*.11,H*.265,Math.max(.7,W/560));cloud(c,W*.78,H*.245,Math.max(.6,W/730));cloud(c,W*.9,H*.38,Math.max(.4,W/1000));
    for(let j=0;j<2;j++){c.beginPath();c.moveTo(-5,H);c.lineTo(-5,H*(.47+j*.06));for(let i=0;i<=19;i++){const x=i*W/18,y=H*(.45+j*.065+.033*Math.sin(i*(1.55+j*.11))+.024*Math.cos(i*2.14+j*2));c.lineTo(x,y)}c.lineTo(W+5,H);c.closePath();c.fillStyle=j?'#525955':'#666262';c.fill()}
    const top=H*.51;const water=c.createLinearGradient(0,top,W*.2,H);water.addColorStop(0,'#5a6c65');water.addColorStop(.25,'#405e59');water.addColorStop(.68,'#274a4c');water.addColorStop(1,'#192e36');c.fillStyle=water;c.fillRect(0,top,W,H-top);
    // Hand-cut roof and its brass joinery. Side curtains keep the centre clear.
    c.save();c.scale(W/900,H/650);path(c,'M-20 23Q45 68 104 66Q245 56 450 26Q665 58 798 66Q865 65 922 17L926 48Q875 99 800 99Q612 83 450 60Q258 88 101 99Q37 95-21 55Z','#222c34');path(c,'M-10 43Q44 85 102 81Q246 72 450 43Q665 76 799 82Q861 83 916 40',null,'#c69767',3.1);path(c,'M-6 56Q43 96 100 89Q275 77 450 53Q662 86 800 91Q865 89 910 52',null,'#604f49',2);c.restore();
    let seed=19373;const rnd=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296);
    for(let i=0;i<185;i++){const a=rnd(),y=top+(H-top)*a,x=rnd()*W,dx=(.012+.047*rnd())*W*(.29+a);line(c,x,y,x+dx,y+.8,(i%4?'#a2b59a2b':'#e8be874d'),.6+a*.8)}
    for(let i=0;i<430;i++){const x=rnd()*W,y=rnd()*H;c.fillStyle=i%3?'#fff0c313':'#1b283825';c.fillRect(x,y,1+rnd()*1.7,.7)}
  }
  window.DrumWoodcut={palettes,body:[0,1,2].map(i=>sprite(puppet,i)),inst:[0,1,2].map(i=>sprite(instrument,i)),landscape,oval,line};
})();
