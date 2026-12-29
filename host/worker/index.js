const HOST='https://smartest-at-the-table-v2.marcan-2377.chatgpt.site';
const PLAYER='https://smartest-buzzer-v2.marcan-2377.chatgpt.site';
const hex=/^[a-f0-9]{32}$/;
function reply(data,status=200){return new Response(JSON.stringify(data),{status,headers:{'Content-Type':'application/json; charset=utf-8','Cache-Control':'no-store','Referrer-Policy':'no-referrer','X-Content-Type-Options':'nosniff'}})}
function page(html){return new Response(html,{headers:{'Content-Type':'text/html; charset=utf-8','Cache-Control':'no-store','Referrer-Policy':'no-referrer','X-Content-Type-Options':'nosniff','Content-Security-Policy':"default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; connect-src 'self' "+PLAYER+"; img-src 'self' data: blob:; media-src 'self' data: blob:; font-src 'self' data:; base-uri 'none'; frame-ancestors 'self' https://chatgpt.com https://*.chatgpt.com; form-action 'none'"}})}
export default {async fetch(req,env){const u=new URL(req.url);
 if(req.method==='GET'&&(u.pathname==='/'||u.pathname==='/index.html'))return page(HOST_HTML);
 if(req.method==='GET'&&(u.pathname==='/tv'||u.pathname==='/tv/'))return page(TV_HTML);
 if(u.pathname==='/api/v2/create'&&req.method==='POST'){
  // Private platform access + server-side service secret. Browser Origin alone is not authentication.
  if(!req.headers.get('oai-authenticated-user-id'))return reply({error:'Войди в ChatGPT как ведущий'},401);
  if(req.headers.get('origin')!==HOST)return reply({error:'Недопустимый источник'},403);
  if(!/^[a-f0-9]{64}$/.test(env.QUIZ_V2_SERVICE_KEY||''))return reply({error:'Сервис подключения ещё не настроен'},503);
  try{
   if(Number(req.headers.get('content-length')||0)>1024)return reply({error:'Слишком большой запрос'},413);
   const raw=await req.text();if(raw.length>1024)return reply({error:'Слишком большой запрос'},413);
   const b=JSON.parse(raw);const fields=['room','host','invite','viewer'];if(!b||Array.isArray(b)||Object.keys(b).length!==4||!fields.every(k=>typeof b[k]==='string'&&hex.test(b[k]))||new Set(fields.map(k=>b[k])).size!==4)return reply({error:'Некорректные данные комнаты'},400);
   const res=await fetch(PLAYER+'/api/v2/create',{method:'POST',headers:{'Content-Type':'application/json','X-Quiz-Service':env.QUIZ_V2_SERVICE_KEY},body:JSON.stringify(Object.fromEntries(fields.map(k=>[k,b[k]]))),redirect:'error'});let d;try{d=await res.json()}catch{return reply({error:'Сервис пультов недоступен'},502)}
   return reply(d,res.status)
  }catch{return reply({error:'Не удалось создать комнату'},502)}
 }
 return reply({error:'Не найдено'},404)
}};
