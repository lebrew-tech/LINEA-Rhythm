'use strict';
(() => {
  const {PI,sin,cos}=Math,tau=2*PI;
  const lanes=[373,563],mid=468,white='#F5F5F7',R=36;
  const grades=['PERFECT','GREAT','GOOD','MISS'],inks=['#1FC17B','#B9A2FF','#FF9F1C','#E85D3F'];
  const errors=Array.from({length:401},(_,i)=>(i<200?'EARLY ':i>200?'LATE +':'')+(i-200)+' ms');
  const {circle}=Targets,options={alpha:false},s={lanes,mid};
  let viewWidth=0,viewHeight=0;
  addEventListener('resize',()=>{viewWidth=0;});
  let split=null,previousSong,kicks=[],nextKick=0;

  function strike(lane,r,t){
    if(!r)return LineaHero.strike(lane,t);
    if(!r.paused)r.strikes[lane]=t;
  }

  // Follow off-beat kicks as well as the quarter-note grid, including after a restart.
  function envelope(song,t,beat){
    if(song!==previousSong){
      kicks=(song.events||[]).filter(e=>e.voice==='kick').map(e=>e.time);
      previousSong=song;nextKick=0;
    }
    if(t<kicks[nextKick-1])nextKick=0;
    while(kicks[nextKick]<=t)nextKick++;
    const kick=Math.exp(-17*(t-(kicks[nextKick-1]??-Infinity)));
    return Math.max(kick,(1-(beat-Math.floor(beat)))**5*(song.custom ? .45 : .84));
  }

  // Lane-local x, y, vx, vy, rotation, life, lane, kind, bounced.
  const stride=9;
  function emit(v,f,heat,vertical){
    const a=v.bits,kind=f.dodge?3:f.hazard?2:f.hit?0:1;
    const count=f.grade===0?11+Math.min(2,heat):f.grade===1?8+Math.min(1,heat):5;
    const n=f.dodge?6:f.hazard?10:!f.hit?3:count;
    for(let j=0;j<n;j++){
      const i=v.head;
      v.head=(i+stride)%a.length;
      const u=(i*37%101)/101,side=j%2?1:-1;
      let angle;
      if(kind===2)angle=j*tau/n;
      else if(kind===1)angle=PI/2+(1-j)*.52;
      else if(kind===3)angle=vertical?(f.lane?0:PI)+side*u*.8:(f.lane?1:-1)*(1+u*1.6);
      else angle=vertical?PI/2+side*(.35+.95*u):PI+side*(.32+.9*u);
      const speed=kind===1?60:260+380*u;
      a[i]=R*cos(angle);a[i+1]=R*sin(angle);
      a[i+2]=speed*cos(angle);a[i+3]=speed*sin(angle)-(kind===1?0:94);
      a[i+4]=u*tau;a[i+5]=.28+.16*u;
      a[i+6]=f.lane;a[i+7]=kind;a[i+8]=0;
    }
  }

  function fragments(c,s){
    const {dt,k,colors,r}=s,a=r.visual.bits,drag=1-1.8*dt;
    const hitX=s.hitX??[s.target,s.target],hitY=s.hitY??s.lanes;
    for(let i=0;i<a.length;i+=stride){
      if(a[i+5]<=0)continue;
      a[i+5]-=dt;
      const vx=a[i+2]*=drag,vy=a[i+3]=a[i+3]*drag+1390*dt;
      a[i]+=vx*dt;a[i+1]+=vy*dt;
      a[i+4]+=dt*(a[i+6]?19:-16);
      if(!a[i+8]&&a[i+1]>74){
        a[i+1]=74;a[i+8]=1;a[i+3]=-vy*.46;
      }
    }
    // Each color is a single path. Shrink dying shards without splitting the batch.
    c.globalAlpha=.92;
    for(let b=0;b<6;b++){
      let started=false;
      for(let i=0;i<a.length;i+=stride){
        const life=a[i+5];
        if(life<=0)continue;
        const l=a[i+6],kind=a[i+7];
        const bucket=kind===1?5:i%(3*stride)===0?2:kind===3?3:kind===2?4:l;
        if(bucket!==b)continue;
        if(!started){c.beginPath();started=true;}
        const x=hitX[l]+a[i]*k,y=hitY[l]+a[i+1]*k,d=k*Math.min(1,life*4);
        if(b===5){c.rect(x,y,3*d,3*d);continue;}
        const dx=d*cos(a[i+4]),dy=d*sin(a[i+4]);
        c.moveTo(x+6*dx,y+6*dy);c.lineTo(x-2.6*dy,y+2.6*dx);
        c.lineTo(x-5*dx,y-5*dy);c.lineTo(x+2.6*dy,y-2.6*dx);c.closePath();
        const vx=a[i+2]*d,vy=a[i+3]*d;
        c.moveTo(x+.0025*vy,y-.0025*vx);c.lineTo(x-.0025*vy,y+.0025*vx);
        c.lineTo(x-.043*vx,y-.043*vy);c.closePath();
      }
      if(started){
        c.fillStyle=b<2?colors[b]:b===2?white:b===3?inks[0]:b===4?inks[3]:'#92949E';
        c.fill();
      }
    }
  }

  function update(s){
    const {r,t,reduced,pressed}=s;
    const v=r.visual??={prevT:t,head:0,bits:new Float32Array(144*stride),
      dodge:[Infinity,Infinity],trap:[Infinity,Infinity],grade:[0,0],
      pos:[0,0],vel:[0,0],hit:[Infinity,Infinity],jam:[Infinity,Infinity],sync:null};
    const dt=s.dt=Math.max(0,Math.min(.05,t-v.prevT));
    s.pos=v.pos;s.hit=v.hit;s.jam=v.jam;
    s.dodge=v.dodge;s.trap=v.trap;s.grade=v.grade;
    s.heat=r.combo>=50?3:r.combo>=25?2:r.combo>=10?1:0;
    s.mash=null;s.next=null;
    for(let i=0;i<r.mashes.length;i++){
      const m=r.mashes[i];
      if(m.done)continue;
      if(t>=m.time)s.mash=m;
      else if(m.time-t<2*r.beat)s.next=m;
      break;
    }
    v.hit.fill(Infinity);v.jam.fill(Infinity);v.dodge.fill(Infinity);v.trap.fill(Infinity);
    let bursting=false;
    for(let i=0;i<r.fx.length;i++){
      const f=r.fx[i],age=t-f.t;
      if(age<0||f.pourEnd)continue;
      if(f.burst){if(f.hits&&age<.34)bursting=true;continue;}
      if(f.dodge)v.dodge[f.lane]=age;
      else{
        if(f.dual)v.sync=f;
        if(f.hit){
          v.hit[f.lane]=age;v.grade[f.lane]=f.grade;
          v.jam[f.lane]=v.trap[f.lane]=Infinity;
        }else{
          v.jam[f.lane]=age;
          if(f.hazard)v.trap[f.lane]=age;
        }
      }
      if(!f.emitted){
        if(!reduced&&!r.rec&&age<.12)emit(v,f,s.heat,s.vertical);
        f.emitted=true;
      }
    }
    s.sync=v.sync?t-v.sync.t:Infinity;
    const age=t-r.milestoneAt;
    s.celebrate=!reduced&&!s.mash&&!bursting&&s.sync>.18&&age>=0&&age<.44?1-age/.44:0;
    s.special=r.milestone>=50?s.celebrate:0;
    // Bounded substeps keep the semi-implicit springs stable even after a dropped frame.
    const steps=Math.ceil(dt*240),h=dt/(steps||1);
    for(let l=0;l<2;l++){
      const down=pressed[l].size||r.holds[l]||t-r.strikes[l]<.065;
      if(reduced||r.rec){v.pos[l]=down?6:0;v.vel[l]=0;continue;}
      if(r.strikes[l]>v.prevT)v.vel[l]+=Math.min(290,300-25*v.pos[l]);
      if(s.special&&r.milestoneAt>v.prevT)v.vel[l]+=down?35:175;
      for(let j=0;j<steps;j++){
        v.vel[l]+=((down?6:0)-v.pos[l])*3000*h-v.vel[l]*69*h;
        v.pos[l]+=v.vel[l]*h;
      }
    }
    v.prevT=t;
  }

  function rails(c,s){
    const {w,target,t,px,colors,fever,r,pulse,k,hit,heat,power,reduced}=s;
    const step=px*r.beat/4,tm=t-(s.offset||0);
    for(let l=0;l<2;l++){
      const dir=l?1:-1,age=hit[l];
      const wave=!reduced&&!r.rec&&age<.25;
      if(s.vertical){
        const x=s.hitX[l],edge=x+dir*66*k,y=s.hitLine;
        c.fillStyle='#55575E';c.fillRect(x-.5,0,1,y);
        if(wave){
          const amp=(3.7+.55*heat)*(1-age*4)**2*k,phase=age*92;
          c.beginPath();c.moveTo(x,y);
          for(let j=1;j<=12;j++){
            const u=j/12;
            c.lineTo(x+amp*(1-u)*sin(phase+u*13),y+(900-y)*u);
          }
          c.strokeStyle=colors[l];c.lineWidth=1.3;c.stroke();
        }else c.fillRect(x-.5,y,1,900-y);
        c.fillStyle=fever?colors[l]:'#23252A';c.fillRect(edge,0,1+power*(.6+pulse),y);
        if(fever){
          c.fillStyle=white;c.globalAlpha=.88*power;c.fillRect(x-dir*64*k,0,1,y);c.globalAlpha=1;
        }
        c.fillStyle=fever?'#FFFFFF9A':'#666970';
        for(let i=Math.ceil(tm*px/step),v=y-(i*step-tm*px);v>=0;i++,v-=step){
          const len=i%4?4:i%16?9:15;
          c.fillRect(edge,v,dir*len*k,1);
        }
        continue;
      }
      const y=lanes[l],edge=y+dir*65*k;
      if(wave){
        const amp=(3.7+.55*heat)*(1-age*4)**2*k,phase=age*92;
        c.beginPath();c.moveTo(0,y);
        for(let j=1;j<=12;j++){
          const u=j/12;
          c.lineTo(target*u,y+amp*u*sin(phase+u*13));
        }
        c.lineTo(target,y);c.strokeStyle=colors[l];c.lineWidth=1.3;c.stroke();
      }
      const start=wave?target:0;
      c.fillStyle='#55575E';c.fillRect(start,y-.5,w-start,1);
      c.fillStyle=fever?colors[l]:'#23252A';c.fillRect(target,edge,w-target,1+power*(.6+pulse));
      if(fever){
        c.fillStyle=white;c.globalAlpha=.88*power;c.fillRect(target,y-dir*63*k,w-target,1);c.globalAlpha=1;
      }
      c.fillStyle=fever?'#FFFFFF9A':'#666970';
      for(let i=Math.ceil(tm*px/step),x=target+i*step-tm*px;x<w;i++,x+=step){
        const h=i%4?4:i%16?9:15;
        c.fillRect(x,edge,1,dir*h*k);
      }
    }
    c.fillStyle=white;
    if(s.vertical)c.fillRect(s.hitX[0]-82*k,s.hitLine-.5,s.hitX[1]-s.hitX[0]+164*k,1);
    else c.fillRect(target-.5,lanes[0]-82*k,1,lanes[1]-lanes[0]+164*k);
  }

  function impact(c,s,l){
    const {heat,hit,colors,celebrate,r}=s;
    const col=colors[l],p=hit[l]/.31,a=1-p;
    if(a>0&&!celebrate){
      const radius=40+34*(1-a*a);
      c.globalAlpha=a;
      circle(c,0,0,radius,col,2.1);
      if(heat>=2){
        circle(c,0,0,radius+6,col,1,-.85,.85);
        circle(c,0,0,radius+6,white,1,PI-.85,PI+.85);
      }
      if(heat===3&&!s.mash){
        c.fillStyle=colors[1-l];
        for(let j=0;j<16;j++){
          c.rotate(tau/16);
          c.fillRect(-.8,radius+10,1.6,j%4?5:10);
        }
      }
    }
    if(celebrate){
      const d=1-celebrate,mark=r.milestone,rad=57+(mark===10?15:37)*(1-celebrate**3);
      c.globalAlpha=Math.min(1,celebrate*2);
      if(mark===25){
        c.fillStyle=col;
        for(let i=0;i<Math.min(24,Math.ceil(64*d));i++){
          c.rotate(tau/24);c.fillRect(-1,-rad,2,i%3?7:12);
        }
      }else{
        circle(c,0,0,rad,col,2.5*celebrate);
        if(mark>=50){
          const accent=mark>=100?colors[1-l]:white;
          for(let j=0;j<4;j++)circle(c,0,0,rad+7,accent,2,j*PI/2+d,j*PI/2+d+.84);
        }
      }
    }
    c.globalAlpha=1;
  }
  function ringRadius(s,l){
    return s.reduced||s.r.rec?R:R*(1-.016*s.pos[l]);
  }
  function slash(c,x,y,angle,len,width,col){
    const dx=cos(angle),dy=sin(angle);
    for(let j=0;j<2;j++){
      c.fillStyle=j?white:col;
      c.beginPath();c.moveTo(x-len*dx,y-len*dy);c.lineTo(x-dy*width,y+dx*width);
      c.lineTo(x+len*dx,y+len*dy);c.lineTo(x+dy*width,y-dx*width);c.fill();
      width*=.46;len*=.93;
    }
  }

  function bridge(c,s){
    const {sync,colors,k,vertical,hitX,hitY}=s,a=1-sync/.24;
    const x=vertical?s.w/2:s.target,y=vertical?s.hitLine:mid;
    const len=vertical?hitX[1]-hitX[0]:hitY[1]-hitY[0];
    Targets.glow(c,x,y,68*k,2,.58*a);
    c.fillStyle=white;c.globalAlpha=.18*a;
    if(vertical)c.fillRect(hitX[0],y-6*k,len,12*k);
    else c.fillRect(x-6*k,hitY[0],12*k,len);
    c.globalAlpha=.85*a;
    if(vertical)c.fillRect(hitX[0],y-1.5*k,len,3*k);
    else c.fillRect(x-1.5*k,hitY[0],3*k,len);
    for(let i=0;i<3;i++){
      c.beginPath();c.moveTo(hitX[0],hitY[0]);
      for(let j=1;j<=24;j++){
        const u=j/24,d=sin(u*PI)*sin(u*tau*2+sync*44+i*tau/3)*24*k;
        if(vertical)c.lineTo(hitX[0]+u*len,y+d);
        else c.lineTo(x+d,hitY[0]+u*len);
      }
      c.strokeStyle=i===2?white:colors[i];c.lineWidth=(i===2?1.8:3.6)*k;c.stroke();
    }
    const f=s.r.visual.sync;
    const shutter=sync<.034&&!(f.shutter>=2);
    if(shutter)f.shutter=(f.shutter||0)+1;
    slash(c,x,y,0,(shutter?85:30+26*a)*k,5*k,colors[0]);
    slash(c,x,y,PI/2,42*k,6*k,colors[1]);
  }

  function laneEffects(c,s,l){
    const {colors,k,hit,grade,dodge,trap,r,t,vertical}=s;
    const x=s.hitX[l],y=s.hitY[l],dir=l?1:-1,col=colors[l],age=hit[l];
    if(age<.25){
      const a=(1-age*4)**2;
      c.fillStyle=col;c.globalAlpha=.42*a;
      if(vertical){
        c.fillRect(x-10*k,y,20*k,900-y);
        c.globalAlpha=.88*a;c.fillRect(x-4*k,y,8*k,900-y);
        c.fillRect(x+dir*66*k-k,y,2*k,900-y);
        c.fillStyle=white;c.globalAlpha=a;c.fillRect(x-1.7*k,y,3.4*k,900-y);
        c.globalAlpha=.24*a;c.fillRect(x-k,y-180*k,2*k,180*k);
      }else{
        c.fillRect(0,y-10*k,x,20*k);
        c.globalAlpha=.88*a;c.fillRect(0,y-4*k,x,8*k);
        c.fillRect(0,y+dir*65*k-k,x,2*k);
        c.fillStyle=white;c.globalAlpha=a;c.fillRect(0,y-1.7*k,x,3.4*k);
        c.globalAlpha=.24*a;c.fillRect(x,y-k,210*k,2*k);
      }
    }
    if(age<.26){
      const p=age/.26,a=1-p,perfect=grade[l]===0;
      Targets.glow(c,x,y,(56+44*p)*k,perfect?3:l,.55*a);
      Targets.glow(c,x,y,(64+30*p)*k,l,.48*a);
      c.globalAlpha=Math.min(1,a*1.6);
      if(perfect||s.sync<.22){
        const len=(58+18*p)*k;
        slash(c,x,y,.611,len,8*k*a,inks[0]);
        slash(c,x,y,-.611,len,8*k*a,col);
      }else if(grade[l]===1)slash(c,x,y,.593*dir,(46+14*p)*k,7*k*a,col);
      else if(grade[l]===2){
        for(let j=0;j<4;j++)slash(c,x,y,j*PI/4,(23+16*p)*k,3*k*a,col);
      }
    }
    if(dodge[l]<.24){
      const p=dodge[l]/.24,radius=(44+32*p)*k;
      Targets.glow(c,x,y,(46+34*p)*k,3,(1-p)*.52);
      const angle=vertical?(dir>0?0:PI):dir*(1.15+1.45*p);
      c.globalAlpha=1-p;
      circle(c,x,y,radius,inks[0],6*k,angle-1.4,angle+1.4);
      circle(c,x,y,radius+3*k,white,2*k,angle-.9,angle+.9);
    }
    if(trap[l]<.36){
      const p=trap[l]/.36,a=1-p;
      Targets.glow(c,x,y,(72+48*p)*k,4,.65*a);
      c.globalAlpha=a;c.fillStyle=inks[3];
      if(vertical)c.fillRect(x-65*k,900-8*k,130*k,8*k);
      else c.fillRect(0,y-65*k,8*k,130*k);
      c.beginPath();
      for(let i=-1;i<=1;i+=2){
        const d=i*k;
        c.moveTo(x-52*k,y-51*d);c.lineTo(x-15*k,y-5*d);c.lineTo(x-13*k,y-17*d);
        c.lineTo(x+14*k,y+19*d);c.lineTo(x+15*k,y+8*d);c.lineTo(x+54*k,y+52*d);
      }
      c.lineWidth=6*k;c.strokeStyle=inks[3];c.stroke();
    }
    if(r.holds[l]){
      Targets.glow(c,x,y,74*k,l,.55+.16*sin(t*36));
      c.globalAlpha=.9;c.lineWidth=2*k;c.strokeStyle=white;c.beginPath();
      for(let j=0;j<8;j++){
        const p=(t*3+j/8)%1,dx=(22+p*84)*k,dy=(24+p*(26+j*6))*(j%2?1:-1)*k;
        if(vertical){c.moveTo(x+dy,y+dx);c.lineTo(x+dy*.84,y+dx-11*k);}
        else{c.moveTo(x-dx,y+dy);c.lineTo(x-dx+11*k,y+dy*.84);}
      }
      c.stroke();
    }
  }

  function effects(c,s){
    const {r,t,w,target,px,k,sync,mash,vertical,hitLine,hitX,hitY}=s;
    c.globalCompositeOperation='lighter';
    const limit=t+(vertical?hitLine+60:w+60-target)/px;
    for(let i=r.first;i<r.notes.length;i++){
      const n=r.notes[i];
      if(n.time>limit)break;
      if(n.done||n.held)continue;
      const d=(n.time-t)*px,x=vertical?hitX[n.lane]:target+d,y=vertical?hitLine-d:hitY[n.lane];
      Targets.glow(c,x,y,(n.hazard?50:46)*k,n.hazard?4:n.lane,n.hazard?.34:.24);
    }
    for(let l=0;l<2;l++){
      const n=r.holds[l];
      if(n){
        const d=(n.time+n.duration-t)*px;
        if(!vertical||hitLine-d>=-30)Targets.glow(c,vertical?hitX[l]:target+d,vertical?hitLine-d:hitY[l],40*k,l,.5);
      }
      laneEffects(c,s,l);
    }
    if(sync<.24)bridge(c,s);
    if(mash&&t-mash.last<.2){
      const a=1-(t-mash.last)/.2;
      for(let j=0;j<8;j++){
        const angle=j*PI/4+t*2;
        Targets.glow(c,w/2+180*k*cos(angle),s.mashY+180*k*sin(angle),64*k,j%2,.5*a);
      }
    }
    fragments(c,s);
    const f=r.flash,age=t-f?.t;
    if(!mash&&age>=0&&age<.5&&(f.hazard||f.dual||f.grade===0))
      Targets.glow(c,w/2,s.judgeY-13,96*k,f.hazard?4:f.dual?2:3,.26*(1-2*age));
    c.globalCompositeOperation='source-over';c.globalAlpha=1;
  }
  function sights(c,s){
    const {r,t,k,colors,pressed,reduced,hit,jam}=s;
    const mechanical=!r.rec&&!reduced;
    for(let l=0;l<2;l++){
      const flash=mechanical&&hit[l]<.075,miss=mechanical&&jam[l]<.35;
      const active=pressed[l].size||r.holds[l]||t-r.strikes[l]<.065||flash;
      const trap=s.trap[l]<.35;
      const col=trap?inks[3]:miss?'#878993':colors[l],radius=ringRadius(s,l);
      c.save();c.translate(s.hitX[l],s.hitY[l]);c.scale(k,k);
      if(miss)c.translate((trap?5.5:3.5)*sin(86*jam[l])*Math.exp(-10*jam[l]),0);
      if(mechanical)impact(c,s,l);
      c.beginPath();c.arc(0,0,radius,0,tau);
      c.fillStyle='#0E0F12';c.fill();
      if(active){
        c.globalAlpha=.22;c.fillStyle=col;c.fill();c.globalAlpha=1;
      }
      c.strokeStyle=col;c.lineWidth=2.2;c.stroke();
      if(flash)circle(c,0,0,radius+2,'#FFFFFF',1.6);
      if(s.dodge[l]<.18)circle(c,0,0,radius+3,inks[0],reduced?2:2.6+sin(s.dodge[l]*84));
      c.globalAlpha=active?.46:.18;
      circle(c,0,0,radius*2/3,col,1);
      c.globalAlpha=1;c.fillStyle=col;
      c.beginPath();c.arc(0,0,active?7:2.2,0,tau);c.fill();
      c.restore();
    }
  }
  function judgement(c,s){
    const {r,t,w,k,reduced}=s;
    const f=r.flash;
    if(!f||f.grade==='MASH')return;
    const age=t-f.t;
    if(age<0||age>.5)return;
    c.save();c.translate(w/2,s.judgeY);
    const pop=f.grade===0||f.hazard ? .19 : .09;
    const size=k*(reduced?1:1+pop*Math.exp(-age*17));
    c.scale(size,size);c.globalAlpha=Math.min(1,(.5-age)*8);
    c.font='bold 40px Arial';c.textAlign='center';c.fillStyle=f.hazard?inks[3]:inks[f.grade]||white;
    c.fillText(grades[f.grade]||f.grade,0,0);
    if(f.dual){
      c.font='bold 15px Arial';c.fillStyle=white;c.fillText('S Y N C',0,-45);
    }
    if(f.err!=null){
      c.fillStyle='#ACAFB9';c.font='17px Consolas,monospace';
      c.fillText(errors[Math.round(f.err)+200],0,29);
    }
    c.restore();
  }
  function draw(state){
    const {canvas,r,t,song,speed,reduced,preview}=state;
    // The recovery countdown lives in the DOM. Keep the last canvas frame intact.
    if(r?.paused)return;
    // The fixed canvas fills the viewport. Avoid forcing layout after every HUD write.
    if(!viewWidth){viewWidth=canvas.clientWidth;viewHeight=canvas.clientHeight;}
    const h=viewHeight,w=viewWidth*900/h;
    if(!h||!w)return;
    const width=Math.round(viewWidth*devicePixelRatio),height=Math.round(h*devicePixelRatio);
    if(canvas.width!==width||canvas.height!==height){canvas.width=width;canvas.height=height;}
    const c=canvas.getContext('2d',options);
    c.setTransform(width/w,0,0,height/900,0,0);
    s.sx=width/w;s.sy=height/900;
    split=r?h*mid/900:null;
    const bpm=song.bpm||120,off=song.offset||0,beat=(t-off)*bpm/60;
    s.offset=off;
    s.r=r;s.t=t;s.song=song;s.reduced=reduced;s.preview=preview;
    s.colors=state.colors;s.pressed=state.pressed;
    const vertical=!!state.vertical;
    s.w=w;s.vertical=vertical;
    if(vertical){
      s.k=Math.min(1,w/520);s.hitLine=690;
      const gap=96*s.k;
      s.target=s.hitLine;s.hitX=[w/2-gap,w/2+gap];s.hitY=[s.hitLine,s.hitLine];
      s.mashY=370;s.judgeY=235;
      const travel=!song.stars||song.stars<=2?1.65:song.stars===3?1.44:song.stars===4?1.28:1.16;
      s.px=s.hitLine*speed/travel;
    }else{
      s.target=w*.181;s.k=Math.min(1,w/1210);
      s.hitLine=s.target;s.hitX=[s.target,s.target];s.hitY=lanes;
      s.mashY=mid;s.judgeY=213;
      const travel=!song.stars||song.stars<=2?2.05:song.stars===3?1.78:song.stars===4?1.56:1.42;
      s.px=(w-s.target)*speed/travel;
    }
    s.beat=reduced&&!r?0:beat;
    s.pulse=!reduced&&(r||preview)?envelope(song,t,beat):0;
    s.fever=!!r&&t<r.feverEnd;
    s.power=s.fever?(reduced?1:Math.min(1,(r.feverEnd-t)/(2*r.beat))):0;
    s.bins=!reduced&&(r||preview)?Sound.spectrum():null;
    if(r)update(s);
    drawWorld(c,s);
    if(!r)return LineaHero.draw(c,s);
    c.save();
    rails(c,s);
    if(!r.rec){
      for(let i=0;i<r.fx.length;i++){
        const f=r.fx[i];
        if(t-f.t>.45)continue;
        if(f.burst)Targets.mash(c,s,null,f);
        if(f.pourEnd&&!reduced)Targets.ripple(c,s,f);
      }
      for(let l=0;l<2;l++)if(r.holds[l])Targets.pour(c,s,r.holds[l],s.hitX[l],s.hitY[l],s.colors[l]);
    }
    sights(c,s);
    if(!r.rec&&!reduced)effects(c,s);
    if(s.mash)Targets.mash(c,s,s.mash);
    else if(s.next){
      c.fillStyle=white;c.textAlign='center';c.font='bold 18px Arial';
      const d=(s.next.time-t)*s.px;
      c.fillText('MASH',vertical?w/2:s.target+d,vertical?s.hitLine-d:mid+6);
    }
    Targets.notes(c,s);
    if(!s.mash)judgement(c,s);
    c.restore();
  }
  function laneAt(y,x){
    if(split===null)return null;
    return s.vertical&&x!=null?+(x>=viewWidth/2):+(y>=split);
  }
  window.Stage={draw,strike,laneAt};
})();
