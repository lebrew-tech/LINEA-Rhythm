'use strict';
(() => {
  const $=id=>document.getElementById(id);
  const intro=$('intro'),splash=intro.querySelector('.splash'),brand=intro.querySelector('.brand');
  const hint=intro.querySelector('small'),sweep=intro.querySelector('.sweep');
  const motion=matchMedia('(prefers-reduced-motion: reduce)');
  const ease='cubic-bezier(0.16, 1, 0.3, 1)';
  sweep.innerHTML='<i></i>'.repeat(25);

  function consume(event){
    event.preventDefault();
    event.stopImmediatePropagation();
  }

  // A held Enter can otherwise activate the button focused by drawer.close().
  function swallowRepeats(code){
    const guard=new AbortController(),options={capture:true,signal:guard.signal};
    window.addEventListener('keydown',e=>{
      if(e.code===code&&e.repeat)consume(e);
    },options);
    window.addEventListener('keyup',e=>{if(e.code===code)guard.abort();},options);
    window.addEventListener('blur',()=>guard.abort(),{signal:guard.signal});
  }

  function play(){
    const reduced=$('reduce').checked||motion.matches;
    const start=performance.now();
    const animations=[],timers=[],struck=[];
    const inputs=new AbortController(),options={capture:true,signal:inputs.signal};
    const animate=(el,frames,duration,delay=0,easing=ease)=>{
      const a=el.animate(frames,{duration,delay,easing,fill:'both'});
      a.startTime=start;
      animations.push(a);
      return a;
    };
    const rise=(el,delay,duration=560,from='translateY(10px)')=>
      animate(el,[{opacity:0,transform:from},{opacity:1,transform:'none'}],duration,delay);
    const release=i=>$('key'+i).classList.toggle('lit',$('pad'+i).classList.contains('lit'));
    function finish(){
      inputs.abort();
      timers.forEach(clearTimeout);
      animations.forEach(a=>a.cancel());
      struck.forEach(release);
      intro.remove();
      $('lobby').inert=$('pads').inert=false;
    }
    function skip(event){
      if(event.type!=='change')consume(event);
      if(event.type==='keydown')swallowRepeats(event.code);
      struck.forEach(i=>LineaHero.strike(i,-Infinity));
      finish();
    }
    document.body.append(intro);
    intro.hidden=false;
    $('lobby').inert=$('pads').inert=true;
    for(const type of ['keydown','pointerdown','click'])window.addEventListener(type,skip,options);
    motion.addEventListener('change',skip,options);
    brand.hidden=hint.hidden=reduced;
    if(reduced){
      animate(splash,{opacity:[1,0]},450,0,'ease-in-out').onfinish=finish;
      return;
    }

    animate(brand.querySelector('.scan'),{transform:['scaleX(0)','scaleX(1)']},390);
    animate(brand.querySelector('.scan'),{opacity:[1,0]},270,140,'ease-in');
    rise(brand.querySelector('svg'),100,550,'translateY(.36em)');
    rise(brand.querySelector('span'),285,390,'translateX(-.4em)');
    rise(brand.querySelector('span i'),410,280,'scale(.1)');
    animate(hint,{opacity:[0,1,1,0],offset:[0,.18,.9,1]},2240,0,'linear');
    animate(sweep,{opacity:[0,1]},160,510);
    const dot='inset(42.5% 0 round 1em)';
    Array.from(sweep.children).forEach((el,i)=>animate(el,{
      clipPath:[dot,'inset(0% 0 round 1em)',dot],opacity:[.36,1,.72]
    },240,545+25*i,'ease-in-out'));
    animate(splash,{opacity:[1,0]},320,1350,'ease-out');
    rise($('hero'),1350,850,'translateY(14px) scale(.985)');
    animate(document.querySelector('.display'),{opacity:[0,1]},300,1480);
    // Use only the visual feedback. A real input would unlock audio and change held keys.
    [1650,1880].forEach((delay,i)=>{
      timers.push(setTimeout(()=>{
        struck.push(i);
        $('key'+i).classList.add('lit');
        LineaHero.strike(i,performance.now()/1000);
      },delay),setTimeout(()=>release(i),delay+125));
    });

    rise(document.querySelector('header'),1750);
    rise($('title'),1780);
    rise(document.querySelector('.metadata'),1830);
    rise(document.querySelector('.selectHead'),1790);
    document.querySelectorAll('.song').forEach((row,i)=>rise(row,1850+50*Math.min(i,4),500));
    rise($('editor'),2000);
    rise(document.querySelector('.actions'),2030);
    rise(document.querySelector('.tools'),2090);
    rise(document.querySelector('.signature'),2210,490,'translateY(5px)');
    rise($('pads'),2150,550,'translateY(5px)').onfinish=finish;
  }
  $('replayIntro').onclick=()=>{
    $('drawer').close();
    play();
  };
  play();
})();
