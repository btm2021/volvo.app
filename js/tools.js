const number=n=>n.toLocaleString('vi-VN',{maximumFractionDigits:3});
function form(id,fields,compute){
  mounts[id]=panel=>{
    const inputs=fields.map(([label,value])=>{
      const el=document.createElement('label');
      el.textContent=label;
      const input=document.createElement('input');
      input.type='number';
      input.step='any';
      input.value=value;
      el.append(input);
      panel.append(el);
      return input;
    });
    const output=document.createElement('h2');
    panel.append(output);
    const update=()=>{
      const values=inputs.map(el=>el.valueAsNumber);
      output.textContent=values.every(Number.isFinite)?compute(...values):'Nhập đủ các ô';
    };
    inputs.forEach(el=>el.oninput=update);
    update();
  };
}
form('split',[['Tổng tiền (₫)',500000],['Số người',4]],(v,n)=>
  v>=0&&Number.isInteger(n)&&n>0?number(Math.ceil(v/n))+' ₫ / người':'Kiểm tra số tiền và số người');
form('fuel',[['Quãng đường (km)',100],['Lít / 100 km',8],['Giá mỗi lít (₫)',22000]],(d,l,p)=>
  Math.min(d,l,p)>=0?number(d*l/100)+' lít · '+number(d*l*p/100)+' ₫':'Nhập giá trị không âm');
