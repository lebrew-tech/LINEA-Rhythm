'use strict';
// The edge meters and the instrument use the same sampled audio frame.
(() => {
  const {PI,sin,cos,min,max,round}=Math,tau=2*PI;
  const white='#F5F5F7',steel='#BEC1CB',gray='#666B77',black='#08090B';

  function scale(c,s,length,side){
    const {w,fever,power,bins,colors,pulse}=s;
    const n=Math.ceil(length/(fever?11:s.r?14:11));
    const reach=side?min(w*.042,60):w<900?21:34;
    c.fillStyle='#fff';
    for(let j=0;j<=n;j++){
      const u=Math.abs(j/n*2-1);
      const a=bins?bins[round(1+320*u*u*u)]/255:0;
      const base=2+(j%8===0?5:j%4===0?2:0);
      const len=base+(a*a+.1*pulse)*(11+power*(reach-18))*(.62+pulse*.28);
      c.globalAlpha=(.16+.35*a+power*(.34+.14*a))*(side?power:1);
      if(fever&&j%4<2)c.fillStyle=j%4?'#fff':colors[+(j>n/2)];
      const pos=j*length/n;
      if(side){
        c.fillRect(0,pos,len,2);c.fillRect(w-len,pos,len,2);
      }else{
        c.fillRect(pos,0,fever?2:1,len);c.fillRect(pos,900-len,fever?2:1,len);
      }
    }
  }
  function section(song,t){
    const list=song.sections;
    if(!list)return .75;
    for(let i=list.length-1;i>=0;i--){
      const part=list[i];
      if(t<part.time)continue;
      const p=min(1,(t-part.time)/part.duration);
      switch(part.name){
        case 'Intro':return .28;
        case 'Verse':return .45;
        case 'Build-up':return .45+.55*p;
        case 'Break':return .24;
        case 'Outro':return 1-p;
        default:return 1; // Drop and Final Drop
      }
    }
    return 0;
  }

  // Keep the outlines fixed. Only the moving parts need fresh paths.
  const dripper=new Path2D('M-40-46H40M-35-46L-13-16H13L35-46M31-40H40Q48-40 43-32L38-27H21M-22-16H22M-6-12H6');
  const paper=new Path2D('M-24-42L-10-21H10L24-42M-11-42L-5-21M11-42L5-21');
  const carafe=new Path2D('M-23 10H-39L-32 20V40Q-32 46-26 46H26Q32 46 32 40V10H23M32 16H40Q45 16 45 21V30Q45 35 40 35H32');
  const marks=new Path2D('M-27 18H-18M-27 24H-22M-27 30H-18M-27 36H-22');
  function pour(c,s,drive){
    const {r,colors,hit,reduced,special,beat}=s;
    const level=(r.total-r.count[3])/max(1,r.noteCount||r.notes.length),y=43-28*level;
    const holding=r.holds[0]||r.holds[1];
    c.strokeStyle=steel;c.stroke(dripper);c.stroke(carafe);
    c.strokeStyle=gray;c.stroke(paper);c.stroke(marks);
    if(level>0){
      const wave=min(43-y,drive*1.7+special*3);
      c.fillStyle='#FF9F1C24';c.fillRect(-29,y,58,43-y);
      c.strokeStyle=s.fever?colors[1]:steel;
      c.beginPath();c.moveTo(-29,y);c.quadraticCurveTo(-14,y-wave,0,y);
      c.quadraticCurveTo(14,y+wave,29,y);c.stroke();
    }
    if(reduced)return;
    if(holding){
      c.fillStyle=white;c.fillRect(-1,-10,2,y+10);
    }
    for(let l=0;l<2;l++){
      const age=hit[l],x=Math.abs(hit[0]-hit[1])<.065?(l?4:-4):0;
      if(!holding&&age<.18){
        const drop=-7+(y+7)*(age/.18)**2;
        c.fillStyle=colors[l];c.beginPath();c.ellipse(x,drop,3,4.3,0,0,tau);c.fill();
      }
      const p=holding&&!l?beat%1:(age-.18)/.32;
      if(p<0||p>=1)continue;
      const radius=3+p*(16+drive*4+special*3);
      c.strokeStyle=p<.6?white:gray;
      c.beginPath();c.ellipse(x,y,radius,1+2*p,0,0,tau);c.stroke();
      if(p>.24){
        c.beginPath();c.ellipse(x,y-3,radius*.58,1.3,0,0,tau);c.stroke();
      }
    }
  }

  const img=typeof document!=='undefined'&&document.getElementById('switch3d');
  function switches(c,s,drive){
    const ready=img&&img.complete&&img.naturalWidth>0&&typeof c.drawImage==='function';
    for(let l=0;l<2;l++){
      const x=l?31:-31,y=l?14:-14,col=s.colors[l],age=s.hit[l];
      const travel=min(1,max(0,s.pos[l]+s.special*3.5)/6);
      // Frame 0 is a deliberate rebound. Ignore the spring's tiny settling tail.
      const frame=s.reduced?(s.pos[l]>0?6:1):s.pos[l]<-.18?0:1+round(5*travel);
      if(ready){
        c.drawImage(img,frame*200,0,200,150,x-37,y-27.75,74,55.5);
      }else{
        c.strokeStyle=col;c.beginPath();c.arc(x,y,17,0,tau);c.stroke();
      }
      c.fillStyle=frame>1?col:col+'88';c.fillRect(x-13,y+30,26,frame>1?3:1.5);
      if(!s.reduced&&age<.115){
        c.strokeStyle=age<.063?white:col;c.lineWidth=1.5+drive;
        c.beginPath();
        c.moveTo(x+18,y-21);c.lineTo(x+20,y-31);
        c.moveTo(x+23,y-18);c.lineTo(x+31,y-26);
        c.moveTo(x+26,y-13);c.lineTo(x+35,y-15);
        c.stroke();c.lineWidth=2;
      }
    }
  }

  const dial=new Path2D(),redline=new Path2D();
  dial.arc(0,18,58,PI,tau);redline.arc(0,18,58,PI*1.84,tau);
  for(let i=0;i<=36;i++){
    const a=PI*(1+i/36),x=cos(a),y=sin(a),r=i%4?49:42;
    const path=i>=31?redline:dial;
    path.moveTo(x*54,18+y*54);path.lineTo(x*r,18+y*r);
  }
  function pressure(c,s,drive,value){
    const {colors,beat,reduced}=s,full=value>=.98;
    const needle=value>1?1+min(.016,(value-1)*.15):max(0,value);
    const angle=PI*(1+needle)+(full&&!reduced?.017*sin(beat*37):0);
    const x=cos(angle),y=sin(angle);
    c.strokeStyle=steel;c.stroke(dial);
    c.strokeStyle=colors[1];c.stroke(redline);
    c.lineWidth=3;c.strokeStyle=full?colors[1]:white;
    c.beginPath();c.moveTo(-x*8,18-y*8);c.lineTo(x*41,18+y*41);c.stroke();
    c.fillStyle=black;c.beginPath();c.arc(0,18,5,0,tau);c.fill();c.stroke();
    c.fillStyle=white;c.textAlign='center';c.font='bold 15px Arial';c.fillText('9 BAR',0,44);
    c.fillStyle=gray;c.fillRect(51,24,13,3);
    if(full&&!reduced){
      c.fillStyle=colors[1];
      for(let j=0;j<4;j++){
        const p=(beat*1.7+j*.25)%1;
        c.fillRect(59+(j%3)*3,20-p*(19+drive*17),2,4-2*p);
      }
    }
  }

  const stand=new Path2D('M0-8V34M-18 41L-12 34H12L18 41ZM-12-36Q0-42 12-36M0-45V-39');
  const pan=new Path2D('M0 0L-18 25H18ZM-18 25Q0 41 18 25');
  function balance(c,s,value){
    const tilt=12*value;
    c.strokeStyle=gray;c.stroke(stand);
    c.strokeStyle=white;c.beginPath();c.moveTo(-44,-8-tilt);c.lineTo(44,-8+tilt);
    c.moveTo(0,-8);c.lineTo(tilt,-33);c.stroke();
    c.fillStyle=white;c.beginPath();c.arc(0,-8,4,0,tau);c.fill();
    for(let l=0;l<2;l++){
      const x=l?44:-44,y=-8+(l?tilt:-tilt);
      c.strokeStyle=s.colors[l];c.translate(x,y);c.stroke(pan);c.translate(-x,-y);
    }
  }

  // Each word is a row of the 16 x 10 OLED, high bit on the left.
  const calm=[0,0,0x1818,0x1818,0x1818,0,0,0x03c0,0,0];
  const happy=[0,0,0x1818,0x2424,0,0,0x0810,0x07e0,0,0];
  const cheer=[0,0x1818,0x3c3c,0x2424,0,0x0ff0,0x07e0,0x03c0,0,0];
  const stars=[0x1008,0x381c,0xfe7f,0x7c3e,0x2814,0x4422,0,0x0810,0x07e0,0];
  const shades=[0,0x7ffe,0x6e6e,0x7e7e,0x3c3c,0,0x0810,0x07e0,0,0];
  const dizzy=[0,0x2424,0x1818,0x1818,0x2424,0,0x0318,0x04a0,0x0800,0];
  const volts=[0x0c0c,0x1818,0x3e3e,0x0c0c,0x1818,0,0x0810,0x07e0,0,0];
  const faces=[calm,happy,stars,shades],grid=new Path2D();
  for(let j=0;j<10;j++)for(let i=0;i<16;i++)grid.rect(i,j,.7,.7);
  function matrix(c,s,x,y,d){
    const {r,t,beat,reduced,sync,heat,fever}=s;
    const hold=r.holds[0]||r.holds[1],f=r.flash;
    const missed=(f?.grade===3||f?.hazard)&&t-f.t<.47;
    const milestone=t-r.milestoneAt<.46;
    let face=faces[heat],left=false,right=false,strip=0;
    if(missed)face=dizzy;
    else if(sync<.28)face=stars;
    else if(hold||milestone)face=faces[heat];
    else if(fever)face=volts;
    else if(!reduced){
      if(f?.grade===0&&t-f.t<.13)face=cheer;
      else {
        const blink=beat%8>7.76;
        left=blink||t-r.strikes?.[0]<.105;right=blink||t-r.strikes?.[1]<.105;
      }
    }
    if(hold)strip=0xffff<<(16-min(16,max(0,Math.ceil(16*(t-hold.time)/hold.duration))));
    else if(face===volts&&!reduced)strip=0xcccccc>>(Math.floor(beat*6)&3);
    // Integer pitch keeps the tiny dot grid crisp at non-integral DPR and compact widths.
    const pitch=max(2,round(5*d)),dot=1-1/pitch;
    c.setTransform(pitch,0,0,pitch,round(x)-8*pitch,round(y)-5*pitch);
    c.fillStyle=black;c.strokeStyle='#525560';c.lineWidth=1/pitch;
    c.beginPath();c.roundRect(-1.5,-1.5,19,13,1.5);c.fill();c.stroke();
    c.translate(0,round(s.pulse*.4*pitch)/pitch);
    c.fillStyle='#22252B';c.fill(grid);
    c.fillStyle=white;
    for(let j=0;j<10;j++){
      let bits=j===9?strip:face[j];
      if(j<5){
        if(left)bits=bits&0xff|(j===3?0x3c00:0);
        if(right)bits=bits&0xff00|(j===3?0x003c:0);
      }
      for(let i=0;bits&&i<16;i++,bits>>>=1)if(bits&1)c.fillRect(15-i,j,dot,dot);
    }
  }
  function anchor(s){
    const {w,k}=s;
    if(!s.vertical){
      const d=min(1,w*.26/272);
      return {instX:w*.8-66*d,instY:222,oledX:w*.8+80*d,oledY:222,d};
    }
    const wingLeft=w/2+168*k,wingW=w-wingLeft-24,cx=wingLeft+wingW/2;
    if(wingW>=290){
      const d=min(1,wingW/295);
      return {instX:cx-66*d,instY:330,oledX:cx+80*d,oledY:330,d};
    }
    if(wingW>=120)return {instX:cx,instY:265,oledX:cx,oledY:365,d:min(.72,wingW/180)};
    return null;
  }
  function instrument(c,s){
    const a=anchor(s);
    if(!a)return;
    const {r,song,dt,bins,pulse,power,special,t,reduced,mash,heat,pos,hit}=s;
    const {d}=a,scale=c.canvas.height/900;
    const drive=reduced?0:min(1,max(power,section(song,t))*(.5+.08*heat+.3*pulse+(bins?bins[2]/1024:0)));
    c.globalAlpha=mash?.26:1;c.translate(a.instX,a.instY);c.scale(d,d);
    c.lineWidth=2;c.lineJoin='round';
    const dev=song.device||song.id;
    if(dev==='pour')pour(c,s,drive);
    else if(dev==='switch')switches(c,s,drive);
    else{
      const rush=dev==='rush',m=r.machine??={pos:0,vel:0};
      const kick=max(0,1-min(hit[0],hit[1])/.14);
      const goal=rush?min(1,r.combo/50)+drive*kick*.23+special*.12
        :(pos[1]-pos[0])*(.09+.035*drive)+special*.3;
      if(reduced){m.pos=goal;m.vel=0;}
      else{
        m.vel+=((goal-m.pos)*174-15*m.vel)*dt;
        m.pos+=m.vel*dt;
      }
      if(rush)pressure(c,s,drive,m.pos);
      else balance(c,s,m.pos);
    }
    matrix(c,s,a.oledX*(s.sx??scale),a.oledY*(s.sy??scale),d*(s.sy??scale));
  }

  // The stage always spans 900 logical pixels vertically, regardless of viewport width.
  let normalSky,feverSky;
  let vFeverSky,vFeverW=0;
  function sky(c,top,middle,bottom){
    const g=c.createLinearGradient(0,0,0,900);
    g.addColorStop(0,top);g.addColorStop(.5,middle);g.addColorStop(1,bottom);
    return g;
  }
  // Leave clear bands for the HUD, judgement, progress dots and song title.
  const warpY=[23,674,34,682,45,699,118,710,128,743,248,753,256,764,265,778,272,788];
  function energy(c,s){
    const {w,k,r,t,song,colors,fever,power,hit,vertical}=s;
    const age=t-(r.feverFlashAt??-Infinity);
    c.globalCompositeOperation='lighter';
    if(age>=0&&age<.55){
      const p=age/.55,radius=(90+620*p*(2-p))*k;
      c.globalAlpha=(1-p)**2;
      for(let i=0;i<3;i++){
        c.strokeStyle=i===2?white:colors[i];c.lineWidth=(i===2?2:5)*k;
        c.beginPath();c.arc(w*.5,vertical?420:468,radius+(i===2?0:i?7:-7)*k,0,tau);c.stroke();
      }
      if(vertical){
        c.fillStyle=colors[0];c.fillRect(0,0,12,900);
        c.fillStyle=colors[1];c.fillRect(w-12,0,12,900);
        c.fillStyle=white;c.fillRect(0,0,3,900);c.fillRect(w-3,0,3,900);
      }else{
        c.fillStyle=colors[0];c.fillRect(0,0,w,12);
        c.fillStyle=colors[1];c.fillRect(0,888,w,12);
        c.fillStyle=white;c.fillRect(0,0,w,3);c.fillRect(0,897,w,3);
      }
    }
    if(fever){
      c.globalAlpha=.42*power;
      if(vertical){
        const outerSpan=w/2-195*k-14;
        if(outerSpan>=30)for(let i=0;i<18;i++){
          const l=i%2,offset=14+(i*37%101)/101*(outerSpan-2),x=l?w-offset-2:offset;
          const y=(((t*1600+i*577)%1110)+1110)%1110-210,length=72+i*37%136;
          c.fillStyle=colors[l];c.fillRect(x,y,2,length);
          c.fillStyle=white;c.fillRect(x,y+length*.67,1,length*.33);
        }
      }else for(let i=0;i<warpY.length;i++){
        const l=i%2,y=warpY[i];
        const x=w-(t*1600+i*577)%(w+210),length=72+i*37%136;
        c.fillStyle=colors[l];c.fillRect(x,y,length,2);
        c.fillStyle=white;c.fillRect(x,y,length*.33,1);
      }
    }
    const a=(song.device||song.id)==='switch'&&globalThis.Targets?.glow&&anchor(s);
    if(a){
      const {d}=a,mAlpha=s.mash?.26:1;
      const {sx=1,sy=1}=s;
      for(let l=0;l<2;l++){
        const x=a.instX+(l?31:-31)*d,y=a.instY+(l?14:-14)*d+6*d;
        const travel=min(1,max(0,(s.pos[l]+s.special*3.5)/6));
        const flash=hit[l]<.18?1-hit[l]/.18:0;
        // Project each halo onto the switch base. At full press 20 + 36 × .84 < 51.
        c.setTransform(sx,0,0,sy*.84,0,sy*.16*y);
        globalThis.Targets.glow(c,x,y,(24+12*max(travel,flash))*d,l,(.14+.42*travel+.34*flash)*mAlpha);
      }
      c.setTransform(sx,0,0,sy,0,0);
    }
    c.globalCompositeOperation='source-over';c.globalAlpha=1;
  }
  window.drawWorld=function drawWorld(c,s){
    const {w,px,target,r,t,fever,reduced,preview,vertical,hitLine,k}=s;
    normalSky??=sky(c,'#07080E','#0D0E16','#07080E');
    feverSky??=sky(c,'#140B24','#0B0C14','#1B1108');
    if(vertical&&fever&&vFeverW!==w){
      vFeverSky=c.createLinearGradient(0,0,w,0);
      vFeverSky.addColorStop(0,'#140B24');vFeverSky.addColorStop(.35,'#0B0C14');
      vFeverSky.addColorStop(.65,'#0B0C14');vFeverSky.addColorStop(1,'#1B1108');
      vFeverW=w;
    }
    c.globalAlpha=1;c.fillStyle=fever?(vertical?vFeverSky:feverSky):normalSky;c.fillRect(0,0,w,900);
    if(!r&&!preview)return;
    c.save();
    c.fillStyle='#fff';
    if(r){
      const step=r.beat*px,off=s.offset||0;
      c.globalAlpha=.024;
      if(vertical){
        const left=w/2-162*k,span=324*k;
        for(let y=(((hitLine+(t-off)*px)%step)+step)%step-step;y<900;y+=step){
          c.fillRect(left,y,span,1);
          for(let j=1;j<=3;j++)c.fillRect(left,y+step*j/4,span,.9);
        }
        c.globalAlpha=.1;
        for(let y=(((hitLine+t*px)%16)+16)%16;y<900;y+=16)c.fillRect(w/2-.75,y,1.5,1.5);
      }else{
        for(let x=(((target-(t-off)*px)%step)+step)%step-step;x<w;x+=step){
          c.fillRect(x,0,1,900);
          for(let j=1;j<=3;j++)c.fillRect(x+step*j/4,290,.9,360);
        }
        c.globalAlpha=.1;
        for(let x=(target-t*px)%16;x<w;x+=16)c.fillRect(x,467,1.5,1.5);
      }
    }
    if(fever&&reduced){
      c.globalAlpha=1;c.strokeStyle=white;c.lineWidth=3;c.strokeRect(1.5,1.5,w-3,897);
    }else{
      scale(c,s,w,false);
      if(fever)scale(c,s,900,true);
    }
    if(r&&!r.rec){
      if(!reduced)energy(c,s);
      instrument(c,s);
    }
    c.restore();
  };
})();
