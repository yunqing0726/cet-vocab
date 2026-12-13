/* Multi-exam planning: pure scheduling helpers, no storage or network access. */
(function(root){
'use strict';
const DAY=86400000;
function allocate(total,weights){
 total=Math.max(0,Math.floor(Number(total)||0));const sum=weights.reduce((s,w)=>s+Math.max(0,w),0);
 if(!sum)return weights.map(()=>0);
 const raw=weights.map(w=>total*Math.max(0,w)/sum),out=raw.map(Math.floor);
 let left=total-out.reduce((a,b)=>a+b,0);
 const order=raw.map((x,i)=>({i,frac:x-out[i]})).sort((a,b)=>b.frac-a.frac||a.i-b.i);
 for(let i=0;i<left;i++)out[order[i].i]++;
 return out;
}
function daysUntil(date,now){if(!date)return null;const d=new Date(date+'T00:00:00'),t=new Date(now);t.setHours(0,0,0,0);return Number.isFinite(d.getTime())?Math.round((d-t)/DAY):null}
function weight(g,now,progress){const d=daysUntil(g.date,now),urgency=d===null?1:d<0?.5:d<=7?3:d<=21?2:d<=60?1.4:1;return g.priority*(g.locked?1:urgency*(1+.5*(1-(progress||0))))}
function plan(goals,total,now,stats){const active=goals.filter(g=>g.status==='active');const minutes=allocate(total,active.map(g=>weight(g,now,stats[g.id]?.coverage)));return active.map((g,i)=>({goal:g,minutes:minutes[i],days:daysUntil(g.date,now)}))}
function rank(words,read,recognition,wrong,now,start,key){
 const seen=new Set();return words.filter(w=>{const k=key(w);if(!k||seen.has(k))return false;seen.add(k);return true}).map((w,i)=>{const k=key(w),r=recognition[k]||read[k],a=read[k],b=recognition[k];const today=[a,b].some(x=>x&&x.last>=start);const due=!!(r&&r.due<=now);const score=(due?100:!r?40:r.streak===0?30:0)+(wrong[k]?8:0)+Math.max(0,6-Math.log10(Math.max(1,w.f||100000)))-(today?1000:0);return {w,k,score,today,due}}).sort((a,b)=>b.score-a.score||a.k.localeCompare(b.k));
}
function mergeQueues(queues,limit){
 const out=[],seen=new Set(),pos=queues.map(()=>0);
 while(out.length<limit){let added=false;for(let i=0;i<queues.length&&out.length<limit;i++){const q=queues[i];while(pos[i]<q.length&&seen.has(q[pos[i]].k))pos[i]++;if(pos[i]<q.length){const item=q[pos[i]++];seen.add(item.k);out.push(item.w);added=true}}if(!added)break}
 return out;
}
root.CET_PREP={allocate,daysUntil,weight,plan,rank,mergeQueues};
})(typeof window==='undefined'?globalThis:window);
