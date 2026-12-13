const {test,expect}=require('@playwright/test');
const fs=require('node:fs'),vm=require('node:vm');
test('pure scheduler conserves time and removes shared keys',()=>{
 const context={};vm.createContext(context);vm.runInContext(fs.readFileSync('prep_core.js','utf8'),context);
 const p=context.CET_PREP,now=new Date('2026-12-13T12:00:00').getTime();
 expect(Array.from(p.allocate(91,[1,1,1]))).toEqual([31,30,30]);
 const rows=p.plan([{id:'a',status:'active',priority:2,date:'2026-12-14'},{id:'b',status:'active',priority:2,date:'2027-06-01'},{id:'c',status:'paused',priority:3,date:'2026-12-14'}],90,now,{});
 expect(rows.length).toBe(2);expect(rows[0].minutes).toBeGreaterThan(rows[1].minutes);expect(rows.reduce((a,b)=>a+b.minutes,0)).toBe(90);
 const x={k:'same',w:{w:'same'}},y={k:'other',w:{w:'other'}};
 expect(Array.from(p.mergeQueues([[x,y],[x]],20),w=>w.w)).toEqual(['same','other']);
});
for(const mobile of [false,true]){
 test.describe(mobile?'mobile':'desktop',()=>{
 test.use({viewport:mobile?{width:390,height:844}:{width:1440,height:900},isMobile:mobile,hasTouch:mobile});
 test('three simultaneous goals, units, budget, pause and native quiz',async({page})=>{
  const errors=[];page.on('pageerror',e=>errors.push(e.message));
  await page.addInitScript(()=>{if(!localStorage.getItem('cetcore_v1'))localStorage.setItem('cetcore_v1',JSON.stringify({placementDone:true,mastered:{preserved:{n:1}},autoSpeak:false}));});
  await page.goto('http://127.0.0.1:8123/index.html?test=1');
  await expect(page.locator('#view-home')).toHaveClass(/active/,{timeout:20000});
  await page.getByRole('button',{name:/多目标备考中心/}).click();
  async function add(kind,units=[]){
   await page.getByRole('button',{name:/添加备考目标/}).click();await page.locator('#prepKind').selectOption(kind);
   if(kind==='college'){await page.locator('#prepBook').selectOption('comprehensive');for(const u of units)await page.locator('input[name=prepUnit][value="'+u+'"]').check();}
   await page.getByRole('button',{name:'保存目标',exact:true}).click();
  }
  await add('cet4');await add('cet6');await add('college',[1,2]);
  await expect(page.locator('[data-prep-id]')).toHaveCount(3);
  await expect(page.locator('#prepBody')).toContainText('Unit 1、Unit 2');
  await page.locator('#prepMinutes').fill('120');await page.getByRole('button',{name:'保存时间预算'}).click();
  const mins=await page.locator('[data-prep-id] p b').filter({hasText:/^今日建议 \d+ 分钟$/}).allTextContents();expect(mins.reduce((a,b)=>a+Number(b.match(/\d+/)[0]),0)).toBe(120);
  await page.reload();await page.getByRole('button',{name:/多目标备考中心/}).click();
  await expect(page.locator('[data-prep-id]')).toHaveCount(3);
  await expect(page.locator('#prepMinutes')).toHaveValue('120');
  const college=page.locator('[data-prep-id]').filter({hasText:'Unit 1、Unit 2'});
  await college.getByRole('button',{name:'暂停',exact:true}).click();await expect(college).toContainText('暂停');
  await college.getByRole('button',{name:'恢复',exact:true}).click();
  await college.getByRole('button',{name:/范围内词汇与错词/}).click();
  await expect(page.locator('#view-quiz')).toHaveClass(/active/);
  let state=await page.evaluate(()=>App._state());
  expect(state.session.prep).toBe(true);expect(state.session.queue.length).toBeGreaterThan(0);
  expect(state.session.queue.every(w=>w.isCollege&&w.book==='comprehensive'&&[1,2].includes(w.unit))).toBe(true);
  const key=state.session.queue[0].k||state.session.queue[0].w;
  await page.evaluate(()=>App.answer(true));
  state=await page.evaluate(()=>App._state());
  expect(state.mastered.preserved.n).toBe(1);expect(Object.values(state.skillEvents).some(e=>e.word===key&&e.ok&&e.mode==='read')).toBe(true);
  await page.evaluate(()=>App.go('prep'));
  await expect(college).toContainText('今日已测 1');
  const fourth=page.locator('[data-prep-id]').filter({hasText:'英语四级'});
  await fourth.getByRole('button',{name:/听力专项/}).click();
  await expect(page).toHaveURL(/listening\.html\?level=4/);
  await expect(page.locator('#level')).toHaveValue('4');
  expect(errors).toEqual([]);
 });
 });
}

