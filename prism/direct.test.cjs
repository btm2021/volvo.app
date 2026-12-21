const assert=require('node:assert/strict');
const fields={},store={},requests=[];
global.window=global;
global.location={reload(){}};
global.sessionStorage={getItem:k=>store[k],setItem:(k,v)=>store[k]=v};
global.localStorage={getItem:()=>null};
global.document={body:{append(){}},createElement:()=>({open:true,querySelector:s=>fields[s]??={value:''}})};
const track={kind:'track',urn:'soundcloud:tracks:123',access:'playable'};
global.fetch=async(url,options)=>{
  requests.push(url);
  if(url.endsWith('/token')){
    assert.equal(options.headers.Authorization,'Basic '+btoa('id:secret'));
    return Response.json({access_token:'demo',expires_in:300});
  }
  assert.equal(options.headers.Authorization,'OAuth demo');
  if(url.includes('resolve?'))return Response.json({kind:'playlist',tracks:[track]});
  return Response.json({hls_aac_96_url:'https://example.org/audio.m3u8'});
};
(async()=>{
  require('./api.js');
  fields['#scClient']={value:'id'};fields['#scSecret']={value:'secret'};
  await fields['.primary'].onclick();
  assert(store['prism.sc.session.v1']);
  assert(!JSON.stringify(store).includes('secret'));
  delete require.cache[require.resolve('./api.js')];
  require('./api.js');
  assert.equal(prismAPI,'direct');
  const url='https://soundcloud.com/test/sets/test';
  const items=await scDirect.tracks(url);
  assert.equal(await scDirect.stream(items[0]),'https://example.org/audio.m3u8');
  await scDirect.tracks(url);
  await assert.rejects(scDirect.stream({...track,access:'blocked'}));
  assert.equal(requests.length,4);
  console.log('Direct OAuth, playlist, stream, cache and blocked track PASS');
})();
