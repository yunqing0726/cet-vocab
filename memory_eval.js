/* FSRS-6 memory-state equations adapted from ts-fsrs v5.4.2:
 * https://github.com/open-spaced-repetition/ts-fsrs/blob/v5.4.2/packages/fsrs/src/algorithm.ts
 * Copyright (c) 2026 Open Spaced Repetition. MIT; see licenses/ts-fsrs-MIT.txt.
 * This is a shadow evaluator, not the complete upstream scheduler.
 */
(function(root,factory){if(typeof module==='object'&&module.exports)module.exports=factory();else root.CET_MEMORY_EVAL=factory();})(typeof globalThis!=='undefined'?globalThis:this,function(){
'use strict';
const DAY=86400000,MIN=60000,W=Object.freeze([0.212,1.2931,2.3065,8.2956,6.4133,0.8334,3.0194,0.001,1.8722,0.1666,0.796,1.4835,0.0614,0.2629,1.6483,0.6014,1.8729,0.5425,0.0912,0.0658,0.1542]),DECAY=-W[20],S_MIN=.001,S_MAX=36500;
const round=x=>Math.round(x*1e8)/1e8,clamp=(x,lo,hi)=>Math.min(Math.max(x,lo),hi);
const FACTOR=round(Math.exp(Math.pow(DECAY,-1)*Math.log(.9))-1);
const MODES=['read','recognition','listen','spell','dictation','context','senseContext','senseSelf'];
function retrieval(s,t){if(!Number.isFinite(s)||s<S_MIN||!Number.isFinite(t)||t<0)throw Error('Invalid stability or elapsed days');return round(Math.pow(1+FACTOR*t/s,DECAY));}
function initD(g){return round(W[4]-Math.exp((g-1)*W[5])+1);}
function step(state,t,known){
 if(!Number.isInteger(t)||t<0||typeof known!=='boolean')throw Error('Invalid review');
 const g=known?3:1;
 if(!state)return {difficulty:clamp(initD(g),1,10),stability:Math.max(W[g-1],.1)};
 const d=state.difficulty,s=state.stability;
 if(!Number.isFinite(d)||d<1||d>10||!Number.isFinite(s)||s<S_MIN||s>S_MAX)throw Error('Invalid memory state');
 const r=retrieval(s,t);let ns;
 if(t===0){const sinc=Math.pow(s,-W[19])*Math.exp(W[17]*(g-3+W[18]));ns=round(clamp(s*(g>=2?Math.max(sinc,1):sinc),S_MIN,S_MAX));}
 else if(g===1){const fail=round(clamp(W[11]*Math.pow(d,-W[12])*(Math.pow(s+1,W[13])-1)*Math.exp((1-r)*W[14]),S_MIN,S_MAX));ns=clamp(round(s/Math.exp(W[17]*W[18])),S_MIN,fail);}
 else ns=round(clamp(s*(1+Math.exp(W[8])*(11-d)*Math.pow(s,-W[9])*(Math.exp((1-r)*W[10])-1)),S_MIN,S_MAX));
 const nd=clamp(round(W[7]*initD(4)+(1-W[7])*(d+round(-W[6]*(g-3)*(10-d)/9))),1,10);
 return {difficulty:nd,stability:ns};
}
function interval(s,target=.9){if(!Number.isFinite(target)||target<=0||target>=1||!Number.isFinite(s)||s<S_MIN)throw Error('Invalid interval input');return Math.min(S_MAX,Math.max(1,Math.round(s*round((Math.pow(target,1/DECAY)-1)/FACTOR))));}
// Identical legacy skillScore proxy and buildSkills update, not a calibrated probability.
function oldScore(x,now){const evidence=.7*(x.ok+1)/(x.n+2)+.3*Math.min(1,x.streak/3);return Math.max(0,Math.min(100,Math.round(100*evidence*Math.pow(.9,Math.max(0,now-x.last)/DAY/Math.max(1,x.interval/DAY)))))/100;}
function oldUpdate(x,e){x.n++;if(e.ok){x.ok++;x.streak++;if(x.interval===0||e.at>=x.due){x.stage=Math.min(7,x.stage+1);x.interval=[1,3,7,14,30,60,120][x.stage-1]*DAY;x.due=e.at+x.interval;}}else{x.streak=0;x.stage=0;x.interval=10*MIN;x.due=e.at+x.interval;}x.last=e.at;}
function accumulator(){return {n:0,brier:0,loss:0,sumP:0,sumY:0,bins:Array.from({length:10},()=>({n:0,p:0,y:0}))};}
function observe(m,p,y){p=clamp(p,0,1);const q=clamp(p,1e-6,1-1e-6),b=m.bins[Math.min(9,Math.floor(p*10))];m.n++;m.brier+=(p-y)**2;m.loss-=y*Math.log(q)+(1-y)*Math.log(1-q);m.sumP+=p;m.sumY+=y;b.n++;b.p+=p;b.y+=y;}
function summarize(m){return {n:m.n,brier:m.n?m.brier/m.n:null,logLoss:m.n?m.loss/m.n:null,meanPrediction:m.n?m.sumP/m.n:null,observed:m.n?m.sumY/m.n:null,ece:m.n?m.bins.reduce((n,b)=>n+Math.abs(b.p-b.y),0)/m.n:null};}
function evaluate(events,now=Date.now()){
 const rows=Object.entries(events||{}).filter(([id,e])=>e&&!e.deleted&&!/^quiz:[^:]+:(?:retest|final):/.test(id)&&MODES.includes(e.mode)&&typeof e.word==='string'&&e.word&&typeof e.ok==='boolean'&&Number.isFinite(e.at)&&e.at>=0&&e.at<=now).sort((a,b)=>a[1].at-b[1].at||a[0].localeCompare(b[0]));
 // Same-timestamp results for one item cannot be ordered reliably; exclude all conflicting records.
 const groups=new Map();for(const [,e] of rows){const k=JSON.stringify([e.mode,e.word,e.at]);const a=groups.get(k);if(a)a.push(e);else groups.set(k,[e]);}
 const unique=[];let conflicts=0,duplicates=0;for(const g of groups.values()){if(g.some(e=>e.ok!==g[0].ok)){conflicts+=g.length;continue;}duplicates+=g.length-1;unique.push(g[0]);}
 const states=new Map(),metrics=Object.fromEntries(MODES.map(m=>[m,{old:accumulator(),fsrs:accumulator(),items:new Set()}]));let first=0,short=0;
 for(const e of unique){const key=JSON.stringify([e.mode,e.word]);let x=states.get(key),dt=0;if(!x){x={state:null,legacy:{n:0,ok:0,streak:0,stage:0,last:0,due:0,interval:0}};states.set(key,x);first++;}else{
   dt=Math.floor((e.at-x.legacy.last)/DAY);
   if(dt>=1){const m=metrics[e.mode],y=e.ok?1:0;observe(m.old,oldScore(x.legacy,e.at),y);observe(m.fsrs,retrieval(x.state.stability,dt),y);m.items.add(e.word);}else short++;
 }
 x.state=step(x.state,dt,e.ok);oldUpdate(x.legacy,e);
 }
 const modes=Object.fromEntries(MODES.map(m=>[m,{old:summarize(metrics[m].old),fsrs:summarize(metrics[m].fsrs),items:metrics[m].items.size}]));
 return {version:'FSRS-6 shadow / ts-fsrs v5.4.2 defaults',events:unique.length,first,short,conflicts,duplicates,modes};
}
return {W,DAY,retrieval,step,interval,evaluate,oldScore};
});