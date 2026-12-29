'use strict';
window.QuizV2=(()=>{
const origin='https://smartest-buzzer-v2.marcan-2377.chatgpt.site';
const hex=()=>crypto.randomUUID().replace(/-/g,'');
const by=id=>document.getElementById(id);
const el=(tag,txt,cls)=>{const a=document.createElement(tag);if(txt!==undefined)a.textContent=txt;if(cls)a.className=cls;return a};
const set=(id,txt)=>{const a=by(id);if(a)a.textContent=txt};
const read=(key,fallback=null)=>{try{return JSON.parse(localStorage.getItem(key))??fallback}catch{return fallback}};
const save=(key,v)=>{try{localStorage.setItem(key,JSON.stringify(v));return true}catch{return false}};
const joinUrl=cfg=>origin+'/#join='+encodeURIComponent(cfg.room+'_'+cfg.invite);
const tvUrl=cfg=>location.origin+'/tv#room='+encodeURIComponent(cfg.room)+'&viewer='+encodeURIComponent(cfg.viewer)+'&join='+encodeURIComponent(joinUrl(cfg));
const fmt=ms=>{const s=Math.max(0,Math.ceil(ms/1000));return String(Math.floor(s/60)).padStart(2,'0')+':'+String(s%60).padStart(2,'0')};
function questionStage(used,remaining,category){return 'Вопрос '+(used+1)+' из '+(used+remaining)+' · '+category}
function queueRows(queue){const rows=Array.isArray(queue)?queue:[],base=rows[0]?.at;return rows.map((p,i)=>({...p,rank:i+1,delta:Number.isFinite(p.at)&&Number.isFinite(base)?'+'+((Math.max(0,p.at-base))/1000).toFixed(2).replace('.',',')+' с':'—'}))}
function standings(players){
 const rows=(Array.isArray(players)?players:[]).filter(p=>p&&Number.isFinite(p.score)).map(p=>({id:p.id,name:String(p.name??'Игрок'),score:p.score})).sort((a,b)=>b.score-a.score);
 let last=null,rank=0;rows.forEach((p,i)=>{if(i===0||p.score!==last){rank=i+1;last=p.score}p.rank=rank});
 const winners=rows.filter(p=>p.rank===1),title=!winners.length?'Игра завершена':winners.length===1?'Победитель: '+winners[0].name:'Ничья: '+winners.map(p=>p.name).join(' · ');
 return {rows,title};
}
function renderPodium(root,players){const r=standings(players);root.replaceChildren();if(!r.rows.length)root.append(el('p','Нет игроков','muted'));for(const p of r.rows){const row=el('div',undefined,'podiumRow'+(p.rank===1?' first':''));row.append(el('span',String(p.rank),'podiumRank'),el('strong',p.name,'podiumName'),el('span',String(p.score),'podiumScore'));root.append(row)}return r.title}
class Conn{
 constructor(room,key,render,status){this.room=room;this.key=key;this.render=render;this.status=status;this.state=null;this.offset=0;this.closed=false;this.generation=0;this.rtt=null}
 url(action){return origin+'/api/v2/'+action+'?room='+encodeURIComponent(this.room)}
 async response(r){let d;try{d=await r.json()}catch{throw Error('Сервер вернул непонятный ответ')};return d}
 ingest(s,rtt,snapshot=false){if(!s||!Number.isFinite(s.version)||!Number.isFinite(s.serverNow))return;if(this.state&&s.version<this.state.version)return;const t=Date.now();this.offset=s.serverNow-t+(rtt??0)/2;this.state=s;this.render(s,this,snapshot)}
 async refresh(){const generation=this.generation,start=performance.now(),controller=new AbortController();this.refreshController=controller;const timeout=setTimeout(()=>controller.abort(),5000);try{const r=await fetch(this.url('state'),{headers:{'X-Quiz-Key':this.key},cache:'no-store',signal:controller.signal});const d=await this.response(r);if(!r.ok)throw Error(d.error||'Нет доступа к комнате');if(this.closed||generation!==this.generation)return this.state;this.rtt=Math.round(performance.now()-start);this.ingest(d.state??d,this.rtt,true);return this.state}finally{clearTimeout(timeout);if(this.refreshController===controller)this.refreshController=null}}
 async action(action,fields={}){const generation=this.generation;if(!this.state)throw Error('Нет состояния игры');const payload={room:this.room,requestId:hex(),version:this.state.version,action,...fields};let r;for(let i=0;i<2;i++){try{r=await fetch(origin+'/api/v2/action',{method:'POST',headers:{'X-Quiz-Key':this.key,'Content-Type':'application/json'},body:JSON.stringify(payload)});break}catch(e){if(i)throw e}}const d=await this.response(r);const s=d.state??(Number.isFinite(d.version)?d:null);if(s&&!this.closed&&generation===this.generation)this.ingest(s);if(!r.ok){if(r.status===409)throw Error('Состояние изменилось — проверь и повтори действие');throw Error(d.error||'Действие не выполнено')}if(!s&&!this.closed&&generation===this.generation)await this.refresh();return this.state}
 remaining(){if(!this.state)return 0;return this.state.timerRunning&&this.state.deadline!=null?Math.max(0,this.state.deadline-(Date.now()+this.offset)):this.state.remainingMs??0}
 stop(){this.closed=true;this.generation++;this.controller?.abort();this.refreshController?.abort()}
 async stream(){const gen=++this.generation;this.closed=false;let backoff=300;
 while(!this.closed&&gen===this.generation){let watch=null;
  try{
   await this.refresh();if(this.closed||gen!==this.generation)break;
   this.status('Связь · '+this.rtt+' мс (этот экран)',true);
   const controller=new AbortController();this.controller=controller;
   const watchdog=()=>{clearTimeout(watch);watch=setTimeout(()=>controller.abort(),5000)};
   watchdog();
   const r=await fetch(this.url('stream'),{headers:{'X-Quiz-Key':this.key,Accept:'text/event-stream'},cache:'no-store',signal:controller.signal});
   if(!r.ok||!r.body)throw Error('Поток недоступен');
   const reader=r.body.getReader(),dec=new TextDecoder();let buf='';backoff=300;
   while(!this.closed&&gen===this.generation){const {done,value}=await reader.read();if(done)break;watchdog();buf+=dec.decode(value,{stream:true}).replace(/\r/g,'');let end;
    while((end=buf.indexOf('\n\n'))>=0){const block=buf.slice(0,end);buf=buf.slice(end+2);const data=block.split('\n').filter(l=>l.startsWith('data:')).map(l=>l.slice(5).trimStart()).join('\n');if(data){try{const d=JSON.parse(data);this.ingest(d.state??d)}catch{}}}
   }
  }catch(e){if(this.closed||gen!==this.generation)break;this.status('Переподключение · резервное обновление',false);await new Promise(r=>setTimeout(r,backoff));backoff=Math.min(600,backoff*2)}
  finally{clearTimeout(watch)}
 }
}
}
const audio=(()=>{let ctx=null,source=null,cache=new Map(),ready=new Map(),decoding=new Map(),generation=0;
 const isBuiltin=s=>!s||/^builtin:|^\d+$/.test(s);
 const running=()=>!!ctx&&ctx.state==='running';
 const decodeReady=(id,p)=>{if(ready.has(id))return Promise.resolve(true);if(decoding.has(id))return decoding.get(id);const work=(async()=>{try{const bytes=await p;if(!ctx||cache.get(id)!==p)return false;const buf=await ctx.decodeAudioData(bytes.slice(0));if(cache.get(id)!==p)return false;ready.set(id,buf);return true}catch{if(cache.get(id)===p){cache.delete(id);ready.delete(id)}return false}finally{decoding.delete(id)}})();decoding.set(id,work);return work};
 const unlock=async()=>{const C=window.AudioContext||window.webkitAudioContext;if(!C)throw Error('Web Audio недоступно');ctx=ctx||new C();if(!running())await ctx.resume();if(!running())return false;for(const [id,p] of cache)void decodeReady(id,p);return true};
 const stop=()=>{generation++;try{source?.stop()}catch{}source=null};
 const level=v=>Number.isFinite(v)?Math.max(0,Math.min(1,v)):1;
 const builtin=(sound,volume)=>{if(!running()||level(volume)===0)return false;try{stop();const o=ctx.createOscillator(),g=ctx.createGain();let t=ctx.currentTime;o.type='sine';let i=Number(String(sound??'0').match(/\d+/)?.[0]??0)%10;o.frequency.setValueAtTime(360+i*67,t);o.frequency.exponentialRampToValueAtTime(520+i*91,t+.16);g.gain.setValueAtTime(level(volume)*.65,t);g.gain.exponentialRampToValueAtTime(.001,t+.31);o.connect(g).connect(ctx.destination);o.start();o.stop(t+.32);source=o;return true}catch{return false}};
 const preload=async(sound,room,key)=>{if(isBuiltin(sound))return true;if(ready.has(sound))return true;let task=cache.get(sound);if(!task){task=(async()=>{const r=await fetch(origin+'/api/v2/audio?room='+encodeURIComponent(room)+'&sound='+encodeURIComponent(sound),{headers:{'X-Quiz-Key':key}});if(!r.ok)throw Error('Звук недоступен');return await r.arrayBuffer()})();cache.set(sound,task)}try{await task;return ctx?await decodeReady(sound,task):false}catch{if(cache.get(sound)===task)cache.delete(sound);return false}};
 const play=async(sound,volume=1)=>{if(!running()||level(volume)===0)return false;if(isBuiltin(sound))return builtin(sound,volume);const buf=ready.get(sound);if(!buf)return false;stop();const gen=generation;try{const s=ctx.createBufferSource(),g=ctx.createGain();s.buffer=buf;g.gain.value=level(volume);s.connect(g).connect(ctx.destination);if(gen!==generation)return false;s.start();source=s;return true}catch{return false}};
 return {unlock,preload,play,stop,isBuiltin,isReady:s=>isBuiltin(s)||ready.has(s),get unlocked(){return running()}}
})();
return {origin,hex,by,el,set,read,save,joinUrl,tvUrl,fmt,questionStage,queueRows,standings,renderPodium,Conn,audio};
})();
