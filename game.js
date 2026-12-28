'use strict';
(() => {
const $ = id => document.getElementById(id);
const icons = {
 bt:'M5 6l13 11-6 5V2l6 5L5 18',
 sound:'M3 9h4l5-4v14l-5-4H3z M16 8q4 4 0 8m3-11q7 7 0 14',
 mute:'M3 9h4l5-4v14l-5-4H3z M16 10l5 5m0-5-5 5',
 help:'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0M9 9a3 3 0 1 1 4 3q-1 .4-1 2m0 3v.1',
 play:'M6 4l13 8-13 8z',pause:'M7 5v14h3V5zm7 0v14h3V5z',stop:'M5 5h14v14H5z',
 ear:'M3 16v-4a9 9 0 0 1 18 0v4M3 13h4v7H5q-2 0-2-2zm18 0h-4v7h2q2 0 2-2z',
 import:'M12 15V3m-5 5 5-5 5 5M4 14v5q0 1 1 1h14q1 0 1-1v-5',x:'M5 5l14 14M5 19 19 5',back:'M15 5l-7 7 7 7',
 usb:'M12 19V3m-2 2 2-3 2 3M5 11v2l7 3m6-8v3l-6 3m-2 6a2 2 0 1 0 4 0 2 2 0 1 0-4 0M17 6h2v2h-2zM4 10a1 1 0 1 0 2 0 1 1 0 1 0-2 0',
 settings:'M9.8 3l.6-1h3.2l.7 2.4 2.2 1.2 2.5-.5 1.8 3-1.7 2v3.7l1.7 2-1.8 3-2.5-.5-2.2 1.3-.7 2.4h-3.2l-.7-2.4-2.2-1.3-2.5.5-1.8-3 1.7-2v-3.7l-1.7-2 1.8-3 2.5.5 2.2-1.2z M15.5 12a3.5 3.5 0 1 1-7 0 3.5 3.5 0 1 1 7 0',
 reset:'M3 5v6h6M4 10a8.5 8.5 0 1 1 1 7',
 pulse:'M2 12h5l3-9 4 18 3-9h5',time:'M21 12a9 9 0 1 1-18 0 9 9 0 1 1 18 0M12 7v5l3 2',
 tempo:'M5 19 9 4h5l4 15zM10 14l9-9M7 15h9',
 trophy:'M7 4h10v5q0 6-5 6t-5-6zM7 6H3q0 6 4 6m10-6h4q0 6-4 6m-5 3v5m-4 0h8',
 record:'M20 12a8 8 0 1 1-16 0 8 8 0 1 1 16 0',eq:'M3 10v5m4-9v12m5-15v18m5-14v10m4-7v4'
};
const icon = k => '<svg class="icon" viewBox="0 0 24 24" aria-hidden="true" fill="'+(['play','pause','record','stop'].includes(k)?'currentColor':'none')+'" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round" stroke-linecap="round"><path d="'+icons[k]+'"/></svg>';
document.querySelectorAll('[data-icon]').forEach(el=>el.insertAdjacentHTML('afterbegin',icon(el.dataset.icon)));
const clamp=(x,l,h)=>Math.max(l,Math.min(h,x)), two=x=>String(x).padStart(2,'0');
const fmt=t=>two(Math.floor(t/60))+':'+two(Math.floor(t%60));
const signed=n=>(Math.round(n)>0?'+':'')+Math.round(n)+' ms';
const colors=['#8B65FF','#FF9F1C'];
function toast(text){
  (dialog.open?dialog:drawer.open?drawer:document.body).append($('toast'));
  clearTimeout(toast.timer); $('toast').hidden=false; $('toast').textContent=text;
  toast.timer=setTimeout(()=>$('toast').hidden=true,3500);
}
function get(k,fallback){
  try {return JSON.parse(localStorage.getItem('linea.'+k))??fallback;} catch {return fallback;}
}
function save(k,v){
  try{localStorage.setItem('linea.'+k,JSON.stringify(v));} catch{toast('浏览器未允许保存，本次设置仅在当前页面有效');}
}

let offset=clamp(Number(get('delay',0))||0,-150,150);
let selected=0, song, speed, preview=false,run=null,cal=null,pending=false;
let previewToken=0;
const builtIn=Songs.length;
const tracks=Songs.slice(), dialog=$('dialog'), drawer=$('drawer');
const motion=matchMedia('(prefers-reduced-motion: reduce)');
let reduced=motion.matches;
let vertical=false;
const layoutButtons=document.querySelectorAll('#layoutSwitch button[data-layout]');
const laneCanvas=$('lanes');
function show(heading,content){
  $('heading').textContent=heading;$('body').innerHTML=content;
  if(!dialog.open)dialog.showModal();
}
function dismiss(){
  if(cal){Sound.stop();cal=null;}
  dialog.close();dialog.className='';
  $('recovery').hidden=$('recoveryActions').hidden=true;
  $('body').hidden=$('close').hidden=false;
}
$('close').onclick=()=>run?.paused?resume():dismiss();
dialog.oncancel=e=>{e.preventDefault();if($('recovery').hidden)$('close').click();};
$('settings').onclick=()=>{stopPreview();diagnostics();drawer.showModal();};
$('closeDrawer').onclick=()=>drawer.close();
drawer.onclose=()=>{
  if(!dialog.open)(online()?$('play'):$('settings')).focus({preventScroll:true});
};
$('adjust').onclick=()=>{drawer.close();$('calibrate').click();};
function settings(){
  speed=+$('speed').value;
  $('speedValue').textContent=$('velocity').textContent=speed.toFixed(1)+'×';
  $('delay').textContent=signed(offset);
  $('fxValue').textContent=$('effects').value+'%';
  reduced=$('reduce').checked;
  document.body.classList.toggle('reduce',reduced);
  vertical=$('layout').value==='vertical';
  document.body.classList.toggle('vertical',vertical);
  for(const btn of layoutButtons)btn.setAttribute('aria-pressed',btn.dataset.layout===$('layout').value);
  $('pad0').setAttribute('aria-label',vertical?'左轨紫圈，物理左或上键':'上轨紫圈，物理左或上键');
  $('pad1').setAttribute('aria-label',vertical?'右轨橙圈，物理右或下键':'下轨橙圈，物理右或下键');
  $('laneHint').textContent=vertical?'左轨紫圈：物理左 / 上键　·　右轨橙圈：物理右 / 下键':'上轨紫圈：物理左 / 上键　·　下轨橙圈：物理右 / 下键';
  laneCanvas.setAttribute('aria-label',vertical?'左轨紫色菱形，右轨琥珀色胶囊':'上轨紫色菱形，下轨琥珀色胶囊');
  for(const id of ['volume','speed','effects']){
    const input=$(id);
    input.style.setProperty('--p',100*(input.value-input.min)/(input.max-input.min)+'%');
  }
  $('mute').innerHTML=icon(+$('volume').value?'sound':'mute');
  Sound.volume(+$('volume').value/100);
  Sound.effects(+$('effects').value/100);
}
for(const id of ['volume','speed','window','effect','effects','practice','reduce','layout']){
  const el=$(id),prop=el.type==='checkbox'?'checked':'value',original=el[prop];
  el[prop]=get(id,id==='reduce'?motion.matches:original);
  if(el.value==='')el.value=original;
  el.oninput=()=>{settings();save(id,el[prop]);};
}
for(const btn of layoutButtons)btn.onclick=()=>{
  if(run)return;
  $('layout').value=btn.dataset.layout;
  $('layout').oninput();
};
$('effect').onchange=async()=>{if(await enableSound())Sound.hit($('effect').value);};
let lastVolume=65;
$('mute').onclick=()=>{
  const v=$('volume');
  if(+v.value){lastVolume=v.value;v.value=0;} else v.value=lastVolume;
  v.oninput();
};
for(const id of ['slower','faster'])$(id).onclick=()=>{$('speed').value=speed+(id==='slower'?-.1:.1);$('speed').oninput();};
function stopPreview(){
  previewToken++;
  if(preview)Sound.stop();
  preview=false;
  $('preview').disabled=false;
  $('preview').removeAttribute('aria-busy');
  $('preview').innerHTML=icon('ear')+'试听';
}
async function enableSound(){
  try{await Sound.unlock();return true;}
  catch{toast('无法启动音频，请在浏览器中允许播放声音后重试');return false;}
}
$('preview').onclick=async()=>{
  const button=$('preview');
  if(preview||button.hasAttribute('aria-busy'))return stopPreview();
  if(pending||run||dialog.open||drawer.open)return;
  const token=++previewToken,target=song;
  button.setAttribute('aria-busy','true');
  button.innerHTML=icon('stop')+'加载中…';
  try{
    if(!await enableSound()||token!==previewToken)return;
    await Sound.load(target,target);
    if(token!==previewToken||target!==song||run||dialog.open||drawer.open)return;
    const startAt=now()+.06;
    Sound.play(target,startAt);
    preview=startAt+target.duration;
    button.removeAttribute('aria-busy');
    button.innerHTML=icon('stop')+'停止';
  }catch(e){
    if(token===previewToken)toast(e.message);
  }finally{
    if(token===previewToken&&!preview)stopPreview();
  }
};
function select(i){
  stopPreview();selected=i;song=tracks[i];
  Sound.select(song);
  $('editor').hidden=!song.custom;
  drawCover(tracks,i,get,fmt,two,select);
}
$('prev').onclick=()=>select((selected+tracks.length-1)%tracks.length);
$('next').onclick=()=>select((selected+1)%tracks.length);
$('help').onclick=()=>{
  stopPreview();
  show('玩法说明','<p>通过 USB 或蓝牙连接 Linea，点击「开始演奏」。在选歌页或演奏设置中可随时切换横轨 / 竖落。'+
  '紫色菱形对准'+(vertical?'左轨紫圈':'上轨紫圈')+'时按物理左 / 上键，琥珀色胶囊对准'+(vertical?'右轨橙圈':'下轨橙圈')+'时按物理右 / 下键。</p>'+
  '<p>普通固件的单击和长按都只算一次短按，也会触发秤本体功能。长按音符需要 v1.4.1 音游手柄测试固件。请勿同时按住双键 3 秒，以免关机。</p>'+
  '<p>白线连接的 SYNC 要双押。POUR 按住到光带末端穿过准星。轮指时按菱形和胶囊的顺序交替敲击，MASH 圆表出现时尽快交替连敲两键。能量满后进入 FEVER，16 拍内得分翻倍。</p>'+
  '<p>红色旋转齿轮为障碍，不要按对应轨道即可自动闪避并加分充能，误撞会扣血并断连。</p>'+
  '<p>标准判定为 PERFECT ±38 ms、GREAT ±75 ms、GOOD ±115 ms。每 10 连击升一档，最高 4 倍。HP 耗尽后仍可练完整曲。</p>'+
  '<p>Esc 暂停或继续。导入音乐后可自动制谱或边听边录，替换音频或刷新前记得导出 JSON。</p>');
};

// Custom tracks are kept in memory. Chart data never supplies markup or executable code.
function setChart(notes,kind){
  song.notes=notes;song.en=kind;
  let h=0;for(const n of notes)h=(Math.imul(h,31)+Math.round(n.time*1000)*3+n.lane+Math.round(n.duration*1000)*7+(n.hazard?2:0))|0;
  song.id='local.'+song.title+'.'+song.buffer.length+'.'+h;
  select(builtIn);toast(notes.length?kind+' · '+notes.length+' 个音符':'未检测到明显节拍，可以边听边录');
}
function validChart(notes,duration){
  if(!Array.isArray(notes)||!notes.length||notes.length>50000)throw Error('谱面为空或过大');
  const sorted=notes.map(n=>{
    if(!n||![0,1].includes(n.lane)||!Number.isFinite(n.time)||!Number.isFinite(n.duration)||
      (n.hazard!==undefined&&typeof n.hazard!=='boolean')||n.time<0||n.duration<0)
      throw Error('谱面含无效、重叠或超出歌曲的音符');
    if(n.hazard&&n.duration>0)throw Error('障碍不能设为长按');
    if(n.hazard)return {time:n.time,lane:n.lane,duration:0,hazard:true};
    return {time:n.time,lane:n.lane,duration:n.duration};
  }).sort((a,b)=>a.time-b.time||a.lane-b.lane);
  const end=[-1,-1],hazardTimes=new Set();
  for(const n of sorted){
    if(n.time+n.duration>duration+.001||n.time<=end[n.lane])
      throw Error('谱面含无效、重叠或超出歌曲的音符');
    if(n.hazard){
      if(hazardTimes.has(n.time))throw Error('同一时刻不能在双轨同时放置障碍');
      hazardTimes.add(n.time);
    }
    end[n.lane]=n.time+n.duration;
    if(Math.min(...end)-n.time>2.001)throw Error('双押过长，可能触发 Linea 关机');
  }
  return sorted;
}
async function loadFile(file){
  if(!file||run||dialog.open||drawer.open||pending)return;
  stopPreview();pending=true;
  try{
    if(/\.json$/i.test(file.name)){
      if(!song.custom||!song.buffer)throw Error('请先导入谱面对应的音频');
      const target=song;
      if(file.size>5000000)throw Error('谱面文件过大');
      const data=JSON.parse(await file.text());
      if(target!==song)return;
      if(data?.format!=='linea-1'||!Number.isFinite(data.duration)||Math.abs(song.duration-data.duration)>.1)
        throw Error('谱面格式或歌曲时长不匹配');
      setChart(validChart(data.notes,song.duration),'导入谱面');
    }else{
      if(!/\.(mp3|wav|ogg)$/i.test(file.name))throw Error('请选择 MP3、WAV 或 OGG 文件');
      if(!await enableSound())return;
      toast('正在分析音乐节拍…');
      const buffer=await Sound.ctx.decodeAudioData(await file.arrayBuffer());
      const notes=autoChart(buffer);
      tracks[builtIn]=song={custom:true,title:file.name.replace(/\.[^.]+$/,''),duration:buffer.duration,buffer,genre:'Local',difficulty:'自定'};
      setChart(notes,'自动谱面');
    }
  }catch(e){toast(['EncodingError','SyntaxError'].includes(e.name)?'文件无法解码，请检查音频或谱面格式':e.message);}
  finally{pending=false;}
}
$('add').onclick=()=>$('file').click();$('load').onclick=()=>$('chart').click();
for(const id of ['file','chart'])$(id).onchange=e=>{loadFile(e.target.files[0]);e.target.value='';};
document.ondragover=e=>{e.preventDefault();if(!run&&!dialog.open&&!drawer.open)$('drop').hidden=false;};
document.ondragleave=e=>{if(!e.relatedTarget)$('drop').hidden=true;};
document.ondrop=e=>{e.preventDefault();$('drop').hidden=true;loadFile(e.dataTransfer.files[0]);};
$('auto').onclick=()=>{
  if(!song.custom||!song.buffer)return;
  setChart(autoChart(song.buffer),'自动谱面');
};
$('export').onclick=()=>{
  if(!song.notes.length)return toast('请先生成或录制谱面');
  const json=JSON.stringify({format:'linea-1',title:song.title,duration:song.duration,notes:song.notes});
  const a=document.createElement('a'); a.href=URL.createObjectURL(new Blob([json],{type:'application/json'}));
  a.download=song.title+'.linea.json';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),10000);
};

