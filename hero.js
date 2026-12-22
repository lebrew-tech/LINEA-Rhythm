'use strict';
(() => {
  const flow=document.getElementById('flow'),c=flow.getContext('2d');
  const keys=[document.getElementById('key0'),document.getElementById('key1')];
  const strikes=[-Infinity,-Infinity];
  function strike(i,t){strikes[i]=t;}
  function draw(ctx,{w,beat,reduced,colors}){
    const width=Math.round(flow.clientWidth*devicePixelRatio),height=Math.round(flow.clientHeight*devicePixelRatio);
    if(!width||!height)return;
    if(flow.width!==width||flow.height!==height){flow.width=width;flow.height=height;}
    c.clearRect(0,0,width,height);
    c.fillStyle='#fff';
    const step=width/25,head=(beat/4%1+1)%1;
    for(let j=0;j<25;j++){
      const a=Math.max(0,1-Math.abs(j-24*head)/4);
      const len=step*.54+height*.64*a*a;
      c.beginPath();c.roundRect(step*(j+.23),(height-len)/2,step*.54,len,step*.27);c.fill();
    }
    if(reduced)return;
    for(let i=0;i<2;i++){
      const u=(performance.now()/1000-strikes[i])/.44;
      if(u<0||u>1)continue;
      const box=keys[i].getBoundingClientRect(),scale=900/innerHeight;
      const x=(box.left+box.width/2)*scale,y=(box.top+box.height/2)*scale;
      ctx.save();
      ctx.fillStyle=ctx.strokeStyle=colors[i];
      ctx.globalAlpha=.067*(1-u)**4;
      ctx.fillRect(0,0,w,900);
      ctx.globalAlpha=.67*(1-u)**2;
      ctx.beginPath();ctx.arc(x,y,box.width*scale*.48+w*u*.88,0,Math.PI*2);ctx.stroke();
      ctx.fillRect(0,y,w,1.5);
      ctx.restore();
    }
  }
  window.LineaHero={draw,strike};
})();
