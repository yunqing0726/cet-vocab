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
// Reserve reviews and new-word exploration within each goal's expected batch share.
function adaptiveOrder(rows,size,reviews,exploration){
 const sorted=rows.slice().sort((a,b)=>b.score-a.score||a.k.localeCompare(b.k));
 const out=[],seen=new Set(),take=(row)=>{if(!seen.has(row.k)){seen.add(row.k);out.push(row);}};
 size=Math.max(0,Math.floor(size));reviews=Math.max(0,Math.min(size,reviews|0));exploration=Math.max(0,Math.min(size-reviews,exploration|0));
 sorted.filter(x=>x.due).slice(0,reviews).forEach(take);
 const fresh=sorted.filter(x=>x.fresh&&!seen.has(x.k)).slice(0,exploration);
 const reserve=new Set(fresh.map(x=>x.k));
 for(const x of sorted){if(out.length>=Math.max(0,size-fresh.length))break;if(!reserve.has(x.k))take(x);}
 fresh.forEach(take);
 sorted.forEach(take);
 return out;
}
// Fair weighted service of remaining daily quotas. A shared word consumes one
// unit of every matching goal, not multiple physical questions.
function weightedMerge(slots,limit){
 const active=slots.filter(s=>s.quota>0&&s.q.length).map((s,i)=>({q:s.q,keys:s.keys,initial:s.quota,left:s.quota,pos:0,i}));
 const seen=new Set(),out=[];
 while(out.length<limit){
  const eligible=active.filter(s=>{while(s.pos<s.q.length&&seen.has(s.q[s.pos].k))s.pos++;return s.left>0&&s.pos<s.q.length;});
  if(!eligible.length)break;
  eligible.sort((a,b)=>b.left/b.initial-a.left/a.initial||b.initial-a.initial||a.i-b.i);
  const chosen=eligible[0],item=chosen.q[chosen.pos++];
  seen.add(item.k);out.push(item.w);
  active.forEach(s=>{if(s.keys.has(item.k))s.left=Math.max(0,s.left-1);});
 }
 return out;
}
function remainingQuota(minutes,done){return Math.max(0,Math.min(60,Math.round(Math.max(0,minutes)*1.2))-Math.max(0,done));}
// In coverage mode preserve a 50/50 physical-question split across all goals.
// Distinct keys are shared across goals; explicit quotas are debited once each.
function coverageMerge(slots,limit){
 const active=slots.filter(s=>s.quota>0&&s.rows.length).map((s,i)=>({rows:s.rows,keys:s.keys,initial:s.quota,left:s.quota,i}));
 const seen=new Set(),out=[];
 const take=kind=>{
  const eligible=active.filter(s=>s.left>0&&s.rows.some(r=>!seen.has(r.k)&&r.kind===kind));
  if(!eligible.length)return false;
  eligible.sort((a,b)=>b.left/b.initial-a.left/a.initial||b.initial-a.initial||a.i-b.i);
  const slot=eligible[0],item=slot.rows.find(r=>!seen.has(r.k)&&r.kind===kind);
  seen.add(item.k);out.push(item);active.forEach(s=>{if(s.keys.has(item.k))s.left=Math.max(0,s.left-1);});return true;
 };
 // Alternate categories to prevent shared quotas from consuming the entire new-word budget.
 const cap=Math.max(0,Math.floor(limit)),target=Math.ceil(cap/2);
 let n=0,w=0;
 while(out.length<cap){
  let added=false;
  if(n<target&&take('new')){n++;added=true;}
  if(out.length<cap&&w<cap-target&&take('wrong')){w++;added=true;}
  if(!added)break;
 }
 while(out.length<cap&&(take('new')||take('wrong')||take('review'))){}
 return out.map(r=>r.w);
}
// Daily minutes influence service weights, never eligibility or hard batch limits.
function fullBatch(slots,limit,coverage){
 const active=slots.filter(s=>s.rows.length).map((s,i)=>({rows:s.rows,keys:s.keys,weight:Math.max(.001,Number(s.weight)||0),served:0,i,positions:Object.create(null),lists:Object.create(null)}));
 active.forEach(s=>{s.lists.all=s.rows;for(const k of ['new','wrong','review'])s.lists[k]=s.rows.filter(r=>r.kind===k);});
 const seen=new Set(),out=[],cap=Math.max(0,Math.floor(limit));
 function next(s,kind){const list=s.lists[kind];let pos=s.positions[kind]||0;while(pos<list.length&&seen.has(list[pos].k))pos++;s.positions[kind]=pos;return list[pos];}
 function take(kind){
  const eligible=active.filter(s=>next(s,kind));
  if(!eligible.length)return false;
  eligible.sort((a,b)=>a.served/a.weight-b.served/b.weight||b.weight-a.weight||a.i-b.i);
  const r=next(eligible[0],kind);seen.add(r.k);out.push(r.w);
  active.forEach(s=>{if(s.keys.has(r.k))s.served++;});
  return true;
 }
 if(coverage){
  let n=0,w=0;const target=Math.ceil(cap/2);
  while(out.length<cap){let added=false;
   if(n<target&&take('new')){n++;added=true;}
   if(out.length<cap&&w<cap-target&&take('wrong')){w++;added=true;}
   if(!added)break;
  }
  while(out.length<cap&&(take('new')||take('wrong')||take('review')||take('all'))){}
 }else while(out.length<cap&&take('all')){}
 return out;
}
root.CET_PREP={allocate,daysUntil,weight,plan,rank,mergeQueues,adaptiveOrder,weightedMerge,remainingQuota,coverageMerge,fullBatch};
})(typeof window==='undefined'?globalThis:window);