// All note times are seconds on the audio timeline, all judgement offsets are milliseconds.
const grades=['PERFECT','GREAT','GOOD','MISS'], weights=[1,.75,.4,0];
const pressed=[new Set(),new Set()];
const now=()=>Sound.ctx?.currentTime||0;
function elapsed(){return now()-run.start;}
function grade(ms){
  const v=Math.abs(ms)/run.scale;
  return v<=38?0:v<=75?1:v<=115?2:3;
}
// Scoring uses corrected input time. Animation uses the audible timeline.
function award(points,t,charge){
  const r=run;
  r.combo++;r.max=Math.max(r.max,r.combo);
  if(r.combo===10||r.combo===25||r.combo===50||(r.combo>=100&&r.combo%100===0)){
    r.milestone=r.combo;r.milestoneAt=elapsed();
  }
  r.factor=Math.min(4,1+Math.floor(r.combo/10));
  if(t>=r.feverEnd){
    r.energy+=charge;
    if(r.energy>=100){
      r.energy=0;r.feverCount++;
      r.feverStart=t;r.feverEnd=t+16*r.beat;r.feverFlashAt=elapsed();
      if($('effect').value==='arcade')Sound.hit('fever');
    }
  }
  r.score+=Math.round(points*r.factor*(t<r.feverEnd?2:1));
  if(!reduced)$('combo').animate([{scale:1.18},{scale:.97,offset:.68},{scale:1}],{duration:168});
}
function impact(n,grade,err){
  const r=run,hit=grade!==3;
  const fx={t:elapsed(),lane:n.lane,chord:n.chord,grade,err,hit,noteTime:n.time};
  fx.dual=hit&&n.chord&&r.flash?.hit&&r.flash.chord&&r.flash.lane!==n.lane&&r.flash.noteTime===n.time;
  r.fx.push(fx);r.flash=fx;
}
function judge(n,g,err,t){
  const r=run;
  n.done=true;
  r.count[g]++;
  if(g!==3){
    award(weights[g]*1000,t,4.6*weights[g]);
    r.offsets.push(err);
    r.health=Math.min(100,r.health+2);
  }else{
    r.combo=0;r.factor=1;
    r.milestone=0;r.milestoneAt=-Infinity;
    if(!r.practice)r.health=Math.max(0,r.health-7);
  }
  r.total++;r.sum+=weights[g];
  if(!n.held||g===3)impact(n,g,err);
  else{
    r.flash={t:elapsed(),grade:g,err,hit:true,lane:n.lane};
    r.fx.push({lane:n.lane,t:elapsed(),hit:true,pourEnd:true});
  }
  updateHud(t);
}
function updateHud(t=elapsed()){
  const r=run,active=t<r.feverEnd;
  $('score').textContent=r.rec?'REC':String(r.score).padStart(7,'0');
  $('combo').textContent=r.rec?r.notes.length:r.combo;
  $('multiple').textContent=r.rec?'音符':'×'+r.factor*(active?2:1);
  $('accuracy').textContent=r.rec?'—':((r.total?r.sum/r.total:1)*100).toFixed(2)+'%';
  $('life').style.width=r.health+'%';
  $('life').classList.toggle('low',r.health<=25);
  $('hp').textContent=r.practice?'∞':r.health;
}
function recordEdge(lane,down,t){
  const r=run;
  if(down){
    if(t<0||t>=song.duration)return;
    const last=r.notes.at(-1);
    if(last&&last.lane!==lane&&Math.abs(t-last.time)<.035)t=last.time;
    const previous=r.last[lane];
    if(previous){
      // Several completed gestures may arrive in the same USB read and audio tick.
      if(device.mode==='legacy')t=Math.max(t,previous.time+.001);
      else if(t<=previous.time+.05)return;
      if(t>=song.duration)return;
      previous.duration=Math.max(0,Math.min(previous.duration,t-previous.time-.025));
    }
    const n={time:t,lane,duration:0};r.last[lane]=n;r.holds[lane]=n;r.notes.push(n);
    impact(n,'REC');updateHud();
  }else if(r.holds[lane]){
    const n=r.holds[lane],len=Math.min(song.duration,t)-n.time;
    if(device.mode==='pad'&&len>=.28)n.duration=Math.min(2,len);
    r.holds[lane]=null;
  }
}
function tickHold(n,t){
  const r=run;
  const before=r.holdTicks;
  while(n.nextTick<n.time+n.duration-.02&&n.nextTick<=t){
    award(160,n.nextTick,1.6);n.nextTick+=r.beat/2;r.holdTicks++;
  }
  if(r.holdTicks!==before){
    if($('effect').value==='arcade')Sound.hit('spark',n.lane);
    updateHud(t);
  }
}
function edge(lane,down,source,stamp=now(),syncOnly=false){
  if(!online()||source!=='pad'||!$('recovery').hidden)return;
  const keys=pressed[lane],was=keys.size>0;
  if(down)keys.add(source);else keys.delete(source);
  if((keys.size>0)===was)return;
  $('pad'+lane).classList.toggle('lit',down);
  $('key'+lane).classList.toggle('lit',down);
  if(down&&syncOnly)return;
  if(down)Stage.strike(lane,run,run?elapsed():performance.now()/1000);
  if(cal?.running&&down){calTap(stamp);return;}
  if(!run||run.paused){
    if(!run&&!dialog.open&&!drawer.open&&down&&$('effect').value!=='off')
      enableSound().then(ok=>{if(ok&&online()&&!run&&!cal)Sound.hit($('effect').value,lane);});
    return;
  }
  const r=run,t=stamp-r.start-offset/1000;
  if(r.rec){
    if(down)Sound.hit($('effect').value,lane);
    return recordEdge(lane,down,t);
  }
  if(!down){
    const n=r.holds[lane];
    if(n){
      tickHold(n,t);
      const early=(n.time+n.duration-t)*1000;
      judge(n,early>115*r.scale?3:grade(n.err),n.err,t);
      r.holds[lane]=null;
    }
    return;
  }
  const boss=r.mashes.find(b=>t>=b.time&&t<b.time+b.duration);
  if(boss){
    Sound.hit($('effect').value,lane);
    if(boss.lane===lane)return;
    boss.hits++;boss.last=elapsed();boss.lane=lane;r.mashHits++;
    award(250,t,1.5);
    impact({lane},'MASH');
    updateHud(t);return;
  }
  let nearest=null,err=Infinity;
  for(let i=r.first;i<r.notes.length;i++){
    const n=r.notes[i],diff=(t-n.time)*1000;
    if(diff< -115*r.scale)break;
    if(!n.hazard&&n.lane===lane&&!n.done&&!n.held&&Math.abs(diff)<Math.abs(err)){nearest=n;err=diff;}
  }
  if(nearest&&grade(err)!==3){
    Sound.hit($('effect').value,lane);
    if(nearest.duration>0){
      nearest.held=true;nearest.err=err;r.holds[lane]=nearest;
      nearest.nextTick=nearest.time+r.beat/2;
      impact(nearest,'POUR',err);
    }else judge(nearest,grade(err),err,t);
    return;
  }
  // Only a press without a playable note can trigger a gear, on a fixed window.
  for(let i=r.first;i<r.notes.length;i++){
    const trap=r.notes[i],diff=(t-trap.time)*1000;
    if(diff< -65)break;
    if(!trap.hazard||trap.done||trap.lane!==lane||Math.abs(diff)>65)continue;
    trap.done=true;r.count[3]++;r.total++;
    r.combo=0;r.factor=1;r.milestone=0;r.milestoneAt=-Infinity;
    if(!r.practice)r.health=Math.max(0,r.health-10);
    if($('effect').value!=='off')Sound.hit('hazard',lane);
    const fx={t:elapsed(),lane,grade:'TRAP',err:diff,hit:false,hazard:true};
    r.fx.push(fx);r.flash=fx;
    updateHud(t);return;
  }
  Sound.hit($('effect').value,lane);
}
function advance(t){
  const r=run;
  r.fx=r.fx.filter(f=>t-f.t<1.1);
  if(r.rec)return;
  const corrected=t-offset/1000;
  for(const b of r.mashes){
    const end=b.time+b.duration;
    if(!b.done&&corrected>=end){
      b.done=true;r.fx.push({t,burst:true,hit:true,hits:b.hits});
      if(b.hits){award(100*b.hits,end,4);updateHud(t);}
    }
  }
  // A timestamped device event can arrive slightly after the hit window.
  for(let i=r.first;i<r.notes.length;i++){
    const n=r.notes[i];
    if(n.time>corrected)break;
    if(n.done)continue;
    if(n.hazard){
      // Allow 35 ms for delivery of the last timestamped edge in the 65 ms window.
      if(corrected>=n.time+.100){
        n.done=true;r.dodges++;award(500,n.time,3);
        r.fx.push({t,lane:n.lane,dodge:true});
        updateHud(t);
      }
    }else if(n.held){
      tickHold(n,corrected);
      if(corrected>=n.time+n.duration){
        judge(n,grade(n.err),n.err,corrected);r.holds[n.lane]=null;
      }
    }else if((corrected-n.time)*1000>115*r.scale+65)judge(n,3,null,corrected);
  }
  while(r.notes[r.first]?.done)r.first++;
}
async function start(rec=false){
  if(!online())return toast(locked);
  if(pending||cal||$('lobby').inert)return;
  const target=song,session=device,gen=session.gen,previous=run,modal=dialog.open;
  if(rec&&!target.custom)return;
  if(!rec&&!song.notes.length)return toast('这首歌还没有音符，请先边听边录');
  pending=true;
  stopPreview();
  const token=previewToken;
  const current=()=>target===song&&online()&&session===device&&gen===session.gen&&token===previewToken&&
    previous===run&&dialog.open===modal&&!drawer.open&&!document.hidden;
  $('play').textContent='加载音频…';
  try{
    // A paused run already has an audio context. Keep its clock frozen until loading succeeds.
    if(!previous&&!await enableSound())return;
    if(!await Sound.load(target,target))throw Error('未加载音频，请重试');
    if(!current())return;
    if(previous&&(!await enableSound()||!current())){
      if(previous===run)Sound.ctx.suspend();
      return;
    }
  }catch(e){
    if(token===previewToken)toast(e.message);
    return;
  }finally{
    pending=false;
    $('play').innerHTML=icon('play')+'开始演奏';
  }
  dismiss();Sound.stop();
  const notes=rec?[]:song.notes.map(n=>({...n}));
  for(let i=1;i<notes.length;i++)if(!notes[i].hazard&&!notes[i-1].hazard&&notes[i].time===notes[i-1].time)notes[i].chord=notes[i-1].chord=true;
  const beat=60/(song.bpm||120);
  run={rec,notes,beat,start:now()+3*beat,first:0,fx:[],last:[],holds:[],combo:0,max:0,factor:1,score:0,total:0,
    noteCount:notes.filter(n=>!n.hazard).length,dodges:0,feverFlashAt:-Infinity,
    milestone:0,milestoneAt:-Infinity,strikes:[-Infinity,-Infinity],
    mashes:rec?[]:(song.mashes||[]).map(m=>({...m,hits:0})),mashHits:0,holdTicks:0,
    energy:0,feverStart:-Infinity,feverEnd:-Infinity,feverCount:0,practice:$('practice').checked,
    count:[0,0,0,0],sum:0,health:100,scale:+$('window').value,offsets:[],paused:false};
  $('lobby').hidden=true;$('stage').hidden=false;$('finishRec').hidden=!rec;
  $('playing').textContent=song.title;
  $('details').textContent=(song.bpm?Math.round(song.bpm)+' BPM  ·  ':'')+song.difficulty;
  $('duration').textContent=fmt(song.duration);
  $('actionHint').hidden=rec;
  updateHud();Sound.play(song,run.start);
}
function exit(){
  dismiss();Sound.stop();run=null;
  $('stage').hidden=true;$('lobby').hidden=false;
  select(selected);
}
function pause(){
  if(!run||run.paused)return;
  run.paused=true;Sound.ctx.suspend();
  $('recoveryActions').hidden=false;
  $('resume').disabled=false;
  show('演奏暂停',
    '<div class="row"><label for="adjustOffset">调整偏移</label><output class="push" id="pauseOffset"></output></div>'+
    '<input type="range" id="adjustOffset" min="-150" max="150" step="1">'+
    '<button id="again">重新开始</button>');
  $('adjustOffset').value=offset;$('pauseOffset').textContent=signed(offset);
  $('adjustOffset').style.setProperty('--p',(offset+150)/3+'%');
  $('adjustOffset').oninput=()=>{
    offset=+$('adjustOffset').value;$('adjustOffset').style.setProperty('--p',(offset+150)/3+'%');save('delay',offset);settings();$('pauseOffset').textContent=signed(offset);
  };
  $('again').onclick=()=>start(run.rec);
}
$('resume').onclick=resume;
$('leave').onclick=exit;
function interrupt(){
  const state=run||cal;
  if(!state)return;
  state.paused=true;state.resumeAt=0;
  Sound.ctx?.suspend();
  $('heading').textContent='Linea 已断开，请重新连接后继续';
  $('body').hidden=$('close').hidden=true;
  $('recovery').hidden=$('recoveryActions').hidden=false;
  if(!dialog.open)dialog.showModal();
}
function resume(){
  const state=run||cal;
  if(pending||!online()||!state?.paused||state.resumeAt)return;
  // Replace any unfinished opening count-in with the recovery count-in.
  if(run&&elapsed()<0){
    run.start=now();
    Sound.play(song,run.start);
  }
  // The suspended audio clock preserves scheduled music and calibration samples.
  state.resumeAt=performance.now()+3000*(run?.beat||.58);
  if(run)dismiss();
  else{
    $('heading').textContent='延迟校准';
    $('recoveryActions').hidden=true;
  }
}
async function unfreeze(r){
  const session=device,gen=session.gen;
  r.resumeAt=0;
  const ready=await enableSound();
  if((run||cal)!==r||device!==session||gen!==session.gen||!online())return;
  if(!ready){interrupt();connectionUI();return;}
  r.paused=false;
  if(r===cal){
    $('recovery').hidden=true;
    $('body').hidden=$('close').hidden=false;
    return;
  }
  for(let lane=0;lane<2;lane++)if(!pressed[lane].size&&r.holds[lane]){
    if(r.rec)recordEdge(lane,false,elapsed()-offset/1000);
    else{judge(r.holds[lane],3,null,elapsed());r.holds[lane]=null;}
  }
}
function finish(){
  const r=run;
  if(r.rec){
    for(let lane=0;lane<2;lane++)recordEdge(lane,false,elapsed()-offset/1000);
    exit();
    if(!r.notes.length)return toast('没有录到按键，原谱面已保留');
    setChart(r.notes,'录制谱面');return;
  }
  const key='best.'+song.id,best=get(key,-1),acc=r.sum/Math.max(1,r.total);
  const rank=acc>=.985?'S+':acc>=.95?'S':acc>=.88?'A':acc>=.75?'B':'C';
  const average=r.offsets.reduce((s,x)=>s+x,0)/Math.max(1,r.offsets.length);
  if(r.score>best){save(key,r.score);save('rank.'+song.id,rank);}
  exit();
  dialog.className='results';
  show(song.title+'　/　演奏结果',
    '<div class="summary"><b id="rank" data-rank="'+rank+'">'+rank+'</b><div><span id="recordTag">'+(r.score>best?'个人新纪录':'最佳 '+best.toLocaleString())+'</span><h3 id="total">0</h3>'+
    '<p>准确率 <b>'+(acc*100).toFixed(2)+'%</b>　平均偏移 <b>'+(r.offsets.length?signed(average):'—')+'</b>'+
    (r.dodges?'<span>　闪避 <b>'+r.dodges+'</b></span>':'')+'</p></div></div>'+
    '<div class="metrics"><div>最大连击<b>'+r.max+'</b></div><div>FEVER 次数<b>'+r.feverCount+'</b></div><div>长按加分拍<b>'+r.holdTicks+'</b></div><div>连打命中<b>'+r.mashHits+'</b></div></div>'+
    '<div class="grades">'+grades.map((g,i)=>'<div>'+g+'<b>'+r.count[i]+'</b></div>').join('')+'</div>'+
    '<div class="distribution"><canvas id="hist" width="1240" height="152" aria-label="偏移分布，左侧偏早，右侧偏晚"></canvas>'+
    '<div class="axis"><span>Early −150 ms</span><span>0</span><span>Late +150 ms</span></div></div>'+
    '<div class="row"><button id="return">返回选歌</button><button id="replay" class="primary">再来一次</button></div>');
  const total=$('total'),begin=performance.now();
  function roll(){
    const p=reduced?1:Math.min(1,(performance.now()-begin)/660);
    total.textContent=Math.round(r.score*(1-(1-p)**3)).toLocaleString();
    if(p<1&&dialog.open)requestAnimationFrame(roll);
  }
  roll();
  const c=$('hist').getContext('2d'),bins=Array(31).fill(0);
  r.offsets.forEach(t=>bins[Math.round(t/10)+15]++);
  const top=Math.max(1,...bins);
  bins.forEach((n,i)=>{
    c.fillStyle=i===15?'#1FC17B':colors[+(i>15)];
    c.globalAlpha=n?1:.36;
    c.beginPath(); c.roundRect(i*40+4,150,32,-Math.max(4,n/top*148),3); c.fill();
  });
  $('replay').disabled=!online();
  $('return').onclick=dismiss;$('replay').onclick=()=>start();
}
$('play').onclick=()=>start();$('record').onclick=()=>start(true);
$('pause').onclick=pause;
$('finishRec').onclick=finish;
document.addEventListener('visibilitychange',()=>{
  if(!document.hidden)return;
  if(run?.resumeAt){run.resumeAt=0;run.paused=false;}
  pause();stopPreview();
});
const dots=Array.from({length:25},()=>$('progress').appendChild(document.createElement('i')));
function draw(t){
  const r=run;
  Stage.draw({canvas:laneCanvas,t,r,song,speed,reduced,pressed,colors,preview,vertical});
  if(!r)return;
  const active=t<r.feverEnd;
  $('fever').classList.toggle('active',active);
  if($('drive').hidden!==active){
    $('boostBadge').hidden=!active;
    $('drive').hidden=active;
  }
  const multiplier=r.rec?'音符':'×'+r.factor*(active?2:1);
  if($('multiple').textContent!==multiplier)$('multiple').textContent=multiplier;
  const charge=active?(r.feverEnd-t)/(16*r.beat):r.energy/100;
  $('fever').style.transform='scaleX('+clamp(charge,0,1)+')';
  const energy=active?Math.ceil(charge*16)+' 拍':Math.floor(r.energy)+'%';
  if($('energy').textContent!==energy)$('energy').textContent=energy;
  const elapsedText=fmt(Math.max(t,0));
  if($('elapsed').textContent!==elapsedText)$('elapsed').textContent=elapsedText;
  const pos=clamp(t/song.duration,0,1);
  $('progress').setAttribute('aria-valuenow',Math.round(pos*100));
  dots.forEach((dot,i)=>{
    const d=Math.abs(i-pos*24);
    if(d<2||dot.style.transform)dot.style.transform=d>=2?'':'scaleY('+(1+Math.max(0,1-d/2)*(reduced?1:1.65+.55*Math.cos(t*12)))+')';
    dot.style.opacity=i<=pos*24||d<.75?1:.35;
  });
  const n=r.resumeAt?Math.ceil((r.resumeAt-performance.now())/(1000*r.beat)):Math.ceil(-t/r.beat);
  $('countdown').hidden=n<=0;
  if(n>0)$('countdown').textContent=Math.min(3,n);
}
function loop(){
  if(drawer.open&&device&&performance.now()-lastDiag>=250)diagnostics();
  if(run){
    const t=elapsed();
    if(!run.paused){
      advance(t);draw(t);
      if(t>song.duration+.46)finish();
    }else if(run.resumeAt){
      draw(t);
      if(performance.now()>=run.resumeAt)unfreeze(run);
    }
  }else{
    if(preview&&now()>preview)stopPreview();
    draw(preview?song.duration-preview+now():performance.now()/1000);
  }
  if(cal?.resumeAt){
    const n=Math.ceil((cal.resumeAt-performance.now())/580);
    $('reconnectStatus').textContent=Math.max(1,n);
    if(n<=0)unfreeze(cal);
  }else if(cal?.running&&!cal.paused)calStep();
  requestAnimationFrame(loop);
}

