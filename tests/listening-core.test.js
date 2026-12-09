/* Run with: node tests/listening-core.test.js */
const fs=require('node:fs');const assert=require('node:assert/strict');
const source=fs.readFileSync(require('node:path').join(__dirname,'../app.js'),'utf8');
const part=source.slice(source.indexOf('function normalizeSkills(src)'),source.indexOf('/* ---------- 独立听力学习记录与每日任务 ---------- */'));
const {normalizeSkills,mergeSkills,buildSkills,skillScore,selectHearing}=new Function(part+';return {normalizeSkills,mergeSkills,buildSkills,skillScore,selectHearing};')();
const t=1000000000;const events={a:{word:'sample',mode:'read',ok:true,at:t,updated:t},b:{word:'sample',mode:'listen',ok:false,at:t,updated:t}};
const r=buildSkills(events);assert.equal(r.read.sample.ok,1);assert.equal(r.listen.sample.ok,0);assert.equal(r.listen.sample.due,t+600000);assert.equal(skillScore(undefined,t),null);assert.ok(skillScore(r.read.sample,t)>skillScore(r.listen.sample,t));
const next={...events,c:{word:'sample',mode:'listen',ok:true,at:t+600000,updated:t+600000}};assert.equal(buildSkills(next).listen.sample.due,t+600000+86400000);assert.equal(Object.keys(mergeSkills(events,events)).length,2);assert.equal(buildSkills(mergeSkills(events,{b:{...events.b,updated:t+1,deleted:true}})).listen.sample,undefined);
const pool=[{w:'sample',m:[{t:'test'}]},{w:'untested',m:[{t:'new'}]}];assert.deepEqual(selectHearing(pool,r,'listen',t+600000,2,false,{}).map(x=>x.w),['sample','untested']);console.log('Listening core tests passed');
