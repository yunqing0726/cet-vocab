'use strict';
const assert=require('node:assert/strict'),M=require('../v68_model.js'),F=require('../memory_eval.js');
const D=F.DAY,e=(mode,word,at,ok)=>({mode,word,at,ok});
let history={a:e('read','retain',D,true),b:e('read','retain',3*D,false),c:e('listen','retain',3*D,true),d:{...e('read','retain',4*D,true),deleted:true},'quiz:x:final:retain':e('read','retain',5*D,true),f:e('read','adapt',8*D,true),g:e('read','bad',2*D,true),h:e('read','bad',2*D,false)};
let before=JSON.stringify(history),r=M.replay(history,6*D,()=>2);
assert.equal(r.events,3);assert.equal(r.states.read.retain.due,3*D+600000);assert.equal(r.states.listen.retain.good,1);assert.equal(r.states.read.retain.bad,1);assert.equal(r.irt.ready,false);assert.equal(r.calibration.read.scale,1);assert.equal(JSON.stringify(history),before);
assert.equal(r.states.read.adapt,undefined);assert.equal(r.states.read.bad,undefined);
assert.ok(M.hlrP({good:3,bad:0,elapsed:2},[1,1,-1])>M.hlrP({good:0,bad:3,elapsed:2},[1,1,-1]));
let rows=Array.from({length:240},(_,i)=>({word:'word'+i%40,at:i*D,b:1+i%5,ok:i%5<3,elapsed:1+i%6,stability:2+i%4,good:i%6,bad:i%3,oldP:.6}));
let p=M.partition(rows);assert.ok(p.train.at(-1).at<p.test[0].at);let c=M.fitMemory(rows),ir=M.fitIRT(rows);assert.ok(c.ready&&ir.ready);assert.ok(Number.isFinite(c.hlr.loss)&&Number.isFinite(ir.candidate.loss));assert.ok([.5,.75,1,1.25,1.5,2].includes(c.scale));
assert.equal(M.partition(rows.slice(0,20)),null);assert.equal(M.fitIRT(rows.map(x=>({...x,ok:true}))).ready,false);
const data={levels:{4:{retain:[25,9]},6:{retain:[9,5]}}};
assert.ok(M.prior('retain',4,data)>0);assert.equal(M.prior('unknown',4,data),0);assert.equal(M.prior('question',4,{levels:{4:{question:[500,31]}}}),0);assert.equal(M.referenceRows('retain','both',data).length,2);assert.equal(M.referenceRows('retain',4,data)[0].tf,25);assert.equal(M.referenceRows('__proto__',4,data).length,0);
console.log('V68 calibration/schedule/frequency tests passed');

const extreme=rows.map(x=>({...x,stability:.001}));assert.ok(M.fitMemory(extreme).ready);
console.log('V68 minimum stability regression passed');