// Eight audio-clock ticks, one sample per beat. A positive value compensates late input.
$('calibrate').onclick=()=>{
  if(!online())return toast(locked);
  if(run||cal||pending||$('lobby').inert)return;
  stopPreview();
  cal={running:false};
  show('延迟校准','<p>保持音量开启，跟着 8 拍节拍器敲击秤上的物理左 / 上键或右 / 下键。</p>'+
    '<div class="steps">'+'<i></i>'.repeat(8)+'</div><button id="metronome">开始 8 拍校准</button>'+
    '<p id="result">也可以直接微调。正值补偿偏晚的输入。</p><div class="row"><label for="manual">手动微调</label><output class="push" id="offset"></output></div>'+
    '<input type="range" id="manual" min="-150" max="150" step="1"><button class="primary" id="apply">保存校准</button>');
  $('manual').oninput=()=>{$('offset').textContent=signed(+$('manual').value);$('manual').style.setProperty('--p',(+$('manual').value+150)/3+'%');};
  $('manual').value=offset;$('manual').oninput();
  $('apply').onclick=()=>{if(!online()||cal.paused)return;offset=+$('manual').value;save('delay',offset);dismiss();settings();$('play').focus();};
  $('metronome').onclick=async()=>{
    const current=cal;
    if(!online()||cal.paused||!await enableSound()||current!==cal||!online()||cal.paused)return;
    cal={start:now()+.7,running:true,samples:[]};
    $('metronome').disabled=$('apply').disabled=true;
    $('result').textContent='跟着节拍敲击，绿色表示已采样';
    for(let i=0;i<8;i++)Sound.tick(cal.start+i*.58,i%4===0);
  };
};
function calTap(time){
  const beat=Math.round((time-cal.start)/.58);
  if(beat>=0&&beat<8&&cal.samples[beat]===undefined)cal.samples[beat]=1000*(time-cal.start-beat*.58);
}
function calStep(){
  const pos=(now()-cal.start)/.58;
  document.querySelectorAll('.steps i').forEach((el,i)=>el.className=cal.samples[i]!==undefined?'hit':i<=pos?'beat':'');
  if(pos<8)return;
  cal.running=false;$('metronome').disabled=$('apply').disabled=false;$('metronome').textContent='重新校准';
  const samples=cal.samples.filter(Number.isFinite).sort((a,b)=>a-b),k=samples.length;
  if(k<4){$('result').textContent='有效敲击少于 4 拍，请再试一次';return;}
  const v=Math.round((samples[(k-1)>>1]+samples[k>>1])/2);
  $('result').textContent='采集 '+k+' 拍，中位偏移 '+signed(v)+'。可微调后保存。';
  $('manual').value=clamp(v,-150,150);$('manual').oninput();
}