for(const mobile of [false,true]){
 test.describe(mobile?'mobile answer buttons':'desktop answer buttons',()=>{
  test.use({viewport:mobile?{width:390,height:844}:{width:1440,height:900},isMobile:mobile,hasTouch:mobile});
  test('opposite answer and too easy remain consistent on reveal, revisit and retest',async({page})=>{
   const errors=[];page.on('pageerror',e=>errors.push(e.message));
   await page.addInitScript(()=>{if(!localStorage.getItem('cetcore_v1'))localStorage.setItem('cetcore_v1',JSON.stringify({placementDone:true,autoSpeak:false}));});
   await page.goto('http://127.0.0.1:8123/index.html?test=1');
   await expect(page.locator('#view-home')).toHaveClass(/active/,{timeout:20000});
   await page.evaluate(()=>App.startQuiz('normal',{queue:window.VOCAB_DATA.words.filter(w=>['characterize','substantial','evidence'].includes(w.w)).slice(0,3)}));
   const state=()=>page.evaluate(()=>App._state());
   const initial=await state();expect(initial.session.queue.length).toBe(3);
   const k=initial.session.queue[0].k||initial.session.queue[0].w;
   const left=page.locator('#undoBtn'),right=page.locator('#revealAlternateBtn');
   await page.locator('#quizActions').getByRole('button',{name:'认识',exact:true}).click();
   await expect(left).toHaveText('太简单');await expect(right).toHaveText('不认识');
   await right.click();await expect(right).toHaveText('认识');
   let st=await state();expect(st.wrong[k].n).toBe(1);expect(st.session.correct).toBe(0);expect(st.learned[k].n).toBe(1);
   await right.click();await expect(right).toHaveText('不认识');
   st=await state();expect(st.wrong[k]).toBeUndefined();expect(st.session.correct).toBe(1);expect(st.learned[k].n).toBe(1);
   expect(Object.values(st.skillEvents).filter(e=>e.word===k&&!e.deleted).length).toBe(1);
   await page.evaluate(()=>App.jumpTo(0));await expect(left).toHaveText('太简单');await expect(right).toHaveText('不认识');
   await left.click();st=await state();expect(st.tooEasy[initial.session.queue[0].w]).toBeTruthy();expect(st.session.correct).toBe(0);expect(st.session.mainWords.length).toBe(2);
   await page.locator('#quizActions').getByRole('button',{name:'不认识',exact:true}).click();
   await expect(right).toHaveText('认识');await page.locator('#revealActions .quiz-next').click();
   await page.locator('#quizActions').getByRole('button',{name:'认识',exact:true}).click();
   await page.locator('#revealActions .quiz-next').click();
   st=await state();expect(st.session.mode).toBe('retest');
   await page.locator('#quizActions').getByRole('button',{name:'不认识',exact:true}).click();
   await expect(left).toHaveText('太简单');await expect(right).toHaveText('认识');
   await right.click();await expect(right).toHaveText('不认识');
   st=await state();expect(st.session.unknown.length).toBe(0);expect(st.session.correct).toBe(1);
   expect(errors).toEqual([]);
  });
 });
}

