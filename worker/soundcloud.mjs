// Set SC_CLIENT_ID and SC_CLIENT_SECRET as Worker secrets. No credentials go to the browser.
let access,expires=0,pending;
async function token(env){
  if(access&&Date.now()<expires)return access;
  if(!pending)pending=(async()=>{
    const auth=btoa(env.SC_CLIENT_ID+':'+env.SC_CLIENT_SECRET);
    const r=await fetch('https://secure.soundcloud.com/oauth/token',{
      method:'POST',headers:{Authorization:'Basic '+auth,'Content-Type':'application/x-www-form-urlencoded'},
      body:'grant_type=client_credentials'
    });
    if(!r.ok)throw Error();
    const data=await r.json();
    if(!data.access_token)throw Error();
    expires=Date.now()+1000*(data.expires_in-120);
    return access=data.access_token;
  })().finally(()=>pending=null);
  return pending;
}
async function api(path,env){
  const r=await fetch('https://api.soundcloud.com/'+path,{
    headers:{Authorization:'OAuth '+await token(env),Accept:'application/json; charset=utf-8'}
  });
  if(!r.ok){if(r.status===401)expires=0;throw Error()}
  return r.json();
}
const urnPattern=/^soundcloud:tracks:[0-9]+$/;
export default {
 async fetch(req,env){
  const origin=env.PRISM_ORIGIN||'https://btm2021.github.io';
  const respond=(data,status=200)=>Response.json(data,{status,headers:{
    'Access-Control-Allow-Origin':origin,'Cache-Control':'no-store','Vary':'Origin'
  }});
  if(req.method!=='GET'||req.headers.get('Origin')!==origin)return respond({},403);
  const url=new URL(req.url);
  const allowed=(env.SC_SOURCES||'').split(/\s+/).filter(Boolean);
  if(url.pathname==='/health'){
    if(!env.SC_CLIENT_ID||!env.SC_CLIENT_SECRET||!allowed.length)return respond({ready:false},503);
    try{
      await token(env);
      return respond({service:'prism-sc',ready:true});
    }catch{return respond({ready:false},502)}
  }
  const source=url.searchParams.get('source');
  if(!allowed.includes(source)||!/^https:\/\/(?:www\.|m\.|on\.)?soundcloud\.com\//i.test(source))return respond({},403);
  try{
    const data=await api('resolve?url='+encodeURIComponent(source),env);
    const items=(data.kind==='track'?[data]:data.tracks||[]).filter(t=>t&&urnPattern.test(t.urn));
    if(url.pathname==='/tracks')return respond(items.map(t=>({
      urn:t.urn,title:t.title,user:{username:t.user?.username},duration:t.duration,
      permalink_url:t.permalink_url,artwork_url:t.artwork_url
    })));
    const item=items.find(t=>t.urn===url.searchParams.get('urn'));
    if(url.pathname!=='/play'||!item||item.streamable===false||
       (item.access&&item.access!=='playable'))return respond({},403);
    const streams=await api('tracks/'+encodeURIComponent(item.urn)+'/streams',env);
    const hls=streams.hls_aac_160_url||streams.hls_aac_96_url;
    if(!hls||!hls.startsWith('https://'))return respond({},404);
    return respond({hls});
  }catch{return respond({},502)}
 }
};
