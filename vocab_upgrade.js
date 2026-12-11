/* Vocabulary UI helpers: browser and Node. */
(function(root,factory){if(typeof module==='object'&&module.exports)module.exports=factory();else root.CET_UPGRADE=factory();})(typeof globalThis!=='undefined'?globalThis:this,function(){
 const aliases={a:'adj',ad:'adv',adjective:'adj',adverb:'adv',noun:'n',verb:'v',int:'interj',interjection:'interj',preposition:'prep',conjunction:'conj',pronoun:'pron',article:'art',phrase:'phr',ph:'phr',auxiliary:'aux','modal verb':'modal v','transitive verb':'vt','intransitive verb':'vi'};
 function pos(p){return [...new Set(String(p||'').trim().toLowerCase().split(/\s*(?:&|\/|,|、|;|；|\+)\s*/).map(x=>x.replace(/\.+$/,'').trim()).filter(Boolean).map(x=>(aliases[x]||x)+'.'))].join(' / ');}
 function glosses(t){let depth=0,part='',out=[];for(const ch of String(t||'')){if('（([【'.includes(ch))depth++;if('）)]】'.includes(ch))depth=Math.max(0,depth-1);if(!depth&&'；;'.includes(ch)){if(part.trim())out.push(part.trim());part='';}else part+=ch;}if(part.trim())out.push(part.trim());return out;}
 function norm(t){return String(t||'').normalize('NFKC').trim().replace(/\s+/g,' ').toLowerCase();}
 function senseId(p,t){return pos(p)+'|'+norm(t);}
 function key(w,p,t){let txt=senseId(p,t),hash=2166136261;for(let i=0;i<txt.length;i++)hash=Math.imul(hash^txt.charCodeAt(i),16777619)>>>0;return norm(w)+'|'+hash.toString(16).padStart(8,'0');}
 function senses(base,extra,counts){let rows=[],seen=new Set();function add(list,source){for(const x of list||[]){if(!x)continue;for(const t of glosses(x.t)){let p=pos(x.p),id=senseId(p,t);if(seen.has(id))continue;seen.add(id);rows.push({p,t,id,source,n:Number(counts&&counts[id])||0,order:rows.length});}}}add(base,'base');add(extra,'supplement');return rows.sort((a,b)=>b.n-a.n||a.order-b.order);}
 return {pos,glosses,senseId,key,senses,norm};
});