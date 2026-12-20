function shuffle(a){
  for(let i=a.length-1;i>0;i--){
    const j=Math.floor(Math.random()*(i+1));
    [a[i],a[j]]=[a[j],a[i]];
  }
  return a;
}
function game(id,count,cols,start){
  mounts[id]=panel=>{
    let pending;
    function reset(){
      clearTimeout(pending);
      panel.innerHTML='<div class="row"><strong role="status"></strong><button>Chơi lại</button></div><div class="board"></div>';
      const board=find('.board');
      board.style.gridTemplateColumns='repeat('+cols+',1fr)';
      const cells=Array.from({length:count},(_,i)=>{
        const b=button('',null,board);
        b.setAttribute('aria-label','Ô '+(i+1));
        return b;
      });
      find('.row button').onclick=reset;
      start(cells,text=>find('strong').textContent=text,(fn,ms)=>{pending=setTimeout(fn,ms)},panel);
    }
    reset();
    return ()=>clearTimeout(pending);
  };
}
game('xo',9,3,(cells,say)=>{
  let moves=0,done=false;
  say('Hai người · Lượt X');
  cells.forEach(b=>b.onclick=()=>{
    if(done||b.textContent)return;
    const mark=moves++%2?'O':'X';
    b.textContent=mark;
    if(mark==='O')b.style.color='#ff987e';
    const line=['012','345','678','036','147','258','048','246'].find(l=>[...l].every(j=>cells[j].textContent===mark));
    if(line){
      done=true;
      for(const j of line)cells[j].className='on';
      say(mark+' thắng!');
    }else say(moves===9?'Hòa!':'Lượt '+(moves%2?'O':'X'));
  });
});
game('pairs',16,4,(cells,say,later)=>{
  const icons=shuffle([...'★◆♥●✿▲☀♣'.repeat(2)]);
  let first,locked=false,n=0,moves=0;
  say('Tìm 8 cặp giống nhau');
  cells.forEach((b,i)=>b.onclick=()=>{
    if(locked||b.textContent)return;
    b.textContent=icons[i];
    if(!first){first=b;return}
    moves++;
    if(first.textContent===b.textContent){
      first.className=b.className='on';
      first=null;
      n++;
    }else{
      locked=true;
      later(()=>{first.textContent=b.textContent='';first=null;locked=false},760);
    }
    say((n===8?'Hoàn thành':n+'/8 cặp')+' · '+moves+' lượt');
  });
});
game('lights',9,3,(cells,say)=>{
  let moves=0,done=false;
  const flip=i=>cells.forEach((b,j)=>{
    if(Math.abs(i%3-j%3)+Math.abs(Math.floor(i/3)-Math.floor(j/3))<=1)
      b.setAttribute('aria-pressed',b.classList.toggle('on'));
  });
  cells.forEach((_,i)=>{if(Math.random()<.5)flip(i)});
  if(!find('.board .on'))flip(4);
  say('Chạm để đảo ô và các ô sát cạnh. Tắt hết đèn!');
  cells.forEach((b,i)=>b.onclick=()=>{
    if(done)return;
    flip(i);
    done=!find('.board .on');
    say((done?'Thắng sau ':'')+(++moves)+' lượt');
  });
});
game('order',16,4,(cells,say)=>{
  let next=1,t;
  say('Chạm từ 1 đến 16');
  shuffle(cells).forEach((b,i)=>{
    b.textContent=i+1;
    b.onclick=()=>{
      if(i+1!==next)return;
      if(next===1)t=performance.now();
      b.className='on';
      if(++next===17)say('Xong trong '+((performance.now()-t)/1000).toFixed(2)+' giây');
    };
  });
});
game('react',1,1,([b],say,later)=>{
  let t,done=false;
  say('Chờ tín hiệu rồi chạm');
  b.textContent='Chờ…';
  later(()=>{
    if(done)return;
    b.className='on';
    b.textContent='Chạm!';
    t=performance.now();
  },1300+Math.random()*4000);
  b.onclick=()=>{
    if(done)return;
    done=true;
    b.textContent=t?Math.round(performance.now()-t)+' ms':'Quá sớm!';
  };
});
game('math',4,2,(cells,say)=>{
  let score=0,n=0;
  function ask(){
    if(n===10){say('Đúng '+score+'/10 câu');find('.board').hidden=true;return}
    const a=Math.floor(Math.random()*31),b=Math.floor(Math.random()*21);
    const mul=n%2,answer=mul?a*b:a+b;
    say('Câu '+(++n)+' · '+a+(mul?' × ':' + ')+b+' = ?');
    shuffle([answer,answer+1,answer+5,answer-2]).forEach((v,i)=>{
      cells[i].textContent=v;
      cells[i].onclick=()=>{if(v===answer)score++;ask()};
    });
  }
  ask();
});
game('dice',2,2,(cells,say)=>{
  function roll(){
    let total=0;
    for(const b of cells){
      const n=Math.floor(Math.random()*6);
      total+=n+1;
      b.textContent='⚀⚁⚂⚃⚄⚅'[n];
      b.onclick=roll;
    }
    say('Tổng '+total+' · Chạm để gieo');
  }
  roll();
});
game('sequence',4,2,(cells,say,later)=>{
  const seq=[];
  let pos=-1;
  function round(){
    pos=-1;
    seq.push(Math.floor(Math.random()*4));
    say('Nhớ thứ tự · Vòng '+seq.length);
    function flash(i){
      if(i===seq.length){pos=0;say('Đến lượt bạn');return}
      const b=cells[seq[i]];
      b.style.opacity=1;
      later(()=>{b.style.opacity=.45;later(()=>flash(i+1),220)},540);
    }
    later(()=>flash(0),650);
  }
  cells.forEach((b,i)=>{
    b.style.background=['#ff7777','#66cfff','#ffe777','#82ffbb'][i];
    b.style.opacity=.45;
    b.textContent=i+1;
    b.style.color='#112032';
    b.onclick=()=>{
      if(pos<0)return;
      if(seq[pos++]!==i){pos=-1;say('Đã qua '+(seq.length-1)+' vòng');return}
      if(pos===seq.length)round();
    };
  });
  round();
});
function collapse(line){
  const values=line.filter(Boolean),result=[];
  for(let i=0;i<values.length;i++){
    if(values[i]===values[i+1])result.push(2*values[i++]);
    else result.push(values[i]);
  }
  while(result.length<4)result.push(0);
  return result;
}
game('merge',16,4,(cells,say,later,panel)=>{
  const a=Array(16).fill(0);
  let score=0;
  const controls=document.createElement('div');
  controls.className='row';
  panel.prepend(controls);
  function spawn(){
    const i=shuffle(a.map((_,i)=>i)).find(i=>!a[i]);
    if(i!==undefined)a[i]=Math.random()<.9?2:4;
    cells.forEach((b,j)=>{
      b.textContent=a[j]||'';
      b.style.fontSize='clamp(16px,4vw,30px)';
      b.style.background=a[j]?'hsl('+Math.log2(a[j])*31+' 46% 27%)':'';
    });
    const canMove=a.some((v,k)=>!v||v===a[k+4]||(k%4!==3&&v===a[k+1]));
    say((canMove?'Lượt ':'Hết lượt · ')+score);
  }
  function move(dir){
    const before=a.join();
    for(let r=0;r<4;r++){
      const ids=[0,1,2,3].map(c=>dir%2?4*c+r:4*r+c);
      if(dir>=2)ids.reverse();
      const line=collapse(ids.map(k=>a[k]));
      ids.forEach((k,j)=>a[k]=line[j]);
    }
    if(a.join()!==before){score++;spawn()}
  }
  ['←','↑','→','↓'].forEach((v,i)=>button(v,()=>move(i),controls));
  spawn();spawn();
});
