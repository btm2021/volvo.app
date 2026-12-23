import worker from './soundcloud.mjs';
import assert from 'node:assert/strict';
const source='https://soundcloud.com/example/song',urn='soundcloud:tracks:12';
const env={SC_SOURCES:source,SC_CLIENT_ID:'fake',SC_CLIENT_SECRET:'fake'};
let blocked=false;
global.fetch=async url=>Response.json(url.includes('oauth')?{access_token:'mock',expires_in:3600}:url.includes('resolve')?{kind:'playlist',tracks:[{urn,access:blocked?'blocked':'playable'}]}:{hls_aac_160_url:'https://audio.test/sample.m3u8'});
const get=path=>worker.fetch(new Request('https://worker.test/'+path+'?source='+encodeURIComponent(source)+'&urn='+urn,{headers:{Origin:'https://btm2021.github.io'}}),env);
assert.equal((await (await get('tracks')).json())[0].urn,urn);
assert.equal((await (await get('play')).json()).hls,'https://audio.test/sample.m3u8');
blocked=true;assert.equal((await get('play')).status,403);
env.SC_SOURCES='';assert.equal((await get('tracks')).status,403);
global.window=global;
global.document={createElement:()=>({}),querySelector:()=>({append(){}})};
let bin=4;
global.AudioContext=class{sampleRate=48000;createAnalyser(){return {frequencyBinCount:1024,getByteFrequencyData:b=>{b.fill(0);b[bin]=240},disconnect(){},connect(){}}}createMediaElementSource(){return {connect(){},disconnect(){}}}};
await import('../symphony/apps/prism/signal.js');
rhythm.connect({currentTime:5});rhythm.status(true);assert.equal(rhythm.position(),5000);
for(const [n,key] of [[4,'bass'],[35,'mid'],[220,'high']]){
 bin=n;assert(rhythm.sample()[key]>0);assert.equal(['bass','mid','high'].filter(k=>rhythm.sample()[k]>0).length,1);
}
rhythm.status(false);assert.equal(rhythm.sample().level,0);rhythm.disconnect();
console.log('PASS');
const health=()=>worker.fetch(new Request('https://worker.test/health',{headers:{Origin:'https://btm2021.github.io'}}),env);
assert.equal((await health()).status,503);
env.SC_SOURCES=source;
assert.deepEqual(await (await health()).json(),{service:'prism-sc',ready:true});
assert.equal((await worker.fetch(new Request('https://worker.test/health'),env)).status,403);
console.log('Worker configuration and origin checks passed');
