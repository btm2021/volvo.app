// The playlist service supplies links only. Credentials go exclusively to SoundCloud.
(()=>{
  const session='prism.sc.session.v1',workerKey='prism.soundcloud.origin';
  let auth,worker='';
  try{
    auth=JSON.parse(sessionStorage.getItem(session));
    const url=new URL(localStorage.getItem(workerKey));
    if(url.protocol==='https:')worker=url.origin;
  }catch{}
  if(auth?.until<=Date.now())auth=null;
  window.prismAPI=auth?.token?'direct':worker;
  const dialog=document.createElement('dialog');
  dialog.id='connection';
  dialog.innerHTML=`<div class="row"><b>SoundCloud trực tiếp</b><button aria-label="Đóng">×</button></div>
    <small>Nhập khóa ứng dụng SoundCloud. Chỉ token tạm được giữ trong phiên WebView.</small>
    <input id="scClient" aria-label="Client ID" placeholder="Client ID" autocomplete="off">
    <input id="scSecret" aria-label="Client Secret" type="password" placeholder="Client Secret" autocomplete="off">
    <details><summary>Hoặc dùng access token có sẵn</summary>
      <input id="scToken" type="password" aria-label="Access token" placeholder="Access token" autocomplete="off">
    </details>
    <p role="status"></p>
    <button class="primary">Kết nối SoundCloud</button>
    <button id="clearApi">Ngắt kết nối</button>`;
  document.body.append(dialog);
  const el=id=>dialog.querySelector(id);
  const msg=el('p'),connect=el('.primary'),clear=el('#clearApi');
  let pending;
  window.openPrismAPI=()=>{
    clear.hidden=!window.prismAPI;
    msg.textContent=auth?.token?'Đã kết nối trực tiếp.':worker?'Đang dùng máy chủ cũ.':'Chưa kết nối API.';
    dialog.showModal();
  };
  dialog.querySelector('button').onclick=()=>dialog.close();
  dialog.onclose=()=>{
    pending?.abort();
    dialog.querySelectorAll('input').forEach(field=>field.value='');
  };
  clear.onclick=()=>{
    try{sessionStorage.removeItem(session);localStorage.removeItem(workerKey);location.reload()}
    catch{msg.textContent='Không thể xóa cài đặt.'}
  };
  const expired='Token hết hạn. Chạm API để kết nối lại.';
  async function api(path,signal,credentials=auth){
    if(!credentials?.token||Date.now()>=credentials.until)throw Error(expired);
    const r=await fetch('https://api.soundcloud.com/'+path,{
      headers:{Authorization:'OAuth '+credentials.token,Accept:'application/json; charset=utf-8'},
      signal,credentials:'omit',cache:'no-store',redirect:'follow'
    });
    if(r.status===401)throw Error(expired);
    if(!r.ok)throw Error('SoundCloud '+r.status+' · Kiểm tra quyền phát bài');
    return r.json();
  }
  connect.onclick=async()=>{
    const client=el('#scClient').value.trim(),secret=el('#scSecret').value.trim();
    let token=el('#scToken').value.trim(),seconds=3600;
    if(!token&&(!client||!secret)){msg.textContent='Nhập đủ hai khóa hoặc một token.';return}
    pending=new AbortController();
    const signal=pending.signal,timeout=setTimeout(()=>pending?.abort(),15000);
    connect.disabled=true;
    msg.textContent='Đang kết nối…';
    try{
      if(!token){
        const r=await fetch('https://secure.soundcloud.com/oauth/token',{
          method:'POST',credentials:'omit',cache:'no-store',redirect:'error',signal,
          headers:{Authorization:'Basic '+btoa(client+':'+secret),'Content-Type':'application/x-www-form-urlencoded'},
          body:'grant_type=client_credentials'
        });
        if(!r.ok)throw Error('SoundCloud '+r.status+' · Kiểm tra khóa và hạn mức.');
        const data=await r.json();
        token=data.access_token;
        seconds=Number(data.expires_in)||3600;
        if(!token)throw Error('Không nhận được token.');
      }
      const next={token,until:Date.now()+seconds*1000};
      await api('tracks?limit=1',signal,next);
      if(!dialog.open||signal.aborted)return;
      sessionStorage.setItem(session,JSON.stringify(next));
      location.reload();
    }catch(e){
      msg.textContent=e instanceof TypeError?'Kiểm tra mạng hoặc CORS. Nếu WebView chặn OAuth, hãy nhập access token.':
        signal.aborted?'Hết thời gian kết nối.':e.message;
    }finally{
      clearTimeout(timeout);connect.disabled=false;pending=null;
      el('#scSecret').value=el('#scToken').value='';
    }
  };
  let cache;
  window.scDirect={
    async tracks(source,signal){
      if(cache?.source===source&&cache.until>Date.now())return cache.items;
      if(!/^https:\/\/(?:(?:www|m|on)\.)?soundcloud\.com\//i.test(source))throw Error('Link SoundCloud không hợp lệ');
      const result=await api('resolve?url='+encodeURIComponent(source),signal);
      const items=(result.kind==='track'?[result]:result.tracks||[]).filter(t=>t&&/^soundcloud:tracks:\d+$/.test(t.urn));
      if(!items.length)throw Error('Không lấy được bài từ link SoundCloud');
      cache={source,items,until:Date.now()+300000};
      return items;
    },
    async stream(item,signal){
      if(item.streamable===false||item.access&&item.access!=='playable')throw Error('Bài bị giới hạn phát');
      const streams=await api('tracks/'+encodeURIComponent(item.urn)+'/streams',signal);
      const src=streams.hls_aac_160_url||streams.hls_aac_96_url;
      if(!src?.startsWith('https://'))throw Error('Bài thiếu luồng AAC');
      return src;
    }
  };
})();