test('adaptive prep uses proportional remaining quotas and reserves reviews and exploration',()=>{
 const context={};vm.createContext(context);vm.runInContext(fs.readFileSync('prep_core.js','utf8'),context);
 const p=context.CET_PREP;
 const row=(k,score=1,due=false,fresh=false)=>({k,w:{w:k},score,due,fresh});
 const high=Array.from({length:60},(_,i)=>row('high'+i));
 const low=Array.from({length:10},(_,i)=>row('low'+i));
 let q=p.weightedMerge([{q:high,quota:60,keys:new Set(high.map(x=>x.k))},{q:low,quota:10,keys:new Set(low.map(x=>x.k))}],20);
 expect(q.length).toBe(20);
 expect(q.filter(w=>w.w.startsWith('high')).length).toBe(17);
 expect(q.filter(w=>w.w.startsWith('low')).length).toBe(3);
 const shared=row('shared',5,true),a=row('a'),b=row('b');
 q=p.weightedMerge([{q:[shared,a],quota:2,keys:new Set(['shared','a'])},{q:[shared,b],quota:2,keys:new Set(['shared','b'])}],20);
 expect(Array.from(q,w=>w.w)).toEqual(['shared','a','b']);
 expect(p.remainingQuota(90,25)).toBe(35);
 expect(p.remainingQuota(90,60)).toBe(0);
 const ranked=p.adaptiveOrder([row('fresh',.01,false,true),row('review',.02,true),row('strong',10),row('middle',5)],3,1,1);
 expect(Array.from(ranked.slice(0,3),x=>x.k)).toEqual(['review','strong','fresh']);
});
for(const mobile of [false,true]){
 test.describe(mobile?'mobile adaptive prep':'desktop adaptive prep',()=>{
  test.use({viewport:mobile?{width:390,height:844}:{width:1440,height:900},isMobile:mobile,hasTouch:mobile});
  test('goal-specific native evidence, weighted queue and daily exclusions',async({page})=>{
   const errors=[];page.on('pageerror',e=>errors.push(e.message));
   await page.addInitScript(()=>{if(!localStorage.getItem('cetcore_v1'))localStorage.setItem('cetcore_v1',JSON.stringify({placementDone:true,autoSpeak:false,level:'6'}));});
   await page.goto('http://127.0.0.1:8123/index.html?test=1');
   await expect(page.locator('#view-home')).toHaveClass(/active/,{timeout:20000});
   const sample=await page.evaluate(()=>{
    const words=window.VOCAB_DATA.words.filter(w=>Number(w.l)===4&&w.m?.length&&w.f>100&&w.f<90000).slice(0,3);
    const [due,today,easy]=words.map(w=>w.w);
    const state=JSON.parse(localStorage.getItem('cetcore_v1')||'{}'),now=Date.now(),old=now-30*86400000;
    state.level='6';state.placementDone=true;state.autoSpeak=false;
    state.skillEvents={due:{word:due,mode:'read',ok:false,at:old,updated:old,deleted:false},today:{word:today,mode:'read',ok:true,at:now,updated:now,deleted:false}};
    state.tooEasy={[easy]:now};
    localStorage.setItem('cetcore_v1',JSON.stringify(state));
    const date=new Date();date.setDate(date.getDate()+1);const day=date.getFullYear()+'-'+String(date.getMonth()+1).padStart(2,'0')+'-'+String(date.getDate()).padStart(2,'0');
    localStorage.setItem('cet-multi-prep-v1',JSON.stringify({strategy:'adaptive',minutes:180,goals:[
     {id:'four',kind:'cet4',status:'active',priority:1,date:'',book:'',units:[],locked:false},
     {id:'book',kind:'college',status:'active',priority:3,date:day,book:'comprehensive',units:[1,2],locked:false},
     {id:'six',kind:'cet6',status:'paused',priority:3,date:'',book:'',units:[],locked:false}
    ]}));
    return {due,today,easy};
   });
   await page.reload();await expect(page.locator('#view-home')).toHaveClass(/active/,{timeout:20000});
   const previews=await page.evaluate(()=>({combined:App._prepPreview(),four:App._prepPreview('four'),college:App._prepPreview('book'),state:App._state()}));
   expect(previews.state.level).toBe('6');
   expect(previews.combined.goals.map(g=>g.id)).toEqual(['four','book']);
   expect(previews.four.queue.some(w=>(w.k||w.w)===sample.due)).toBe(true);
   expect(previews.four.queue.some(w=>[sample.today,sample.easy].includes(w.k||w.w))).toBe(false);
   expect(previews.four.queue.every(w=>Number(w.l)===4||w.exam?.levels?.includes(4))).toBe(true);
   expect(previews.college.queue.every(w=>w.book==='comprehensive'&&[1,2].includes(w.unit))).toBe(true);
   expect(previews.combined.queue.length).toBe(20);
   expect(new Set(previews.combined.queue.map(w=>w.k||w.w)).size).toBe(20);
   expect(previews.combined.queue.filter(w=>w.isCollege).length).toBeGreaterThan(10);
   await page.getByRole('button',{name:/多目标备考中心/}).click();
   await expect(page.locator('#prepBody')).toContainText('智能出词 V2');
   await page.getByRole('button',{name:/合并词汇任务/}).click();
   await expect(page.locator('#view-quiz')).toHaveClass(/active/);
   const started=await page.evaluate(()=>App._state());
   expect(started.session.queue.map(w=>w.k||w.w)).toEqual(previews.combined.queue.map(w=>w.k||w.w));
   expect(errors).toEqual([]);
  });
 });
}

