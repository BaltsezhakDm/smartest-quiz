'use strict';
(()=>{
const {by:$,set,el,Conn,fmt,renderPodium,audio,origin}=QuizV2;
const p=new URLSearchParams(location.hash.slice(1)),room=p.get('room'),viewer=p.get('viewer'),join=p.get('join');
if(!/^[a-f0-9]{32}$/.test(room||'')||!/^[a-f0-9]{32}$/.test(viewer||'')){set('tvConnection','Открой ссылку из режиссёрской');return}
const validJoin=!!join&&join.startsWith(origin+'/#join=');let qrOverride=false;
if(validJoin){$('tvJoin').href=join;QuizQR(join,$('tvQR'));$('tvJoinBox').hidden=false}else{$('tvQR').hidden=true;$('tvJoinToggle').hidden=true;}
$('tvJoinToggle').onclick=()=>{qrOverride=$('tvJoinBox').hidden;$('tvJoinBox').hidden=!qrOverride;};
let first=true,lastEpoch=null,playedEpoch=-1,lastWinner=null,finished=false;
async function playWinner(player,winner,epoch){
 if(finished||lastEpoch!==epoch)return;
 if(!audio.unlocked){set('tvSoundEvent','Сигнал заблокирован · нажми «Включить звук»');return}
 const volume=player?.volume??1;if(volume===0){set('tvSoundEvent','У игрока выключена громкость');return}
 const sound=player?.sound,custom=!audio.isBuiltin(sound);let ok=false,fallback=false;
 try{if(audio.isReady(sound))ok=await audio.play(sound,volume);if(!ok&&custom&&lastEpoch===epoch&&!finished){fallback=true;ok=await audio.play('builtin:'+((winner%10)+1),volume)}}catch{}
 if(finished||lastEpoch!==epoch)return;set('tvSoundEvent',ok?(fallback?'Запасной сигнал: ':'Сигнал: ')+(player?.name??'Игрок'):'Сигнал не запущен · проверь звук');
}
function readiness(players){if(finished)return;if(!audio.unlocked){set('tvSound','Включить звук');set("tvAudioStatus","Звук выключен / заблокирован");return}const custom=players.filter(p=>!audio.isBuiltin(p.sound));const ready=custom.filter(p=>audio.isReady(p.sound)).length;set("tvAudioStatus",custom.length?"Аудио готово "+ready+"/"+custom.length+(ready<custom.length?" · запасной сигнал":""):"Стандартные сигналы готовы")}
const c=new Conn(room,viewer,(s,conn,snapshot)=>{
if(finished)return;if(s.phase==='closed'){finished=true;audio.stop();conn.stop();$('tvGame').hidden=true;$('tvResults').hidden=false;$('tvSound').hidden=true;$('tvAudioStatus').hidden=true;$('tvSoundEvent').hidden=true;$('tvJoinToggle').hidden=true;set('tvStage','Финал');set('tvConnection','Игра завершена');set('tvResultTitle',renderPodium($('tvPodium'),s.players));return}
const stage=String(s.stage||'Лобби'),split=stage.match(/^(Вопрос \d+ из \d+) · (.+)$/);set('tvStage',split?split[1]:stage);set('tvCategory',split?split[2]:'');$('tvJoinBox').hidden=!validJoin||(!qrOverride&&s.phase!=='lobby'&&!!s.question);set('tvQuestion',s.question||'Подключайтесь к игре');set('tvClock',fmt(conn.remaining()));$('tvHint').hidden=!s.hintVisible;if(s.hintVisible)set('tvHint',s.hint||'');$('tvAnswer').hidden=!s.revealed;if(s.revealed){set('tvAnswerText',s.answer||'');set('tvExplanation',s.explanation||'')}else{set('tvAnswerText','');set('tvExplanation','')}
$('tvWinner').hidden=!s.winner||s.phase!=='armed';if(s.winner)set('tvWinner',s.winner.name+' отвечает!');
const roster=$('tvRoster');roster.replaceChildren();for(const player of s.players||[]){const card=el('div',undefined,'tvPlayer'+(s.winner?.id===player.id?' current':''));if(typeof player.color==='string'&&/^#[a-f0-9]{6}$/i.test(player.color))card.style.borderTop='5px solid '+player.color;card.append(el('span',String(player.score)),el('strong',player.name));card.title=player.online?'В игре':'Нет связи';roster.append(card);audio.preload(player.sound,room,viewer).then(()=>readiness(c.state?.players||[]))}readiness(s.players||[])
// A page's initial state is never replayed. A GET during a live stream
// reconnect can contain a newly committed buzz: don't discard that event.
const winner=s.phase==='armed'?(s.winner?.id??null):null;
if(first){first=false;lastEpoch=s.epoch;lastWinner=winner;if(winner!==null)playedEpoch=s.epoch;return}
if(lastEpoch!==s.epoch){audio.stop();lastEpoch=s.epoch;lastWinner=null;set('tvSoundEvent','')}
if(winner!==null&&lastWinner===null&&s.epoch>playedEpoch){
 playedEpoch=s.epoch;const at=s.queue?.[0]?.at,age=s.serverNow-at;
 // A long-disconnected tab must not play an old buzz when it comes back.
 if(!snapshot||(Number.isFinite(age)&&age>=0&&age<=10000))void playWinner(s.players.find(x=>x.id===winner),winner,s.epoch);
 else set('tvSoundEvent','Сигнал пропущен во время потери связи');
}
lastWinner=winner;
},(msg,ok)=>{if(finished)return;set('tvConnection',msg);$('tvConnection').classList.toggle('ok',ok)});
$('tvSound').onclick=async()=>{try{const ok=await audio.unlock();if(finished)return;if(!ok||!await audio.play(null,.85))throw Error('Звук не запущен');set('tvSound','Проверить звук');set('tvSoundEvent','Тестовый сигнал запущен');readiness(c.state?.players||[]);for(const p of c.state?.players||[])audio.preload(p.sound,room,viewer).then(()=>readiness(c.state?.players||[]))}catch{set('tvSound','Включить звук');set('tvSoundEvent','Браузер не запустил звук');readiness(c.state?.players||[])}};
$('tvFull').onclick=async()=>{try{if(document.fullscreenElement)await document.exitFullscreen();else await document.documentElement.requestFullscreen()}catch{}};
setInterval(()=>{if(!finished)set('tvClock',fmt(c.remaining()))},100);c.stream();
})();