mounts.convert=panel=>{
  panel.innerHTML='<select><option>km → dặm</option><option>dặm → km</option><option>°C → °F</option><option>°F → °C</option><option>bar → psi</option><option>psi → bar</option></select><input aria-label="Giá trị" type="number" value="1"><h2></h2>';
  function update(){
    const v=find('input').valueAsNumber;
    find('h2').textContent=Number.isFinite(v)?number([v/1.609344,v*1.609344,v*1.8+32,(v-32)/1.8,v*14.503774,v/14.503774][find('select').selectedIndex]):'';
  }
  find('input').oninput=find('select').onchange=update;
  update();
};
mounts.calc=panel=>{
  panel.innerHTML='<input readonly aria-label="Kết quả"><div class="board" style="grid-template-columns:repeat(4,1fr);width:min(100%,50vh)"></div>';
  const screen=find('input');
  let left,op,fresh=true;
  screen.value='0';
  for(const key of ['7','8','9','÷','4','5','6','×','1','2','3','−','0','.','=','+','C','⌫','±','%']){
    button(key,()=>{
      const v=Number(screen.value);
      if(key==='C'||!Number.isFinite(v)){left=op=null;fresh=true;screen.value='0';return}
      if(/[0-9.]/.test(key)){
        if(fresh)screen.value='0';
        fresh=false;
        if(key==='.'&&screen.value.includes('.'))return;
        screen.value=screen.value==='0'&&key!=='.'?key:screen.value+key;
      }else if(key==='⌫')screen.value=screen.value.slice(0,-1).replace(/^-$|^$/,'0');
      else if(key==='±'||key==='%')screen.value=key==='±'?-v:v/100;
      else{
        if(op&&!fresh){
          const value={'+':left+v,'−':left-v,'×':left*v,'÷':left/v}[op];
          screen.value=Number.isFinite(value)?Number(value.toPrecision(12)):'Lỗi';
        }
        left=Number(screen.value);
        op=key==='='?null:key;
        fresh=true;
      }
    },find('.board'));
  }
};
mounts.notes=panel=>{
  const key='minios_notes_v1',notes=read(key,[]);
  function list(){
    panel.replaceChildren();
    button('+ Ghi chú mới',()=>edit({title:'',content:'',id:Date.now()}),panel);
    for(const item of notes)button(item.title||item.content.slice(0,50)||'Chưa đặt tên',()=>edit(item),panel).style.width='100%';
  }
  function edit(item){
    panel.innerHTML='<input placeholder="Tiêu đề"><textarea placeholder="Nội dung"></textarea>';
    const title=find('input'),body=find('textarea');
    title.value=item.title;
    body.value=item.content;
    title.oninput=body.oninput=()=>{
      if(!notes.includes(item))notes.unshift(item);
      item.title=title.value;
      item.content=body.value;
      item.updatedAt=Date.now();
      save(key,notes);
    };
    button('‹ Danh sách',list,panel);
    button('Xóa',()=>{
      if(notes.includes(item)&&confirm('Xóa ghi chú này?')){
        notes.splice(notes.indexOf(item),1);
        save(key,notes);
        list();
      }
    },panel);
  }
  list();
};
mounts.tasks=panel=>{
  const key='minios_todos_v1',tasks=read(key,[]);
  panel.innerHTML='<form class="row"><input required placeholder="Việc mới"><button>Thêm</button></form><section id="list"></section>';
  function draw(){
    find('#list').replaceChildren();
    tasks.forEach((item,i)=>{
      const row=document.createElement('div');
      row.className='row';
      find('#list').append(row);
      button((item.done?'✓ ':'○ ')+item.text,()=>{item.done=!item.done;update()},row);
      button('Xóa',()=>{tasks.splice(i,1);update()},row).style.flex='0 0 72px';
    });
  }
  function update(){save(key,tasks);draw()}
  find('form').onsubmit=e=>{
    e.preventDefault();
    const text=find('input').value.trim();
    if(text)tasks.unshift({id:Date.now(),text,done:false});
    find('input').value='';
    update();
  };
  draw();
};
mounts.random=panel=>{
  panel.innerHTML='<textarea placeholder="Mỗi dòng một lựa chọn"></textarea><h2></h2>';
  button('Chọn ngẫu nhiên',()=>{
    const options=find('textarea').value.split('\n').map(s=>s.trim()).filter(Boolean);
    find('h2').textContent=options[Math.floor(Math.random()*options.length)]||'Hãy nhập lựa chọn';
  },panel);
};
for(const id of ['timer','watch','focus']){
  mounts[id]=panel=>{
    const watch=id==='watch';
    panel.innerHTML=(id==='timer'?'<label>Số phút<input type="number" min="0.01" step="any" value="5"></label>':'')+'<div class="big"></div><div class="row"></div><p>Giữ công cụ này mở để tiếp tục đếm.</p>';
    let elapsed=0,start=null;
    const toggle=button('Bắt đầu',()=>{
      if(start===null){
        if(!watch&&!(duration()>elapsed))return;
        start=Date.now();
        toggle.textContent='Tạm dừng';
        if(find('input'))find('input').disabled=true;
      }else{
        elapsed+=Date.now()-start;
        start=null;
        toggle.textContent='Tiếp tục';
      }
      draw();
    },find('.row'));
    function reset(){
      start=null;elapsed=0;toggle.textContent='Bắt đầu';
      if(find('input'))find('input').disabled=false;
      draw();
    }
    button('Đặt lại',reset,find('.row'));
    function duration(){return (id==='timer'?Number(find('input').value):25)*60000}
    function draw(){
      const t=elapsed+(start===null?0:Date.now()-start);
      const seconds=watch?Math.floor(t/1000):Math.ceil((duration()-t)/1000);
      if(!watch&&seconds<=0&&start!==null){
        reset();
        notice('Đã hết giờ!');
        return;
      }
      find('.big').textContent=seconds<0?'—':Math.floor(seconds/60)+':'+String(seconds%60).padStart(2,'0');
    }
    draw();
    const tick=setInterval(()=>{if(start!==null&&!document.hidden)draw()},500);
    return ()=>clearInterval(tick);
  };
}
mounts.world=panel=>{
  const zones=['Asia/Ho_Chi_Minh','Asia/Shanghai','Asia/Tokyo','Europe/London','Europe/Paris','America/New_York','America/Los_Angeles','Australia/Sydney'];
  const rows=zones.map(zone=>{
    const row=document.createElement('div');
    row.className='row';
    const city=document.createElement('span'),time=document.createElement('strong');
    city.textContent=zone.split('/')[1].replaceAll('_',' ');
    row.append(city,time);
    panel.append(row);
    return {time,format:new Intl.DateTimeFormat('vi-VN',{timeZone:zone,hour:'2-digit',minute:'2-digit',second:'2-digit'})};
  });
  function draw(){
    if(document.hidden)return;
    const now=Date.now();
    for(const {time,format} of rows)time.textContent=format.format(now);
  }
  draw();
  const tick=setInterval(draw,1000);
  return ()=>clearInterval(tick);
};
