/* Centro de Visitantes com a câmera: os pontos do corpo são de mentira (ombros, quadris e
   joelhos com tremor), e passam por corpo.js como se viessem do detector.
   obedece: só pula quando o jogo manda. some: sai da imagem ao agachar. teimoso: nunca se esconde.
   quadro e atraso (ms): câmera lenta. */
const jogar = (reacao, semente, o = {}) => {
   const rn=window.semente(semente), g=()=>rn()+rn()+rn()-1.5;
   Object.assign(cp,{ligado:true,pronto:true,usa:true}); ct.ajuda=0; recomecar(semente);
   let bx=0,by=0,bvx=0,bvy=0,tx=0,tc=0,pul=-1,fila=[],cam=[],mortes=0,q=0,prox=0,ult=null,dano={},vAnt=3,sumido=0,ckm=[],espera=0,hist=[],lanes=0; const jit=new Map();
   for(;q<60*60*9;q++){
    V+=1000/60;
    // decisão (vista com o atraso de reação)
    let d={x:null,c:0,j:0};
    if(!cp.espera&&!ne.espera&&!gameOver){
     {
      const coz=mu.trecho===1, v=Math.max(gameSpeed,0.05), cur=Math.round(-tx), ruim=[0,0,0]; let c=0,j=0;
      if(coz){ for(const r of ct.raps){ if(r.est==='ronda'&&r.z>-1.5&&r.z<17){ruim[Math.round(r.x/faixa3)+1]+=9; if(r.z<13)c=1;} if(r.est==='mira'||r.est==='carga'&&r.z<4)ruim[r.l+1]+=9; } for(const k of sel.obs)if(k.t==='k'&&k.d-mu.dist>0&&k.d-mu.dist<5)ruim[k.l+1]+=2; if(o.teimoso)c=0; }
      else { const f=sel.obs.filter(k=>k.d-mu.dist>-0.5&&k.d-mu.dist<v*95).sort((a,b)=>a.d-b.d)[0];
       if(f)for(const k of sel.obs)if(Math.abs(k.d-f.d)<0.1){const z=(k.d-mu.dist)/v;if(!jit.has(k))jit.set(k,g()*(o.tremor||6));const e=jit.get(k); if(k.t==='p')ruim[k.l+1]+=5; if(k.t==='g'&&k.avisou)c=1; if(k.t==='t'&&(o.obedece?k.avisou&&(k.ta=k.ta||q)&&q-k.ta>=reacao*60:z<27+e)&&z>0&&!k.fez){k.fez=1;j=1;}}
       for(const r of ct.raps)if(r.est==='lado'&&r.t>12||r.est==='bote')for(const l of r.alvo)ruim[l+1]+=9; }
      let m=cur; for(const l of [cur,0,1,-1])if(ruim[l+1]<ruim[m+1])m=l; if(!ruim[1]&&!coz)m=0; if(coz&&ruim[cur+1]===0)m=cur;
      d={x:-m,c,j};
     }
    }
    hist.push(d); const at=Math.round((reacao)*60), e=hist[Math.max(0,hist.length-1-at)]; if(e.x!==null){tx=e.x;tc=e.c;} else {tx=0;tc=0}
    // pulo é antecipado pelo ritmo, então não sofre a reação inteira
    if(d.j&&pul<0)pul=0;
    // corpo: mola (~0,35 s para chegar)
    const amp=o.amp||0.6; bvx+=((tx*amp-bx)*0.05-bvx*0.4); bx+=bvx; bvy+=((tc*1.0-by)*0.05-bvy*0.4); by+=bvy;
    let alt=0; if(pul>=0){pul++; alt=pul<8?-0.18*Math.sin(pul/8*Math.PI):0.6*Math.sin((pul-8)/27*Math.PI); if(pul>=35)pul=-1;}
    if(V>=prox){ prox=V+(o.quadro||36); const s=0.15,n=()=>g()*0.004, X=0.375+(bx+(by>.3?Math.sin(q*.05)*(o.balanco||0.08):0))*s, Y=0.45+(by-alt)*s, a=0.75, pt=(x,y,k)=>[1-(x+n())/a,y+n(),k];
     const fora=o.some&&by>0.6; cam.push({t:V,ate:V+(o.atraso||80),pts:fora?null:[pt(X,Y-.13,.99),pt(X+s/2,Y,.99),pt(X-s/2,Y,.99),pt(X+.1,Y+.2,.9),pt(X-.1,Y+.2,.9),pt(X+.05,Y+.3,.9),pt(X-.05,Y+.3,.9)]}); }
    while(cam.length&&cam[0].ate<=V){const m=cam.shift();corpoLer(m.pts,0.75,m.t);}
    const f0=sel.faixa; tick(); if(q%900===0)render(); if(sel.faixa!==f0)lanes++; if(cp.perdido||ne.perdido)sumido++;
    if(mu.vidas<vAnt){const k='T'+(mu.trecho+1);dano[k]=(dano[k]||0)+1;} vAnt=mu.vidas;
    if(mu.venceu)return{ok:1,s:Math.round(q/60),mortes,dano,sumido,lanes,extra:'dano '+JSON.stringify(dano)};
    if(gameOver&&deathTimer<=0){mortes++;ckm.push(mu.ck+1);if(mortes>14)break;mundo.reiniciar();hist=[];tx=tc=0;vAnt=3;}
   }
   return{ok:0,s:0,extra:'parou no trecho '+mu.trecho,mortes,ckm,dano,trecho:mu.trecho,dist:mu.dist,espera:cp.espera,perdido:cp.perdido,dica:cp.dica,sumido};
};
const lenta = { quadro: 66, atraso: 160 }, casos = [];
for (const re of [0.15, 0.3, 0.45, 0.6]) casos.push([`no ritmo, reação ${re} s`, re, {}, 4, { mortes: 1 }]);
for (const re of [0.1, 0.3, 0.45, 0.6]) casos.push([`obedece, reação ${re} s`, re, { obedece: 1 }, 4, { mortes: 0 }]);
for (const re of [0.1, 0.3]) casos.push([`obedece, câmera lenta, reação ${re} s`, re, { obedece: 1, ...lenta }, 4, { mortes: 1 }]);
casos.push(['câmera lenta', 0.3, lenta, 4, { mortes: 1 }], ['sai da imagem ao agachar', 0.3, { some: 1 }, 4, { mortes: 1 }], ['balança agachado', 0.3, { balanco: 0.2 }, 4, { mortes: 1 }], ['nunca se esconde', 0.3, { teimoso: 1 }, 4, { mortes: 5 }]);
require('./comum').fase('centro', { corpo: true }, jogar, casos);
