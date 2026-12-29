import assert from 'node:assert/strict';import worker from '../dist/server/index.js';
const origin='https://smartest-at-the-table-v2.marcan-2377.chatgpt.site',env={QUIZ_V2_SERVICE_KEY:'e'.repeat(64)};
const body={room:'a'.repeat(32),host:'b'.repeat(32),invite:'c'.repeat(32),viewer:'d'.repeat(32)};
const call=(value,{user=true,source=origin}={})=>worker.fetch(new Request(origin+'/api/v2/create',{method:'POST',headers:{Origin:source,'Content-Type':'application/json',...user?{'oai-authenticated-user-id':'fixture'}:{}},body:JSON.stringify(value)}),env);
let seen=null;const original=globalThis.fetch;globalThis.fetch=async (url,opt)=>{seen={url,opt};return new Response(JSON.stringify({version:1,phase:'lobby'}),{status:201})};
try{
assert.equal((await call(body,{user:false})).status,401);assert.equal(seen,null);
assert.equal((await call(body,{source:'https://evil.example'})).status,403);assert.equal(seen,null);
assert.equal((await call({...body,viewer:body.host})).status,400);assert.equal(seen,null);
assert.equal((await call({...body,extra:'bad'})).status,400);assert.equal(seen,null);
let r=await call(body);assert.equal(r.status,201);assert.equal(seen.url,'https://smartest-buzzer-v2.marcan-2377.chatgpt.site/api/v2/create');assert.equal(seen.opt.headers['X-Quiz-Service'],env.QUIZ_V2_SERVICE_KEY);assert.deepEqual(JSON.parse(seen.opt.body),body);assert.ok(!(await r.text()).includes(env.QUIZ_V2_SERVICE_KEY));
const host=await (await worker.fetch(new Request(origin+'/'),env)).text();const tv=await (await worker.fetch(new Request(origin+'/tv'),env)).text();
assert.notEqual(host,tv);assert.ok(!tv.includes('questionData'));const selected=JSON.parse(host.match(/const OWNER_SELECTION=(\{[^\n]*\});/)[1]);assert.equal(selected.excluded.length,37);assert.equal(new Set(selected.excluded).size,37);assert.deepEqual(selected.tested,[]);const bank=JSON.parse(host.match(/<script id="questionData" type="application\/json">([^<]+)<\/script>/)[1]);assert.deepEqual(bank.filter(q=>!selected.excluded.includes(q.id)).map(q=>q.id).sort((a,b)=>a-b),[2,5,6,8,14,17,21,22,23,25,31,37,38,39,40,47,54]);assert.ok(!tv.includes('OWNER_SELECTION'));assert.ok(!host.includes(env.QUIZ_V2_SERVICE_KEY));assert.ok(!tv.includes(env.QUIZ_V2_SERVICE_KEY));
assert.equal((await worker.fetch(new Request(origin+'/api/telegram',{method:'POST'}),env)).status,404);
console.log('PASS: authenticated v2-only creation proxy; secret server-side; distinct TV page, no question bank marker or legacy Telegram route');
}finally{globalThis.fetch=original}
