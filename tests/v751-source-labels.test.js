'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const ctx={window:{}};vm.runInNewContext(fs.readFileSync('exam_expansion.js','utf8'),ctx);
const p=ctx.window.EXAM_EXPANSION,ids=['wehuster-cet4','wehuster-cet6','wehuster-ielts-academic'];
assert.equal(p.version,'20261212v751');assert.equal(p.sources.length,32);
for(const id of ids){const s=p.sources.find(x=>x.id===id);assert(s);assert.equal(s.classification,'third-party-real-exam-directory');assert(s.url.startsWith('https://www.wehuster.com/'));}
assert.equal(p.sources.find(x=>x.id==='wehuster-ielts-academic').skills.join(','),'阅读,听力');
for(const d of [...p.groups,...p.reading,...p.listening,...p.translation])assert.equal(d.classification,'original-exercise');
const app=fs.readFileSync('app.js','utf8');assert(app.includes('历年真题目录（第三方原站外链）'));assert(app.includes('官方样题（非历年真题）'));assert(app.includes('原创练习题（非真题）'));assert(app.includes('待核验真题词汇线索'));
const vocab=JSON.parse(fs.readFileSync('exam_vocab.json','utf8'));assert(vocab.source_note.includes('不得作为已核验真题题目'));
console.log('V75.1 WeHUSTER source registry and provenance labels passed');