// Keyboard events only operate the interface. The two indicators mirror the scale.
document.addEventListener('keydown',e=>{
  if(e.ctrlKey||e.metaKey||e.altKey||e.isComposing||drawer.open)return;
  const k=e.code;
  if(run&&k==='Escape'){
    e.preventDefault();
    if(e.repeat||!$('recovery').hidden)return;
    if(run.paused)resume();else pause();
  }else if(!run&&!dialog.open&&!e.target.matches('input,select')&&['ArrowLeft','ArrowRight','ArrowUp','ArrowDown'].includes(k)){
    e.preventDefault();select((selected+(k==='ArrowRight'||k==='ArrowDown'?1:-1)+tracks.length)%tracks.length);
  }
});
for(const el of [$('key0'),$('key1'),$('pad0'),$('pad1')]){
  el.onclick=()=>{if(!run&&!online())toast(locked);};
}

// Only a matched, validated reply can unlock this session.
const P=RhythmProtocol;
let device=null,serial=0,lastDisconnectReason='',lastDiag=0;
const nextSeq=()=>serial=serial%65535+1;
const online=()=>!!device?.mode&&!device.closing;
const localFile=location.protocol==='file:';
const available = { usb: !localFile && !!navigator.serial, ble: !localFile && !!navigator.bluetooth };
const blePrimary = !available.usb && available.ble;
const locked='请先连接 Linea 秤';
const onlyScale='仅支持使用 LEBREW Linea 物理双键游玩';
const supportHint=localFile?'连接秤请双击 start_game.bat 并使用 Chrome / Edge':
  !available.usb&&!available.ble?'当前浏览器不支持 USB 或蓝牙连接，请使用 Chrome / Edge':
  !available.ble?'当前浏览器支持 USB 连接（不支持蓝牙），请使用 Chrome / Edge':
  blePrimary?'当前浏览器支持蓝牙连接（不支持 USB 串口）':'';