test('coverage merge balances new and wrong, shares keys and fills shortages',()=>{
 const c={};vm.createContext(c);vm.runInContext(fs.readFileSync('prep_core.js','utf8'),c);const p=c.CET_PREP;
 const rows=(kind,n)=>Array.from({length:n},(_,i)=>({kind,k:kind+i,w:{w:kind+i,kind}}));
 const a=rows('new',25),b=rows('wrong',25),all=a.concat(b),keys=new Set(all.map(r=>r.k));
 let q=p.coverageMerge([{rows:all,quota:40,keys}],20);
 expect(q.filter(w=>w.kind==='new').length).toBe(10);expect(q.filter(w=>w.kind==='wrong').length).toBe(10);
 q=p.coverageMerge([{rows:a.concat(b.slice(0,3)),quota:30,keys}],20);
 expect(q.length).toBe(20);expect(q.filter(w=>w.kind==='new').length).toBe(17);
 q=p.coverageMerge([{rows:all,quota:40,keys},{rows:all,quota:40,keys}],20);
 expect(new Set(q.map(w=>w.w)).size).toBe(20);
});
for(const mobile of [false,true]){
 test.describe(mobile?'mobile coverage':'desktop coverage',()=>{
  test.use({viewport:mobile?{width:390,height:844}:{width:1440,height:900},isMobile:mobile,hasTouch:mobile});
  test('default first pass balances 10 new and 10 wrong despite placement threshold',async({page})=>{
   await page.addInitScript(()=>{if(!localStorage.getItem('cetcore_v1'))localStorage.setItem('cetcore_v1',JSON.stringify({placementDone:true,autoSpeak:false}));});
   await page.goto('http://127.0.0.1:8123/index.html?test=1');
   await expect(page.locator('#view-home')).toHaveClass(/active/,{timeout:20000});
   const sample=await page.evaluate(()=>{
    const words=window.VOCAB_DATA.words.filter(w=>Number(w.l)===4&&w.m?.some(m=>m.t)&&w.f>100&&w.f<90000).slice(0,13);
    const wrong=words.slice(0,12).map(w=>w.w),easy=words[12].w;
    const state=JSON.parse(localStorage.getItem('cetcore_v1')),old=Date.now()-30*86400000;
    state.placementDone=true;state.skipThreshold=100000000;state.autoSpeak=false;state.skillEvents={};state.learned={};state.wrong={};state.tooEasy={[easy]:Date.now()};
    wrong.forEach((k,i)=>{state.skillEvents['old'+i]={word:k,mode:'read',ok:false,at:old,updated:old,deleted:false};});
    localStorage.setItem('cetcore_v1',JSON.stringify(state));
    localStorage.setItem('cet-multi-prep-v1',JSON.stringify({minutes:180,goals:[{id:'four',kind:'cet4',status:'active',priority:2,date:'',book:'',units:[],locked:false}]}));
    return {wrong,easy};
   });
   await page.reload();await expect(page.locator('#view-home')).toHaveClass(/active/,{timeout:20000});
   const q=await page.evaluate(()=>App._prepPreview().queue);
   expect(q.length).toBe(20);expect(q.filter(w=>sample.wrong.includes(w.k||w.w)).length).toBe(10);
   expect(q.some(w=>w.w===sample.easy)).toBe(false);
   expect(new Set(q.map(w=>w.k||w.w)).size).toBe(20);
   await page.getByRole('button',{name:/多目标备考中心/}).click();
   await expect(page.locator('#prepStrategy')).toHaveValue('coverage');
   await expect(page.locator('#prepBody')).toContainText('第一阶段 · 全词库覆盖');
   await expect(page.locator('#prepBody')).toContainText('剩余未覆盖');
   await page.getByRole('button',{name:/合并词汇任务/}).click();
   await expect(page.locator('#view-quiz')).toHaveClass(/active/);
   const started=await page.evaluate(()=>App._state());
   expect(started.session.queue.map(w=>w.k||w.w)).toEqual(q.map(w=>w.k||w.w));
   await page.evaluate(()=>App.go('prep'));
   await page.locator('#prepStrategy').selectOption('adaptive');
   await expect(page.locator('#prepStrategy')).toHaveValue('adaptive');
   expect(await page.evaluate(()=>JSON.parse(localStorage.getItem('cet-multi-prep-v1')).strategy)).toBe('adaptive');
  });
 });
}

