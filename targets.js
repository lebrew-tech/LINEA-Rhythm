'use strict';
(() => {
  const {sin,cos}=Math,tau=Math.PI*2,white='#F5F5F7';
  const glows=[];
  if(typeof document!=='undefined'){
    for(const color of ['#8B65FF','#FF9F1C',white,'#1FC17B','#E85D3F']){
      const tile=document.createElement('canvas');
      tile.width=tile.height=64;
      const c=tile.getContext('2d'),g=c.createRadialGradient(32,32,0,32,32,32);
      g.addColorStop(0,color);g.addColorStop(.45,color+'6B');g.addColorStop(1,color+'00');
      c.fillStyle=g;c.fillRect(0,0,64,64);
      glows.push(tile);
    }
  }
  // Both additive passes own their alpha and composite state.
  function glow(c,x,y,r,idx,alpha){
    if(!glows[idx]||alpha<=.005||r<=0||typeof c.drawImage!=='function')return;
    c.globalAlpha=Math.min(1,alpha);
    c.drawImage(glows[idx],x-r,y-r,r*2,r*2);
  }
  const gearOuter=typeof Path2D!=='undefined'&&new Path2D();
  const gearCross=gearOuter&&new Path2D('M-.28-.28L.28.28M-.28.28L.28-.28');
  if(gearOuter){
    gearOuter.moveTo(.72,0);
    for(let i=0;i<8;i++){
      const a=i*tau/8;
      gearOuter.lineTo(1.04*cos(a+.56),1.04*sin(a+.56));
      gearOuter.lineTo(.72*cos(a+.6),.72*sin(a+.6));
      gearOuter.lineTo(.72*cos(a+tau/8),.72*sin(a+tau/8));
    }
    gearOuter.closePath();
  }
  function circle(c,x,y,r,color,width,start=0,end=tau){
    c.beginPath();c.arc(x,y,r,start,end);c.strokeStyle=color;c.lineWidth=width;c.stroke();
  }
  // Draw in lane coordinates so dense runs don't push canvas state per note.
  function glyph(c,x,y,lane,r,color,sync,onDial){
    c.beginPath();
    if(lane)c.roundRect(x-1.13*r,y-.68*r,2.26*r,1.36*r,.59*r);
    else{c.moveTo(x,y-r);c.lineTo(x+r,y);c.lineTo(x,y+r);c.lineTo(x-r,y);c.closePath();}
    if(onDial){c.strokeStyle='#08090B';c.lineWidth=.14*r;c.stroke();}
    c.fillStyle=color;c.fill();
    c.strokeStyle='#FFFFFF66';c.lineWidth=.055*r;c.stroke();
    c.fillStyle='white';
    c.beginPath();
    if(lane){
      const dx=(sync?.65:.42)*r,dy=(sync?.19:.065)*r;
      c.roundRect(x-dx,y-dy,2*dx,2*dy,.065*r);
    }else c.arc(x,y,(sync?.32:.14)*r,0,tau);
    c.strokeStyle='#FFFFFF40';c.lineWidth=.23*r;c.stroke();c.fill();
    if(sync){
      circle(c,x,y,1.21*r,white,.055*r);
      circle(c,x,y,1.34*r,color,.07*r);
    }
  }
  function pour(c,s,n,x,y,col){
    const {target,px,t,reduced,k,vertical}=s;
    const distance=(n.time+n.duration-t)*px;
    const end=vertical?s.hitLine-distance:target+distance;
    const topY=Math.max(-60,end),span=vertical?y-topY:end-x;
    if(vertical?span<=0:span<0){if(vertical)c.globalAlpha=1;return;}
    const h=17*k,step=22*k,flow=reduced?0:t*260*k;
    c.fillStyle=col;
    c.globalAlpha=n.held?.48:.24;
    if(vertical){
      c.fillRect(x-h,topY,h*2,span);
      c.globalAlpha=n.held?.88:.63;
      c.fillRect(x-6*k,topY,12*k,span);
      c.globalAlpha=1;
      c.fillRect(x-h,topY,1.5,span);c.fillRect(x+h-1.5,topY,1.5,span);
      c.fillStyle=white;
      c.fillRect(x-1.1*k,topY,2.2*k,span);
    }else{
      c.fillRect(x,y-h,span,h*2);
      c.globalAlpha=n.held?.88:.63;
      c.fillRect(x,y-6*k,span,12*k);
      c.globalAlpha=1;
      c.fillRect(x,y-h,span,1.5);c.fillRect(x,y+h,span,1.5);
      c.fillStyle=white;
      c.fillRect(x,y-1.1*k,span,2.2*k);
    }
    const limit=vertical?Math.max(topY+11*k,-40):Math.min(end-11*k,s.w);
    if(n.held&&!reduced&&(vertical?limit<y-32*k:limit>x+32*k)){
      if(vertical){
        for(let u=y-step*4+flow%(step*6);u>limit;u-=step*6){
          const top=Math.max(limit,u-step*2),bot=Math.min(y,u);
          if(bot>top){
            c.fillRect(x-h,top,1.5,bot-top);c.fillRect(x+h-1.5,top,1.5,bot-top);
          }
        }
      }else{
        for(let u=x+step*4-flow%(step*6);u<limit;u+=step*6){
          const left=Math.max(x,u),width=Math.min(limit,u+step*2)-left;
          c.fillRect(left,y-h,width,1.5);c.fillRect(left,y+h,width,1.5);
        }
      }
      // A half-beat jet at the outer lip of the key, on the same clock as the beads.
      const p=Math.max(0,t-n.time)*2/s.r.beat%1,side=n.lane?1:-1;
      if(p<.8){
        c.globalAlpha=1-p;
        c.beginPath();
        for(let i=0;i<5;i++){
          const rise=(18+(16+i*7)*p*(.8-p)*6)*k;
          const d=(44+12*i-24*p)*k;
          if(vertical){
            c.moveTo(x+side*rise,y-d);c.lineTo(x+side*rise-side*(4+2*i)*k,y-d-4*k);
          }else{
            c.moveTo(x+d,y+side*rise);c.lineTo(x+d+4*k,y+side*rise-side*(4+2*i)*k);
          }
        }
        c.strokeStyle=white;c.lineWidth=2*k;c.stroke();
        c.globalAlpha=1;
      }
    }
    c.beginPath();
    if(vertical){
      for(let u=y-step+flow%step;u>limit;u-=step){
        if(u>y-10*k)continue;
        c.moveTo(x,u+7*k);c.lineTo(x-4*k,u);c.lineTo(x,u-7*k);c.lineTo(x+4*k,u);
      }
    }else{
      for(let u=x+step-flow%step;u<limit;u+=step){
        if(u<x+10*k)continue;
        c.moveTo(u+7*k,y);c.lineTo(u,y-4*k);c.lineTo(u-7*k,y);c.lineTo(u,y+4*k);
      }
    }
    c.fill();
    if(vertical&&end< -30)return;
    const capX=vertical?x:end,capY=vertical?end:y;
    c.fillStyle='#0E0F12';c.beginPath();c.arc(capX,capY,h,0,tau);c.fill();
    circle(c,capX,capY,h,col,3*k);
    circle(c,capX,capY,6*k,'white',1.5*k);
  }
  function ripple(c,s,f){
    const p=(s.t-f.t)/.34;
    if(s.reduced||p<0||p>=1)return;
    c.save();c.translate((s.hitX??[s.target,s.target])[f.lane],(s.hitY??s.lanes)[f.lane]);c.scale(s.k,.5*s.k);
    const r=52+68*p*(2-p);
    c.globalAlpha=1-p;
    circle(c,0,0,r,s.colors[f.lane],3);
    circle(c,0,0,r-6-18*p,white,1.8);
    c.beginPath();
    for(let i=0;i<8;i++){
      const a=i*tau/8,dx=cos(a),dy=sin(a),tip=r+26-18*p;
      c.moveTo(dx*(r-3),dy*(r-3));c.lineTo(dx*tip,dy*tip);
    }
    c.lineWidth=4;c.strokeStyle=s.colors[f.lane];c.stroke();
    c.lineWidth=1.6;c.strokeStyle=white;c.stroke();
    c.restore();
  }
  function notes(c,s){
    const {r,t,px,target,w,k,colors,vertical}=s;
    if(r.rec)return;
    const hitX=s.hitX??[target,target],hitY=s.hitY??s.lanes,mashY=s.mashY??s.mid;
    const limit=t+(vertical?s.hitLine+60:w+60-target)/px;
    for(let i=r.first;i<r.notes.length;i++){
      const n=r.notes[i];
      if(n.time>limit)break;
      if(n.done||n.held)continue;
      const l=n.lane,col=colors[l],distance=(n.time-t)*px;
      const x=vertical?hitX[l]:target+distance,y=vertical?s.hitLine-distance:hitY[l];
      if(n.hazard){
        const past=t-n.time-.065,alpha=past>0?Math.max(0,1-past/.14):1;
        if(alpha<=.01)continue;
        const shift=past>0&&!s.reduced?(l?1:-1)*30*k*(1-alpha):0;
        const dx=vertical?shift:0,dy=vertical?0:shift;
        const rot=s.reduced?0:t*(l?-5.8:5.8),rad=31*k,ca=cos(rot)*rad,sa=sin(rot)*rad;
        const {sx=1,sy=1}=s;
        c.setTransform(sx*ca,sy*sa,-sx*sa,sy*ca,sx*(x+dx),sy*(y+dy));
        c.globalAlpha=alpha;
        c.fillStyle='#E85D3F';c.fill(gearOuter);
        c.strokeStyle='#FF8A70';c.lineWidth=.065;c.stroke(gearOuter);
        c.beginPath();c.arc(0,0,.46,0,tau);c.fillStyle='#16080B';c.fill();
        c.strokeStyle='#FF5533';c.lineWidth=.06;c.stroke();
        c.strokeStyle=white;c.lineWidth=.12;c.lineCap='round';c.stroke(gearCross);
        c.setTransform(sx,0,0,sy,0,0);c.globalAlpha=1;c.lineCap='butt';
        continue;
      }
      const dialDistance=s.mash&&Math.abs(vertical?y-mashY:x-w/2);
      if(n.chord&&!l&&!r.notes[i+1]?.done){
        // The next SYNC can cross the counter before MASH has finished.
        c.fillStyle=s.mash&&dialDistance<(vertical?70:56)*k?'#FFFFFF40':white;
        if(vertical)c.fillRect(hitX[0],y-.75,hitX[1]-hitX[0],1.5);
        else c.fillRect(x-.75,hitY[0],1.5,hitY[1]-hitY[0]);
      }
      if(n.duration)pour(c,s,n,x,y,col);
      glyph(c,x,y,l,31*k,col,n.chord,s.mash&&dialDistance<(vertical?210:245)*k);
    }
  }
  function mash(c,s,m,burst){
    const {w,k,mid,colors,t,reduced}=s;
    const age=m?t-m.last:t-burst.t;
    if(burst&&(reduced||age<0||age>=.34))return;
    c.save();c.translate(w/2,s.mashY??mid);c.scale(k,k);
    if(burst){
      const p=age/.34,hits=Math.min(26,burst.hits);
      c.globalAlpha=1-p;
      if(!hits)circle(c,0,0,177-42*p,'#61646D',1);
      else{
        const count=12+2*Math.ceil(hits/2),step=tau/count,r=134+(52+1.6*hits)*p*(2-p);
        circle(c,0,0,r-12*p,white,2);
        for(let l=0;l<2;l++){
          c.beginPath();
          for(let i=l;i<count;i+=2){
            const a=i*step,rad=r+6*(i%3);
            c.moveTo(cos(a)*rad,sin(a)*rad);c.arc(0,0,rad,a,a+step*(.84-.51*p));
          }
          c.strokeStyle=colors[l];c.lineWidth=8-5*p;c.stroke();
        }
        c.beginPath();
        for(let i=0;i<count;i++){
          const a=i*step,dx=cos(a),dy=sin(a),tip=r+(i%3?26:60)*(1-p);
          c.moveTo(dx*(r-22),dy*(r-22));c.lineTo(dx*tip,dy*tip);
        }
        c.strokeStyle=white;c.lineWidth=2.4;c.stroke();
      }
      c.restore();return;
    }
    const phase=Math.max(0,Math.min(1,(t-m.time)/m.duration));
    const hit=!reduced&&age>=0?Math.max(0,1-age/.19):0;
    c.fillStyle='#0E0F12';c.beginPath();c.arc(0,0,178,0,tau);c.fill();
    circle(c,0,0,135,'#303238',4);
    if(phase>0)circle(c,0,0,135,white,4,-tau/4,tau*(phase-.25));
    c.save();
    if(hit){
      const kick=1+.016*hit*Math.cos(age*90);
      c.scale(kick,kick);c.rotate((m.lane?1:-1)*.03*hit*Math.sin(age*78));
      c.globalAlpha=hit;
      for(let i=0;i<6;i++){
        const a=i*tau/6+(m.lane?1:-1)*age*6,rad=181+14*(1-hit);
        circle(c,0,0,rad,colors[m.lane],3+4*hit,a,a+.74);
        circle(c,0,0,rad,white,1.7,a,a+.43);
      }
      c.globalAlpha=1;
    }
    circle(c,0,0,177,'#46484E',1);
    for(let j=0;j<60;j++){
      const major=j%5===0;
      c.fillStyle=j<phase*60?white:major?'#9C9FA6':'#4e5159';
      c.fillRect(-1,-167,major?2.7:1.4,major?20:8);
      if(major&&hit){
        c.fillStyle=colors[m.lane];
        c.fillRect(-1,-185,2,-hit*(j%3?13:22));
      }
      c.rotate(tau/60);
    }
    c.restore();
    if(!reduced)circle(c,0,0,117,'#24262D',6);
    // Keep all labels between the two note corridors, even on incoming double holds.
    c.textAlign='center';c.fillStyle=white;
    c.font='bold 17px Arial';c.fillText('M A S H',0,-46);
    c.font='600 88px Arial';c.fillText(m.hits,0,30);
    c.font='bold 19px Arial';c.fillText('·',0,55);
    for(let l=0;l<2;l++){
      const x=l?32:-32;
      if(m.lane!==l){
        c.fillStyle=colors[l];c.beginPath();c.arc(x,49,7,0,tau);c.fill();
        c.fillRect(x-10,61,20,2);
      }else circle(c,x,49,7,colors[l],1.8);
      // Accepted hits alternate. Each half charges from six o'clock towards twelve.
      const count=Math.floor((m.hits+(m.lane===l?1:0))/2);
      if(count&&!reduced){
        const a=tau/4+(l?-.025:.025),span=Math.min(13,count)*(tau/2-.05)/13;
        circle(c,0,0,117,colors[l],6+(m.lane===l?3*hit:0),l?a-span:a,l?a:a+span);
      }
    }
    c.restore();
  }
  globalThis.Targets={notes,mash,circle,pour,ripple,glow};
  if(typeof window!=='undefined')window.Targets=globalThis.Targets;
})();
