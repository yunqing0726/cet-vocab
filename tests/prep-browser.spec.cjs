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
  const mins=await page.locator('[data-prep-id] p b').allTextContents();expect(mins.reduce((a,b)=>a+Number(b.match(/\d+/)[0]),0)).toBe(120);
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