test('full batches ignore daily limits, redistribute sparse goals and deduplicate shared keys',()=>{
 const c={};vm.createContext(c);vm.runInContext(fs.readFileSync('prep_core.js','utf8'),c);const p=c.CET_PREP;
 const rows=(kind,n,offset=0)=>Array.from({length:n},(_,i)=>({kind,k:kind+(i+offset),w:{w:kind+(i+offset),kind}}));
 const n=rows('new',30),w=rows('wrong',30),all=n.concat(w);
 const slot=(rows,weight)=>({rows,weight,keys:new Set(rows.map(r=>r.k))});
 let q=p.fullBatch([slot(all,1)],20,true);
 expect(q.length).toBe(20);expect(q.filter(x=>x.kind==='new').length).toBe(10);
 q=p.fullBatch([slot(n.concat(w.slice(0,3)),1)],20,true);expect(q.length).toBe(20);expect(q.filter(x=>x.kind==='wrong').length).toBe(3);
 q=p.fullBatch([slot(all,10),slot(all,1)],20,true);expect(new Set(q.map(x=>x.w)).size).toBe(20);
 q=p.fullBatch([slot(n.slice(0,2),100),slot(n.slice(2),1)],20,true);expect(q.length).toBe(20);
 q=p.fullBatch([slot(n.slice(0,4),1),slot(w.slice(0,3),1)],20,true);expect(q.length).toBe(7);
 q=p.fullBatch([slot(all,0)],20,false);expect(q.length).toBe(20);
});
for(const mobile of [false,true]){
 test.describe(mobile?'mobile full batch':'desktop full batch',()=>{
  test.use({viewport:mobile?{width:390,height:844}:{width:1440,height:900},isMobile:mobile,hasTouch:mobile});
  test('15-minute suggestion and exceeded daily goal do not shorten or block another batch',async({page})=>{
   await page.addInitScript(()=>{if(!localStorage.getItem('cetcore_v1'))localStorage.setItem('cetcore_v1',JSON.stringify({placementDone:true,autoSpeak:false}));});
   await page.goto('http://127.0.0.1:8123/index.html?test=1');
   await expect(page.locator('#view-home')).toHaveClass(/active/,{timeout:20000});
   const sample=await page.evaluate(()=>{
    const words=window.VOCAB_DATA.words.filter(w=>Number(w.l)===4&&w.m?.some(m=>m.t)&&w.f>100&&w.f<90000).slice(0,100);
    const wrong=words.slice(0,12).map(w=>w.w),done=words.slice(12,82).map(w=>w.w);
    const state=JSON.parse(localStorage.getItem('cetcore_v1')),now=Date.now(),old=now-30*86400000;
    state.placementDone=true;state.autoSpeak=false;state.skillEvents={};state.learned={};state.wrong={};state.tooEasy={};
    wrong.forEach((k,i)=>{state.skillEvents['old'+i]={word:k,mode:'read',ok:false,at:old,updated:old,deleted:false};});
    done.forEach((k,i)=>{state.skillEvents['done'+i]={word:k,mode:'read',ok:true,at:now,updated:now,deleted:false};});
    localStorage.setItem('cetcore_v1',JSON.stringify(state));
    localStorage.setItem('cet-multi-prep-v1',JSON.stringify({minutes:15,goals:[{id:'four',kind:'cet4',status:'active',priority:2,date:'',book:'',units:[],locked:false}]}));
    return {wrong,done};
   });
   await page.reload();await expect(page.locator('#view-home')).toHaveClass(/active/,{timeout:20000});
   const q=await page.evaluate(()=>App._prepPreview().queue);
   expect(q.length).toBe(20);expect(q.filter(w=>sample.wrong.includes(w.k||w.w)).length).toBe(10);
   expect(q.some(w=>sample.done.includes(w.k||w.w))).toBe(false);
   await page.getByRole('button',{name:/多目标备考中心/}).click();
   await expect(page.locator('#prepBody')).toContainText('达到后仍可继续学习');
   await page.getByRole('button',{name:/合并词汇任务/}).click();
   await expect(page.locator('#view-quiz')).toHaveClass(/active/);
   const started=await page.evaluate(()=>App._state());
   expect(started.session.queue.length).toBe(20);
   expect(started.session.queue.map(w=>w.k||w.w)).toEqual(q.map(w=>w.k||w.w));
  });
 });
}

