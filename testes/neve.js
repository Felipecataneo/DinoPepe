// Pico Gelado com o dedo: os toques passam por controles.js como num celular
const jogar = (reacao, semente, o = {}) => {
  const onde={}, pct=[], H=o.humano;
  // toques de verdade: passam por controles.js
  const toque=(tipo,x,y)=>{const e=new Event(tipo,{bubbles:true,cancelable:true});Object.defineProperty(e,'changedTouches',{value:[{clientX:x,clientY:y}]});canvas.dispatchEvent(e)};
  // corpo: a leitura da câmera chega ~0,15 s depois e suavizada, como em corpoLer
  const camera=()=>{if(o.corpo)Object.assign(cp,{usa:true,ligado:true,pronto:true,base:{},espera:'',perdido:false,visto:V+1e9,dir:0,agacha:false,pulo:0})};
  { const rn=window.semente(semente),g=()=>rn()+rn()+rn()-1.5;
   mu.dificil=!!o.dificil; recomecar(semente); camera(); let mortes=0,vA=mu.vidas,hist=[],on=false,x0=195,fx=195,fy=600,y0=600,ges=null,q=0,ok=0,at=Math.round(reacao*60),linha=0,u=null;
   const solta=()=>{if(on){toque('touchend',fx,fy);on=false}};
   for(;q<60*60*8;q++){ V+=1000/60;
    const v=Math.max(gameSpeed,.1), frente=sel.obs.filter(o=>o.d-mu.dist>-.6&&(o.d-mu.dist)/v<110), P=frente.filter(o=>o.t==='p');
    if(!P.length)u=null; else {const d=P[0].d,L=P.filter(o=>Math.abs(o.d-d)<.1);if(!o.dificil||d!==linha){linha=d;if(H)at=Math.round(reacao*60*(.75+rn()*.9));let bs=1e9;for(let k=-5.4;k<=5.4;k+=o.dificil?.1:.3){const n=Math.min(...L.map(o=>Math.abs(o.l-k)-o.r));const c=(n<.9?50:0)+(o.dificil?-Math.min(n,1.2)*4:0)+Math.abs(k-sel.x);if(c<bs){bs=c;u=k}}if(H)u+=g()*.5}}
    hist.push({u,x:sel.x}); const h=hist[Math.max(0,hist.length-1-at)];
    // gestos verticais, antecipados com erro de tempo
    for(const k of frente){const z=(k.d-mu.dist)/v;if(k.t==='p'||k.fez)continue;if(k.j===undefined)k.j=g()*(H?11:7); if(k.t==='t'&&z<24+k.j||k.t==='g'&&z<34+k.j){k.fez=1;ges={t:k.t,k:0};}}
    if(o.corpo){
     if(ges){const k=ges.k++;if(ges.t==='t'){if(k===6){cp.pulo=V;ges=null}}else{cp.agacha=k>=6&&k<46;if(k>46)ges=null}}
     const c=hist[Math.max(0,hist.length-1-at-9)]; if(c.u!==null&&!gameOver)cp.dir+=(Math.max(-1,Math.min(1,-c.u/5.8))+g()*.06-cp.dir)*.3;
    } else {
    if(ges){ const k=ges.k++;
     { if(!on){x0=fx=195;y0=fy=600;toque('touchstart',fx,fy);on=true;window.u0=sel.x} const sg=ges.t==='t'?-1:1; if(k<6)fy+=sg*14; else if(ges.t==='t'?k<14:k>=22&&k<30)fy-=sg*84/8; toque('touchmove',fx,fy); if(k>=30||ges.t==='t'&&k>=14)ges=null; }
    }
     if(h.u!==null){ if(!on){x0=fx=195;y0=fy=600;toque('touchstart',fx,fy);on=true;window.u0=sel.x}
      const quer=x0+((ne.dedo?ne.dedo.x0:window.u0)-h.u)/neveEscala(); if(Math.abs(quer-fx)>5){fx+=Math.max(-16,Math.min(16,quer+g()*6-fx));toque('touchmove',fx,fy);} }
    }
    tick(); if(q%900===0)render();
    if(mu.vidas<vA){const b=sel.obs.filter(o=>o.bateu).sort((a,b)=>b.d-a.d)[0];if(b)onde[b.t]=(onde[b.t]||0)+1;} vA=mu.vidas;
    if(mu.venceu){ok=1;break} if(gameOver&&deathTimer<=0){mortes++;pct.push(mundo.progresso());if(mortes>(o.max??12))break;mundo.reiniciar();camera();hist=[];linha=0;u=null;vA=mu.vidas;ges=null;solta()}
   }
   solta(); cp.usa=cp.ligado=false; return { ok, mortes, s: q / 60, extra: 'dano ' + JSON.stringify(onde)+(pct.length?', caiu em '+pct.join('% ')+'%':'') }; }
};
const casos = [0.15, 0.3, 0.35, 0.45, 0.6].map(re => [`reação ${re} s`, re, {}, 8, { mortes: re < 0.6 ? 0 : 1 }]);
casos.push(['difícil, reação 0.1 s', 0.1, { dificil: 1 }, 8, { mortes: 0 }], ['difícil, reação 0.25 s', 0.25, { dificil: 1 }, 8, { mortes: 0 }], ['difícil com o corpo, reação 0.25 s', 0.25, { dificil: 1, corpo: 1 }, 8, { mortes: 0 }]);
for (const re of [0.2, 0.3, 0.4, 0.5]) casos.push([`difícil, humano ${re} s`, re, { dificil: 1, humano: 1, max: 0 }, 12, { vitorias: 0, mortes: 1 }]);
casos.push(['difícil com o corpo, humano 0.3 s', 0.3, { dificil: 1, humano: 1, corpo: 1, max: 0 }, 12, { vitorias: 0, mortes: 1 }]);
require('./comum').fase('neve', {}, jogar, casos);