const legacyTip='兼容模式 · 普通固件（延迟较高，不支持长按）';
const connectButtons=document.querySelectorAll('[data-connect]');
function diagnostics(){
  const d=device,lines=[];
  lastDiag=performance.now();
  if(online())lines.push('RTT '+d.rtt+' ms  ·  按键 '+d.count+'  ·  序号 '+(d.last??'—'));
  if(online()&&d.type==='ble'){
    const active=lastDiag-d.telemetryAt<10000;
    lines.push((active?'遥测活跃  ·  ':'')+'重试 '+d.retries+'  ·  自动重连 '+d.reconnects);
  }
  if(lastDisconnectReason)lines.push('上次断开原因  '+lastDisconnectReason);
  $('diagnostics').hidden=!lines.length;
  $('diagnostics').textContent=lines.join('\n');
}
function connectionUI(error=''){
  const d=device,ready=online(),legacy=ready&&d.mode==='legacy';
  const reconnecting=!!d?.reconnecting&&!d.closing;
  // 0x43 reports a protocol revision, not the flashed software version.
  const mode=legacy?'兼容模式 · '+d.model+(d.sw?' '+d.sw:''):'手柄直控 · 1.4.1 协议';
  const state=ready?d.type.toUpperCase()+' · '+mode:!d?locked:d.closing?'正在断开…':
    reconnecting?'蓝牙信号波动，正在自动重连 ('+d.attempt+'/3)…':d.type==='ble'?'正在连接蓝牙…':'正在连接 USB…';
  $('status').textContent=$('deviceStatus').textContent=state;
  $('status').classList.toggle('online',ready);
  $('disconnect').hidden=$('drawerDisconnect').hidden=!(ready||reconnecting);
  $('disconnect').textContent=$('drawerDisconnect').textContent=reconnecting?'取消重连':'断开连接';
  $('cancelReconnect').hidden=!reconnecting;
  $('rtt').hidden=!ready;
  if(ready)$('rtt').textContent='RTT '+d.rtt+' ms';
  diagnostics();
  const writeFailed=error.includes('GATT 写入失败');
  const hint=writeFailed?'蓝牙写入失败，详见演奏设置':error||supportHint||onlyScale;
  $('notice').textContent=legacy?legacyTip:ready?'按左键或右键试音，双键长按 3 秒会关机':hint;
  $('support').textContent=legacy?'延迟较高，不支持长按，按键也会触发秤本体功能。':
    ready?'普通按键功能已暂停，双键持续按住 3 秒仍会关机。':
    writeFailed?'请检查蓝牙连接后重试。':hint;
  $('compat').hidden=!legacy;
  $('play').hidden=!ready;
  for(const id of ['play','calibrate','record','adjust','replay']){
    if($(id))$(id).disabled=!ready;
  }
  for(const btn of connectButtons){
    btn.hidden=ready||reconnecting&&!btn.id.startsWith('home');
    btn.disabled=!!d||!available[btn.dataset.connect];
    if(btn.id.startsWith('home')||btn.id.startsWith('reconnect'))
      btn.classList.toggle('primary',btn.dataset.connect==='ble'?blePrimary:!blePrimary);
  }
  if(!$('recovery').hidden){
    $('heading').textContent=ready?'Linea 已重新连接':reconnecting?'已暂停，进度已保留':'Linea 已断开，请重新连接后继续';
    $('reconnectStatus').textContent=reconnecting||ready&&d.reconnects?state+' · '+lastDisconnectReason:
      ready?state+(legacy?' · 不支持长按':''):
      error==='USB 已断开'?'进度已保留。插回 USB 数据线后，请重新选择秤。':error||(d?state:supportHint);
    $('reconnect').hidden=ready;
    $('resume').disabled=!ready;
  }
}
function received(d,recv){
  d.lastRx=recv;d.missed=d.writeErrors=0;
  if(d.mode==='legacy'){
    clearTimeout(d.retryTimer);d.retryTimer=null;
  }
}
function receive(d,f){
  if(!f||d!==device||d.closing)return;
  const recv=performance.now();
  if(d.waiting===f.cmd&&f.seq===d.seq){
    clearTimeout(d.timeout);d.timeout=d.waiting=null;
    received(d,recv);
    d.rtt=Math.round(recv-d.sent);
    if(f.cmd===P.MODE){
      if(f.status===1&&!d.mode)return request(d,P.READ_INFO);
      if(f.status!==0)return disconnect(d,'手柄模式不可用（状态 '+f.status+'），请检查固件');
      if(f.active!==1)return disconnect(d,'手柄模式未激活，请重新连接 Linea 秤');
      d.mode='pad';
      d.clock.sync(f.deviceMs,d.sent,recv);
      // Let debounced edges take precedence over the raw snapshot.
      const before=d.seen.slice();
      clearTimeout(d.snapshot);
      d.snapshot=setTimeout(()=>{
        for(let l=0;l<2;l++)if(before[l]===d.seen[l])edge(l,!!(f.mask&(1<<l)),'pad',now(),true);
      },60);
    }else{
      if(f.status!==0)return disconnect(d,'读取设备信息失败（状态 '+f.status+'）');
      if(f.ver!==1||!/^scale-1$|\blinea\b/i.test(f.model.trim()))
        return disconnect(d,'设备信息无效，无法确认 Linea 秤');
      d.mode='legacy';d.model=f.model;d.sw=f.sw;
    }
    if(d.heartbeat){
      $('rtt').textContent='RTT '+d.rtt+' ms';
      return;
    }
    if(d.reconnecting){
      d.reconnecting=false;d.attempt=0;d.reconnects++;
    }
    const quiet=d.type==='ble'&&d.mode==='legacy';
    d.heartbeat=setInterval(()=>{
      if(d.waiting||d.retryTimer||quiet&&performance.now()-d.lastRx<10000)return;
      request(d,d.mode==='legacy'?P.READ_INFO:P.MODE);
    },quiet?4000:5000);
    connectionUI();
  }else if(d.mode==='pad'&&f.cmd===P.EDGE&&f.edgeSeq!==d.last){
    received(d,recv);
    const gap=d.last!==undefined&&((d.last+1)&65535)!==f.edgeSeq;
    d.last=f.edgeSeq;d.seen[f.keyId-1]=f.edgeSeq;d.count++;
    edge(f.keyId-1,!!f.edge,'pad',d.clock.toAudio(f.deviceMs,recv,now()));
    if(gap)request(d,P.MODE,2);
  }else if(d.mode==='legacy'&&f.cmd===P.KEY_EVENT){
    received(d,recv);
    // Both actions are completed gestures. Retrigger a short pulse even on the same lane.
    const lane=f.keyId-1;
    clearTimeout(d.pulses[lane]);
    edge(lane,false,'pad');
    edge(lane,true,'pad');
    d.pulses[lane]=setTimeout(()=>{if(device===d)edge(lane,false,'pad');},70);
    d.count++;
  }
}
const cmdName=cmd=>cmd===P.READ_INFO?'0x34':'0x43';
function sendBle(d,frame,gen,allowClosing=false){
  // Notifications can arrive before the write settles, including the fallback to READ_INFO.
  const tx=d.tx.then(async()=>{
    for(const packet of P.fragment(frame)){
      if(d!==device||gen!==d.gen||!allowClosing&&(d.closing||d.retryTimer))return;
      let timer;
      try{
        await Promise.race([d.write.writeValueWithResponse(packet),new Promise((_,reject)=>{
          timer=setTimeout(()=>{
            const reason=cmdName(frame[3])+' 写入超时（>5 s）';
            // Invalidate this generation synchronously, before disconnect events or queued writes.
            if(d===device&&!d.closing&&gen===d.gen)scheduleReconnect(d,reason);
            reject(new Error(reason));
          },5000);
        })]);
      }finally{clearTimeout(timer);}
    }
  });
  d.tx=tx.catch(()=>{}); // A failed request must not poison the next write or the exit command.
  return tx;
}
function retry(d,cmd,reason,limit){
  if(++d.missed>=limit)return disconnect(d,cmdName(cmd)+' 连续 '+limit+' 次失败，末次为 '+reason,false);
  d.retries++;d.waiting=null;
  d.retryTimer=setTimeout(()=>{
    d.retryTimer=null;
    // Retrying a missed mask query must also refresh the pad's 15 s lease.
    request(d,cmd);
  },1500);
}
async function request(d,cmd,mode=1){
  if(d.closing||d!==device||d.waiting||d.retryTimer)return;
  const seq=nextSeq(),gen=d.gen,info=cmd===P.READ_INFO,ble=d.type==='ble';
  const frame=info?P.readInfo(seq):P.mode(seq,mode);
  d.waiting=cmd;d.sent=performance.now();d.seq=seq;
  try{
    if(ble)await sendBle(d,frame,gen);
    else await d.writer.write(frame);
  }catch(e){
    if(d!==device||d.closing||gen!==d.gen)return;
    if(!ble)return disconnect(d,'写入失败，请检查 USB 连接');
    const detail=e.name+': '+e.message;
    const reason='GATT 写入失败：'+(detail.length>64?detail.slice(0,63)+'…':detail);
    if(!d.gatt?.connected)return scheduleReconnect(d,reason);
    d.writeErrors++;
    return retry(d,d.waiting||cmd,reason,3);
  }
  if(d!==device||d.closing||gen!==d.gen||d.waiting!==cmd||d.seq!==seq)return;
  const handshake=!d.mode;
  d.timeout=setTimeout(()=>{
    if(!ble)return disconnect(d,(info?'读取设备信息':'手柄响应')+'超时，请检查 USB 连接');
    retry(d,cmd,'网页等待响应超时',handshake?2:3);
  },!ble?3200:handshake?4500:5000);
}
async function readSerial(d){
  const parser=new P.SerialParser();
  try{
    while(device===d&&!d.closing){
      const {done,value}=await d.reader.read();if(done)break;
      for(const f of parser.push(value))receive(d,f);
    }
  }catch{/* A USB unplug rejects the pending read. */}
  finally{
    d.reader.releaseLock();
    if(!d.closing)disconnect(d,'USB 已断开',false);
  }
}
async function openBle(d,gen){
  try{
    const gatt=await d.btDevice.gatt.connect();
    const stale=()=>{
      if(d===device&&!d.closing&&gen===d.gen)return false;
      // Cancellation already removed our listeners. A late connect can still open the radio link.
      if(device?.gatt!==gatt)gatt.disconnect();
      return true;
    };
    if(stale())return;
    d.gatt=gatt;
    d.lost=()=>{
      if(d!==device||d.closing||gen!==d.gen)return;
      scheduleReconnect(d,'蓝牙连接已断开');
    };
    d.btDevice.addEventListener('gattserverdisconnected',d.lost);
    const service=await gatt.getPrimaryService(P.BLE.service);
    if(stale())return;
    const write=await service.getCharacteristic(P.BLE.write);
    if(stale())return;
    const notify=await service.getCharacteristic(P.BLE.notify);
    if(stale())return;
    const parser=new P.BleParser({onTelemetry(){
      if(d.mode==='legacy')received(d,d.telemetryAt=performance.now());
    }});
    d.notify=notify;
    d.changed=e=>{
      if(d===device&&!d.closing&&gen===d.gen)receive(d,parser.push(e.target.value));
    };
    notify.addEventListener('characteristicvaluechanged',d.changed);
    await notify.startNotifications();
    if(stale())return;
    d.write=write;d.tx=Promise.resolve();
    request(d,P.MODE);
  }catch{
    if(d!==device||d.closing||gen!==d.gen)return;
    if(d.reconnecting)scheduleReconnect(d,lastDisconnectReason);
    else disconnect(d,'蓝牙连接失败，请检查设备和蓝牙权限',false);
  }
}
function closeBle(d){
  d.gen++;
  d.btDevice.removeEventListener('gattserverdisconnected',d.lost);
  d.notify?.removeEventListener('characteristicvaluechanged',d.changed);
  // WinRT may never settle stopNotifications on a broken link.
  try{if(d.gatt?.connected)d.notify?.stopNotifications().catch(()=>{});}catch{}
  d.gatt?.disconnect();
  d.gatt=d.notify=d.write=null;
}
function clearLink(d){
  clearTimeout(d.timeout);clearInterval(d.heartbeat);clearTimeout(d.snapshot);
  clearTimeout(d.retryTimer);clearTimeout(d.reconnectTimer);
  d.timeout=d.heartbeat=d.snapshot=d.retryTimer=d.reconnectTimer=d.waiting=null;
  for(let i=0;i<2;i++){
    clearTimeout(d.pulses[i]);
    pressed[i].clear();
    $('pad'+i).classList.remove('lit');$('key'+i).classList.remove('lit');
  }
  d.pulses=[];
}
const reconnectDelays=[800,1800,2800];
function scheduleReconnect(d,reason){
  if(d!==device||d.type!=='ble'||!d.btDevice||d.closing)return;
  if(!d.reconnecting)lastDisconnectReason=reason;
  if(d.attempt>=reconnectDelays.length)return disconnect(d,lastDisconnectReason,false);
  closeBle(d);
  clearLink(d);
  d.mode=null;d.missed=d.writeErrors=0;d.seen=[];d.clock=new P.Clock();
  d.last=d.telemetryAt=undefined;
  d.reconnecting=true;
  const delay=reconnectDelays[d.attempt++],gen=d.gen;
  interrupt();
  connectionUI();
  d.reconnectTimer=setTimeout(()=>{
    d.reconnectTimer=null;
    if(d===device&&!d.closing&&gen===d.gen)openBle(d,gen);
  },delay);
}
async function disconnect(d,message='手动断开',send=true){
  if(!d||d!==device||d.closing)return;
  if(d.port||d.btDevice)lastDisconnectReason=message;
  d.closing=true;
  clearLink(d);
  if(d.mode)interrupt();
  connectionUI();
  if(send&&!d.reconnecting&&d.mode==='pad'){
    let timer;
    try{
      const frame=P.mode(nextSeq(),0);
      const exit=d.type==='ble'?sendBle(d,frame,d.gen,true):d.writer.write(frame);
      await Promise.race([exit,new Promise(resolve=>timer=setTimeout(resolve,450))]);
    }
    catch{/* The lease expires on the scale even if the release cannot be sent. */}
    finally{clearTimeout(timer);}
  }
  if(d.btDevice)closeBle(d);
  if(d.port){
    d.port.removeEventListener?.('disconnect',d.lost);
    try{await d.reader?.cancel();}catch{}
    try{d.writer?.releaseLock();}catch{}
    try{await d.port.close();}catch{}
  }
  device=null;connectionUI(message);
}
async function connect(type){
  if(device||!available[type])return;
  const d=device={type,mode:null,clock:new P.Clock(),seen:[],pulses:[],count:0,waiting:null,
    retries:0,reconnects:0,lastRx:0,missed:0,writeErrors:0,attempt:0,reconnecting:false,gen:0,tx:Promise.resolve()};
  connectionUI();
  try{
    if(type==='ble'){
      d.btDevice=await navigator.bluetooth.requestDevice(P.BLE.options);
      if(d===device&&!d.closing)return openBle(d,d.gen);
      return;
    }
    d.lost=()=>disconnect(d,'USB 已断开',false);
    d.port=await navigator.serial.requestPort();
    if(d.closing)return;
    await d.port.open({baudRate:115200,dataBits:8,stopBits:1,parity:'none',flowControl:'none'});
    if(d.closing)return await d.port.close();
    d.port.addEventListener?.('disconnect',d.lost);
    d.writer=d.port.writable.getWriter();d.reader=d.port.readable.getReader();
    readSerial(d);
    request(d,P.MODE);
  }catch(e){
    disconnect(d,e.name==='NotFoundError'?'未选中可用的 Linea 设备':
      type==='ble'?'蓝牙连接失败，请检查设备和蓝牙权限':'USB 连接失败，请确认权限并关闭占用设备的程序');
  }
}
for(const btn of connectButtons)btn.onclick=()=>connect(btn.dataset.connect);
$('cancelReconnect').onclick=()=>disconnect(device,'手动断开',false);
$('disconnect').onclick=$('drawerDisconnect').onclick=()=>disconnect(device);
const releaseLease=()=>disconnect(device,'页面已关闭或刷新');
window.addEventListener('beforeunload',releaseLease);
window.addEventListener('pagehide',releaseLease);

settings();select(0);connectionUI();requestAnimationFrame(loop);
})();