test.describe('Android touch swipe regression',()=>{
 test.use({viewport:{width:390,height:844},isMobile:true,hasTouch:true,deviceScaleFactor:2});
 test('real Chromium touch input moves cards, retains answers, preserves taps and vertical scroll',async({page})=>{
  const errors=[];page.on('pageerror',e=>errors.push(e.message));
  await page.addInitScript(()=>{if(!localStorage.getItem('cetcore_v1'))localStorage.setItem('cetcore_v1',JSON.stringify({placementDone:true,autoSpeak:false}));});
  await page.goto('http://127.0.0.1:8123/index.html?test=1');
  await expect(page.locator('#view-home')).toHaveClass(/active/,{timeout:20000});
  await page.evaluate(()=>App.startQuiz('normal',{queue:window.VOCAB_DATA.words.filter(w=>w.m?.some(m=>m.t)).slice(100,104),prep:true}));
  const state=()=>page.evaluate(()=>App._state());
  const cdp=await page.context().newCDPSession(page);
  const box=()=>page.locator('#quizWord').boundingBox();
  async function swipe(dx,dy=0,from=null){
   const b=from||await box(),x=Math.round(b.x+b.width/2),y=Math.round(b.y+b.height/2);
   await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x,y,id:1}]});
   for(let i=1;i<=8;i++){await cdp.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x:Math.round(x+dx*i/8),y:Math.round(y+dy*i/8),id:1}]});await page.waitForTimeout(12);}
   const moved=await page.locator('#quizTrack').evaluate(el=>new DOMMatrix(getComputedStyle(el).transform).m41);
   await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
   await page.waitForTimeout(350);
   return moved;
  }
  await swipe(-105);expect((await state()).session.idx).toBe(0);
  await page.locator('#quizActions').getByRole('button',{name:'认识',exact:true}).tap();
  expect(await swipe(-110)).toBeLessThan(-30);
  await expect(page.locator('#quizProgress')).toHaveText('2 / 4');
  expect((await state()).session.idx).toBe(1);
  expect(await swipe(110)).toBeGreaterThan(30);
  await expect(page.locator('#quizProgress')).toHaveText('1 / 4');
  await expect(page.locator('#revealActions')).toBeVisible();
  expect((await state()).session.correct).toBe(1);
  await swipe(0,-70);expect((await state()).session.idx).toBe(0);
  await page.evaluate(()=>window.scrollTo(0,0));
  await page.locator('#revealAlternateBtn').tap();
  expect((await state()).session.correct).toBe(0);
  await swipe(-110);expect((await state()).session.idx).toBe(1);
  await page.locator('#quizActions').getByRole('button',{name:'认识',exact:true}).tap();
  await swipe(-110);
  await page.locator('#quizActions').getByRole('button',{name:'认识',exact:true}).tap();
  await swipe(-110);
  await page.locator('#quizActions').getByRole('button',{name:'认识',exact:true}).tap();
  await swipe(-110);
  expect((await state()).session.mode).toBe('retest');
  await expect(page.locator('#quizProgress')).toHaveText('1 / 1');
  expect(errors).toEqual([]);
 });
});
test('desktop mouse drag still navigates after answering',async({page})=>{
 await page.addInitScript(()=>{if(!localStorage.getItem('cetcore_v1'))localStorage.setItem('cetcore_v1',JSON.stringify({placementDone:true,autoSpeak:false}));});
 await page.goto('http://127.0.0.1:8123/index.html?test=1');
 await expect(page.locator('#view-home')).toHaveClass(/active/,{timeout:20000});
 await page.evaluate(()=>App.startQuiz('normal',{queue:window.VOCAB_DATA.words.filter(w=>w.m?.some(m=>m.t)).slice(100,104)}));
 await page.locator('#quizActions').getByRole('button',{name:'认识',exact:true}).click();
 const b=await page.locator('#quizWord').boundingBox(),x=b.x+b.width/2,y=b.y+b.height/2;
 await page.mouse.move(x,y);await page.mouse.down();await page.mouse.move(x-130,y,{steps:10});await page.mouse.up();
 await expect(page.locator('#quizProgress')).toHaveText('2 / 4');
});
