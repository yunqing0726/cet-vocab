/* V68 local calibration + binary FSRS-6 scheduling. No network or persistent writes.
   HLR-style comparator: log-linear half-life with correct/incorrect counts, based on
   Settles & Meeder 2016 (https://github.com/duolingo/halflife-regression).
   Independent implementation with a small regularized grid, not their trained weights.
   Existing FSRS-6 formulas are provided by memory_eval.js, pinned upstream v5.4.2. */
(function(root,factory){if(typeof module==='object'&&module.exports)module.exports=factory(require('./memory_eval.js'));else root.CET_V68_MODEL=factory(root.CET_MEMORY_EVAL);})(typeof globalThis!=='undefined'?globalThis:this,function(F){
'use strict';
const DAY=86400000,MODES=['read','recognition','listen','spell','dictation','context','senseContext','senseSelf'];
const clamp=(v,lo,hi)=>Math.max(lo,Math.min(hi,v)),sig=x=>1/(1+Math.exp(-clamp(x,-20,20)));
function clean(events,now){const groups=new Map();
 for(const [id,e] of Object.entries(events||{})){if(!e||e.deleted||/^quiz:[^:]+:(?:retest|final):/.test(id)||!MODES.includes(e.mode)||typeof e.word!=='string'||!e.word||typeof e.ok!=='boolean'||!Number.isFinite(e.at)||e.at<0||e.at>now)continue;const k=JSON.stringify([e.mode,e.word,e.at]),g=groups.get(k);if(!g)groups.set(k,{e,conflict:false});else if(g.e.ok!==e.ok)g.conflict=true;}
 return [...groups.values()].filter(g=>!g.conflict).map(g=>g.e).sort((a,b)=>a.at-b.at||a.mode.localeCompare(b.mode)||a.word.localeCompare(b.word));
}
function stats(rows,pred){let loss=0,brier=0,n=0;for(const r of rows){const y=+r.ok,p=clamp(pred(r),1e-6,1-1e-6);if(!Number.isFinite(p))throw Error('Nonfinite probability');loss-=y*Math.log(p)+(1-y)*Math.log(1-p);brier+=(p-y)**2;n++;}return {n,loss:n?loss/n:null,brier:n?brier/n:null};}
function partition(rows){if(rows.length<200)return null;const cut1=rows[Math.floor(rows.length*.6)].at,cut2=rows[Math.floor(rows.length*.8)].at;let train=rows.filter(r=>r.at<cut1).slice(-3000),validation=rows.filter(r=>r.at>=cut1&&r.at<cut2).slice(-1000),test=rows.filter(r=>r.at>=cut2).slice(-1000);const enough=(a,n,k)=>a.length>=n&&new Set(a.map(r=>r.word)).size>=k&&a.some(r=>r.ok)&&a.some(r=>!r.ok);if(!enough(train,100,20)||!enough(validation,40,10)||test.length<40||new Set(test.map(r=>r.word)).size<10)return null;return {train,validation,test};}
function hlrP(r,w){const h=clamp(2**(w[0]+w[1]*Math.log2(1+r.good)+w[2]*Math.log2(1+r.bad)),.01,36500);return 2**(-r.elapsed/h);}
function scaledRetrieval(r,scale){return F.retrieval(clamp(r.stability*scale,.001,36500),r.elapsed);}
function fitMemory(rows){const part=partition(rows);if(!part)return {scale:1,ready:false,n:rows.length};const {train,validation,test}=part;let best={loss:Infinity,w:null};
 for(const a of [-1,0,1,2,3,4])for(const b of [.25,.75,1.25,1.75])for(const c of [-1.5,-.75,-.25]){const w=[a,b,c],loss=stats(train,r=>hlrP(r,w)).loss+.001*(a*a+b*b+c*c);if(loss<best.loss)best={loss,w};}
 let candidate=1,loss=Infinity;for(const sc of [.5,.75,1,1.25,1.5,2]){const z=stats(train,r=>scaledRetrieval(r,sc)).loss+.004*Math.log(sc)**2;if(z<loss){loss=z;candidate=sc;}}
 const baseline=stats(validation,r=>F.retrieval(r.stability,r.elapsed)),scaled=stats(validation,r=>scaledRetrieval(r,candidate)),old=stats(validation,r=>r.oldP),hlr=stats(validation,r=>hlrP(r,best.w));
 const scale=scaled.loss+.005<baseline.loss&&scaled.brier<=baseline.brier?candidate:1;
 return {n:rows.length,ready:true,train:train.length,validation:validation.length,test:test.length,scale,candidate,baseline,scaled,hlr,old,weights:best.w,final:{baseline:stats(test,r=>F.retrieval(r.stability,r.elapsed)),active:stats(test,r=>scaledRetrieval(r,scale)),hlr:stats(test,r=>hlrP(r,best.w)),old:stats(test,r=>r.oldP)}};
}
function fitIRT(rows){const part=partition(rows);if(!part)return {ready:false,n:rows.length};const {train,validation,test}=part;let old=null,best=null;
 // Estimate theta for fixed log-rank difficulty. Never treat repeat answers as item calibrations.
 for(const sc of [.3,.4,.55,.75,1,1.3])for(let k=0;k<=50;k++){const theta=-.5+k*.114,p=stats(train,r=>sig((theta-r.b)/sc)),loss=p.loss+.008*Math.log(sc/.55)**2;if(sc===.55&&(!old||loss<old.loss))old={theta,sc,loss};if(!best||loss<best.loss)best={theta,sc,loss};}
 const b=stats(validation,r=>sig((old.theta-r.b)/old.sc)),c=stats(validation,r=>sig((best.theta-r.b)/best.sc)),accepted=c.loss+.005<b.loss&&c.brier<=b.brier,active=accepted?best:old;return {ready:true,n:rows.length,train:train.length,validation:validation.length,test:test.length,accepted,baseline:b,candidate:c,theta:best.theta,scale:best.sc,final:{baseline:stats(test,r=>sig((old.theta-r.b)/old.sc)),active:stats(test,r=>sig((active.theta-r.b)/active.sc))}};}
function replay(events,now=Date.now(),difficulty){if(!F)throw Error('FSRS core unavailable');const states=Object.fromEntries(MODES.map(m=>[m,Object.create(null)])),samples=Object.fromEntries(MODES.map(m=>[m,[]])),irtRows=[],seen=new Set();
 const rows=clean(events,now);for(const e of rows){let x=states[e.mode][e.word],elapsed=0;
  if(x){elapsed=Math.floor((e.at-x.last)/DAY);if(elapsed>=1)samples[e.mode].push({word:e.word,at:e.at,ok:e.ok,elapsed,stability:x.memory.stability,good:x.good,bad:x.bad,oldP:F.oldScore(x.legacy,e.at)});}
  else x=states[e.mode][e.word]={memory:null,last:0,good:0,bad:0,legacy:{n:0,ok:0,streak:0,stage:0,last:0,due:0,interval:0}};
  if(e.mode==='read'&&!seen.has(e.word)){seen.add(e.word);const b=typeof difficulty==='function'?difficulty(e.word):null;if(typeof b==='number'&&Number.isFinite(b))irtRows.push({word:e.word,at:e.at,ok:e.ok,b});}
  x.memory=F.step(x.memory,elapsed,e.ok);x.last=e.at;x.lastOk=e.ok;if(e.ok)x.good++;else x.bad++;
  const l=x.legacy;l.n++;if(e.ok){l.ok++;l.streak++;if(l.interval===0||e.at>=l.due){l.stage=Math.min(7,l.stage+1);l.interval=[1,3,7,14,30,60,120][l.stage-1]*DAY;l.due=e.at+l.interval;}}else{l.streak=0;l.stage=0;l.interval=600000;l.due=e.at+l.interval;}l.last=e.at;
 }
 const calibration={};for(const m of MODES){calibration[m]=fitMemory(samples[m]);const scale=calibration[m].scale;
  for(const x of Object.values(states[m])){x.stability=clamp(x.memory.stability*scale,.001,36500);x.interval=x.lastOk?Math.min(120,F.interval(x.stability,.9))*DAY:600000;x.due=x.last+x.interval;}
 }
 return {states,calibration,irt:fitIRT(irtRows),events:rows.length};
}
function prior(word,level,data){let k=String(word||'').toLowerCase();if(!data||!data.levels||['question','passage','section','answer','sheet','direction','letter','choice','minute','blank'].includes(k))return 0;
 let max=0;for(const lv of String(level)==='both'?['4','6']:[String(level)]){const t=data.levels[lv],r=t&&Object.prototype.hasOwnProperty.call(t,k)&&t[k];if(!r)continue;const d=lv==='4'?31:35;max=Math.max(max,.12*Math.min(1,Math.log1p(r[0])/Math.log(101))+.12*Math.min(1,r[1]/d));}return max;}
function referenceRows(word,level,data){const k=String(word||'').toLowerCase();return (String(level)==='both'?['4','6']:[String(level)]).map(lv=>{const t=data&&data.levels&&data.levels[lv],r=t&&Object.prototype.hasOwnProperty.call(t,k)&&t[k];return r?{level:lv,tf:r[0],df:r[1]}:null;}).filter(Boolean);}

// The two recognition streams are distinct; neither can suppress an overdue other stream.
function reviewEvidence(ix,key,type,now){
 const read=ix.read&&ix.read[key],rec=ix.recognition&&ix.recognition[key],spell=ix.spell&&ix.spell[key];
 const list=(type==='spell'?[spell]:[read,rec]).filter(x=>x&&x.n>0);
 const due=list.filter(r=>r.due<=now).sort((a,b)=>a.due-b.due);
 const last=list.slice().sort((a,b)=>b.last-a.last)[0]||null;
 let p=null;
 if(list.length){const estimates=list.map(r=>{
  const empirical=(r.ok+1)/(r.n+2);
  // A lapse is not mastery. Preserve observed evidence, even immediately after feedback.
  const memory=r.fsrs6&&F&&Number.isFinite(r.stability)&&r.stability>=.001?F.retrieval(r.stability,Math.max(0,now-r.last)/DAY):empirical;
  return r.streak===0?Math.min(.45,empirical):.55*empirical+.45*memory;
 });p=Math.min(...estimates);}
 return {due:due.length>0,record:due[0]||last,p,last,overdue:due.length?Math.max(0,(now-due[0].due)/DAY):0};
}
function diverseQueue(rows,limit,cap=2){
 const out=[],counts=new Map(),chosen=new Set();
 for(const row of rows){const k=row.word;if((counts.get(k)||0)>=cap)continue;out.push(row.item);chosen.add(row);counts.set(k,(counts.get(k)||0)+1);if(out.length>=limit)return out;}
 for(const row of rows){if(!chosen.has(row))out.push(row.item);if(out.length>=limit)break;}
 return out;
}
function dueRoute(counts){
 const order=['listen','dictation','read','recognition','spell','senseContext'];
 return order.filter(k=>counts[k]&&counts[k].n>0).sort((a,b)=>counts[a].oldest-counts[b].oldest||counts[b].n-counts[a].n||order.indexOf(a)-order.indexOf(b))[0]||null;
}

return {reviewEvidence,diverseQueue,dueRoute,clean,stats,partition,hlrP,fitMemory,fitIRT,replay,prior,referenceRows,sig};
});