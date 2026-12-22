'use strict';
let listSignature;
// Track data and local filenames only enter the page as text.
function drawCover(tracks,selected,get,fmt,two,select){
  const $=id=>document.getElementById(id);
  const song=tracks[selected],level=song.stars||0;
  const rate=s=>s.bpm?Math.round(s.bpm)+' BPM':s.notes.length+' 音符';
  $('tempo').textContent=song.bpm?Math.round(song.bpm):song.notes.length;
  $('unit').textContent=song.bpm?'BPM':'音符';
  $('unit').toggleAttribute('data-local',!song.bpm);
  $('title').textContent=$('title').title=song.title;
  $('meta').textContent=[rate(song),fmt(song.duration),song.difficulty].join('   ·   ');
  $('difficulty').innerHTML='<i></i>'.repeat(level)+(level?'<i class="dim"></i>'.repeat(5-level):'');
  $('index').textContent=two(selected+1)+' / '+two(tracks.length);
  const list=$('songs'),focused=list.contains(document.activeElement);
  const signature=tracks.map(s=>[s.id,s.title,s.en,s.notes.length,get('best.'+s.id,''),get('rank.'+s.id,'')].join('|')).join('\n');
  if(signature!==listSignature){
    const top=list.scrollTop;
    list.replaceChildren(...tracks.map((s,j)=>{
      const btn=document.createElement('button'),best=get('best.'+s.id,null),rank=get('rank.'+s.id,'');
      btn.className='song';
      btn.dataset.stars=s.stars||0;
      btn.onclick=()=>select(j);
      btn.innerHTML='<span class="number"></span><span class="name"><b></b><span class="stars"></span><small></small></span>'+
        '<span class="rate"></span><span class="best"></span>';
      btn.querySelector('.number').textContent=two(j+1);
      btn.querySelector('b').textContent=s.title;
      btn.querySelector('.stars').textContent='★'.repeat(s.stars||0);
      btn.querySelector('small').textContent=s.en;
      btn.querySelector('.rate').textContent=rate(s);
      btn.querySelector('.best').textContent=rank||'—';
      btn.title=s.title+' · '+s.en+' · '+(best===null?'暂无成绩':'最佳 '+rank+'  '+best.toLocaleString());
      btn.querySelector('.best').setAttribute('aria-label','最佳评级 '+(rank||'暂无'));
      return btn;
    }));
    list.scrollTop=top;
    listSignature=signature;
  }
  Array.from(list.children).forEach((btn,i)=>btn.setAttribute('aria-pressed',i===selected));
  const activeBtn=list.children[selected];
  if(focused)activeBtn?.focus({preventScroll:true});
  activeBtn?.scrollIntoView({block:'nearest'});
}
