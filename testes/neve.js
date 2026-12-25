// Pico Gelado com o dedo: os toques passam por controles.js como num celular
const jogar = (reacao, semente) => {
  const onde={};
  // toques de verdade: passam por controles.js
  const toque=(tipo,x,y)=>{const e=new Event(tipo,{bubbles:true,cancelable:true});Object.defineProperty(e,'changedTouches',{value:[{clientX:x,clientY:y}]});canvas.dispatchEvent(e)};
  { const rn=window.semente(semente),g=()=>rn()+rn()+rn()-1.5;
   recomecar(semente); let mortes=0,dano=0,vA=3,hist=[],on=false,x0=195,fx=195,fy=600,y0=600,ges=null,q=0,alvoU=0,ok=0,pior=0;
   for(;q<60*60*8;q++){ V+=1000/60;
    const v=Math.max(gameSpeed,.1), frente=sel.obs.filter(o=>o.d-mu.dist>-.6&&(o.d-mu.dist)/v<110), P=frente.filter(o=>o.t==='p'); let u=null;
    if(P.length){const d=P[0].d,L=P.filter(o=>Math.abs(o.d-d)<.1);let bs=1e9;for(let k=-5.4;k<=5.4;k+=.3){const n=Math.min(...L.map(o=>Math.abs(o.l-k)-o.r));const c=(n<.9?50:0)+Math.abs(k-sel.x);if(c<bs){bs=c;u=k}}}
    hist.push({u,x:sel.x}); const h=hist[Math.max(0,hist.length-1-Math.round(reacao*60))];
    // gestos verticais, antecipados com erro de tempo
    for(const o of frente){const z=(o.d-mu.dist)/v;if(o.t==='p'||o.fez)continue;if(o.j===undefined)o.j=g()*7; if(o.t==='t'&&z<24+o.j||o.t==='g'&&z<34+o.j){o.fez=1;ges={t:o.t,k:0};}}
    if(ges){ const k=ges.k++;
     { if(!on){x0=fx=195;y0=fy=600;toque('touchstart',fx,fy);on=true;window.u0=sel.x} const sg=ges.t==='t'?-1:1; if(k<6)fy+=sg*14; else if(ges.t==='t'?k<14:k>=22&&k<30)fy-=sg*84/8; toque('touchmove',fx,fy); if(k>=30||ges.t==='t'&&k>=14)ges=null; }
    }
    {
     if(h.u!==null){ if(!on){x0=fx=195;y0=fy=600;toque('touchstart',fx,fy);on=true;window.u0=sel.x}
      const quer=x0-(h.u-window.u0)/(12/(390*.62)); if(Math.abs(quer-fx)>5){fx+=Math.max(-16,Math.min(16,quer+g()*6-fx));toque('touchmove',fx,fy);} }
    }
    const antes=sel.obs.filter(o=>o.bateu).length; tick(); if(q%900===0)render(); const bt=sel.obs.filter(o=>o.bateu);
    if(mu.vidas<vA){dano++;const o=bt.sort((a,b)=>b.d-a.d)[0];if(o)onde[o.t]=(onde[o.t]||0)+1;} vA=mu.vidas;
    if(mu.venceu){ok=1;break} if(gameOver&&deathTimer<=0){mortes++;if(mortes>12)break;mundo.reiniciar();hist=[];vA=3;ges=null;if(on){toque('touchend',fx,fy);on=false}}
   }
   if(on)toque('touchend',fx,fy); return { ok, mortes, s: q / 60, extra: 'dano ' + JSON.stringify(onde) }; }
};
require('./comum').fase('neve', {}, jogar, [0.15, 0.3, 0.35, 0.45, 0.6].map(re => [`reação ${re} s`, re, {}, 8, { mortes: re < 0.6 ? 0 : 1 }]));
