// Only the public endpoint is stored on this device. The Worker holds OAuth credentials.
(()=>{
  const key='prism.soundcloud.origin';
  const origin=value=>{
    const url=new URL(value);
    if(url.protocol!=='https:'||url.username||url.password||url.pathname!=='/'||url.search||url.hash)throw Error();
    return url.origin;
  };
  let saved='';
  try{saved=origin(localStorage.getItem(key))}catch{}
  window.prismAPI=saved;
  const dialog=document.createElement('dialog');
  dialog.id='connection';
  dialog.innerHTML=`<div class="row"><b>SoundCloud API</b><button id="cancelApi" aria-label="Đóng">×</button></div>
    <small>Địa chỉ Worker HTTPS của bạn. Không nhập khóa API.</small>
    <input type="url" aria-label="Địa chỉ máy chủ" placeholder="https://prism-sc.…workers.dev" autocomplete="off">
    <p role="status"></p>
    <button class="primary">Kiểm tra và kết nối</button>
    <button id="clearApi">Ngắt kết nối</button>`;
  document.body.append(dialog);
  const input=dialog.querySelector('input'),msg=dialog.querySelector('p'),connect=dialog.querySelector('.primary');
  const clear=dialog.querySelector('#clearApi');
  const open=()=>{
    input.value=saved;
    clear.hidden=!saved;
    msg.textContent=saved?'Đang dùng API cho playlist SoundCloud.':'Chưa kết nối. Widget chỉ hỗ trợ dạng sóng nếu bài có dữ liệu.';
    dialog.showModal();
  };
  window.openPrismAPI=open;
  dialog.querySelector('#cancelApi').onclick=()=>dialog.close();
  clear.onclick=()=>{
    try{localStorage.removeItem(key);location.reload()}catch{msg.textContent='Không thể xóa cài đặt.'}
  };
  connect.onclick=async()=>{
    connect.disabled=true;
    msg.textContent='Đang kiểm tra kết nối…';
    const controller=new AbortController(),timeout=setTimeout(()=>controller.abort(),12000);
    try{
      const host=origin(input.value.trim());
      const r=await fetch(host+'/health',{signal:controller.signal,redirect:'error',cache:'no-store'});
      const result=await r.json();
      if(!r.ok||result.service!=='prism-sc'||result.ready!==true)throw Error();
      if(!dialog.open)return;
      localStorage.setItem(key,host);
      location.reload();
    }catch{msg.textContent='Chưa kết nối. Kiểm tra địa chỉ HTTPS, quyền truy cập, khóa và danh sách nguồn trên Worker.'}
    finally{clearTimeout(timeout);connect.disabled=false}
  };
})();
