const {test,expect}=require('@playwright/test');
for(const mobile of [false,true]){
 test.describe(mobile?'mobile viewport':'desktop viewport',()=>{
  test.use({viewport:mobile?{width:390,height:844}:{width:1440,height:900},isMobile:mobile,hasTouch:mobile});
  test('mock structure, grade, storage, source index and local import',async({page})=>{
   const errors=[];page.on('pageerror',e=>errors.push(e.message));
   await page.goto('http://127.0.0.1:8123/listening.html');
   await expect(page.locator('#list')).toContainText('六级原创完整模拟');
   await page.locator('#session').selectOption('2026.06');
   await expect(page.locator('#archiveRows a').first()).toBeVisible();
   await page.getByRole('button',{name:/六级原创完整模拟/}).click();
   await expect(page.locator('#questions .q')).toHaveCount(25);
   await expect(page.locator('#transcript')).toBeHidden();
   await page.locator('#timed').click();
   await expect(page.locator('#clock')).toContainText(/29:59|30:00/);
   const answers=await page.evaluate(()=>window.CET_LISTEN_MOCK_GROUPS.filter(g=>g.level===6).flatMap(g=>g.questions.map(q=>q.answer)));
   for(let i=0;i<answers.length;i++)await page.locator('input[name=q'+i+'][value="'+answers[i]+'"]').check();
   await page.locator('#submit').click();
   await expect(page.locator('#result')).toContainText('25 / 25');
   await expect(page.locator('#transcript')).toBeVisible();
   await page.reload();
   await expect(page.locator('#stats')).toContainText('25 次');
   await page.locator('#level').selectOption('4');
   await expect(page.locator('#stats')).toContainText('0 次');
   await page.getByRole('button',{name:/四级原创完整模拟/}).click();
   await expect(page.locator('#questions .q')).toHaveCount(25);
   await page.locator('#timed').click();
   await expect(page.locator('#clock')).toContainText(/24:59|25:00/);
   await page.locator('#submit').click();
   await expect(page.locator('#result')).toContainText('0 / 25');
   await expect(page.locator('#history')).toContainText('答错');
   const pack={level:6,type:'长对话',title:'Local import test',transcript:'Evidence matters.',translation:'证据很重要。',questions:[{stem:'What matters?',options:['Evidence','A','B','C'],answer:0,explanation:'Evidence'}]};
   await page.locator('#pack').setInputFiles({name:'test.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(pack))});
   await expect(page.locator('#importStatus')).toContainText('导入成功');
   await page.locator('#questions input').first().check();
   await page.locator('#submit').click();
   await expect(page.locator('#result')).toContainText('1 / 1');
   await page.locator('#freqPanel summary').click();
   await expect(page.locator('#trainWords')).toBeVisible();
   await page.locator('#trainWords').click();
   await expect(page).toHaveURL(/index\.html/);
   await expect(page.locator('#view-listen')).toHaveClass(/active/,{timeout:20000});
   expect(errors).toEqual([]);
  });
 });
}
