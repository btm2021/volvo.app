(()=>{
  const get=id=>document.getElementById(id);
  const icon=path=>'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="'+path+'"/></svg>';
  const paths={
    queue:'M3 5h18v2H3zm0 6h12v2H3zm0 6h12v2H3zm15-7 5 4-5 4z',
    prev:'M3 5h3v14H3zm17 0v14L7 12z',
    next:'M18 5h3v14h-3zM4 5v14l13-7z',
    play:'M6 3v18l15-9z',pause:'M5 4h5v16H5zm9 0h5v16h-5z',
    focus:'M3 3h7v2H5v5H3zm11 0h7v7h-2V5h-5zM3 14h2v5h5v2H3zm16 0h2v7h-7v-2h5z'
  };
  for(const id of ['queue','prev','next'])get(id).innerHTML=icon(paths[id]);
  const focus=document.createElement('button');
  focus.innerHTML=icon(paths.focus);
  focus.setAttribute('aria-label','Chỉ xem hiệu ứng');
  focus.onclick=()=>document.body.classList.add('focus');
  document.querySelector('.transport').append(focus);
  window.prismPlayIcon=on=>{get('play').innerHTML=icon(on?paths.pause:paths.play)};
  window.prismPlayIcon(false);
  document.addEventListener('keydown',e=>{if(e.key==='Escape')document.body.classList.remove('focus')});
})();
