import assert from 'node:assert/strict';
import {pre,post,practice,mastery,games,stations,vocab,dictationFallback} from '../content.js';
import {key,normalize} from '../engine.js';

const playwrightModule = process.env.PLAYWRIGHT_MODULE ?? 'playwright';
const {chromium} = await import(playwrightModule);
const origin=process.env.BUSTAN_URL??'http://127.0.0.1:3000/';
const browser=await chromium.launch({
  executablePath:process.env.CHROMIUM_PATH,
  headless:true,
  args:['--no-sandbox','--disable-dev-shm-usage',...(process.env.CHROMIUM_SPKI?['--ignore-certificate-errors-spki-list='+process.env.CHROMIUM_SPKI]:[])]
});
const errors=[];
const context=await browser.newContext({
  viewport:{width:1440,height:1000},
  ignoreHTTPSErrors:process.env.BUSTAN_TEST_PROXY==='1'
});
const page=await context.newPage();
page.setDefaultTimeout(5000);
page.on('pageerror',error=>errors.push(error.message));
page.on('response',r=>{if(r.status()>=400) errors.push(r.status()+' '+r.url());});

const goto=async route=>{
  await page.goto(origin+'#'+route);
  await page.waitForFunction(route=>localStorage.getItem('bustan-progress-v1')&&JSON.parse(localStorage.getItem('bustan-progress-v1')).route===route,route);
};
const act=(name,scope=page)=>scope.locator('[data-act="'+name+'"]').first().click();
const state=()=>page.evaluate(key=>JSON.parse(localStorage.getItem(key)),key);
async function choose(q,{wrong=false}={}) {
  if(q.kind==='order') {
    for(const i of (wrong?[3,2,1,0]:q.answer)) await page.locator('[data-choice="'+i+'"]').click();
  } else {
    const dictation=page.locator('#dictation');
    if(q.kind==='dictation'&&await dictation.count()) {
      await dictation.fill(wrong?'قلب':q.answer);
      return;
    }
    const item=q.kind==='dictation'?dictationFallback(q):q;
    const answer=wrong?(item.answer+1)%item.choices.length:item.answer;
    await page.locator('[data-choice="'+answer+'"]').click();
  }
}
async function assess(type,bank,makeWrong=()=>false) {
  await goto(type);
  await act('exam-start');
  for(const [i,item] of bank.entries()) {
    await choose(item,{wrong:makeWrong(item,i)});
    assert.equal(await page.locator('.feedback').textContent(),'');
    await act('submit');
    if(i===0) {
      await act('previous');
      assert.equal(await page.locator('.option[aria-pressed=true]').count(),1);
      await act('submit');
    }
  }
  await act('exam-submit');
  assert.match(await page.locator('#exam-status').textContent(),/أكّد/);
  await page.locator('[data-linecheck="0"]').check();
  await page.locator('[data-linecheck="1"]').check();
  await page.locator('#exam-line-done').check();
  await act('exam-submit');
  assert.equal(await page.locator('.report-card').count(),5);
}
async function complete(bank) {
  for(const item of bank) {
    await choose(item);
    await act('submit');
    assert.match(await page.locator('.feedback').textContent(),/أحسنت|أجدت|عمل رائع/);
    await act('advance');
  }
  assert.equal(await page.locator('.completion').count(),1);
}
try {
  await goto('home');
  await page.locator('#student-name').fill('ندى');
  await page.waitForFunction(()=>navigator.serviceWorker.controller!==null);
  await act('mute');
  await act('audio-play');
  assert.match(await page.locator('.audio-status').first().textContent(),/مكتوم/);
  await act('mute');
  await act('audio-play');
  await page.waitForFunction(()=>document.querySelector('.audio-status').textContent.includes('قيد التشغيل'));
  await act('audio-pause');
  assert.match(await page.locator('.audio-status').first().textContent(),/مؤقتًا/);
  await act('audio-repeat');
  await page.waitForFunction(()=>document.querySelector('.audio-status').textContent.includes('قيد التشغيل'));
  await act('start');
  await page.waitForURL('**/#goals');
  await page.locator('.goal-card').first().waitFor();
  assert.equal(await page.locator('.goal-card').count(),5);
  await goto('pre');
  await page.locator('#companion').click();
  assert.equal(await page.locator('.faq').count(),0);
  assert.equal(await page.locator('#ask-companion').count(),0);
  await page.keyboard.press('Escape');

  await assess('pre',pre,(q,i)=>q.skill==='reading'||i===3);
  let data=await state();
  assert.deepEqual(data.exams.pre.skills,{reading:0,grammar:67,spelling:100,expression:100});
  assert.equal(data.exams.pre.overall,67);
  await goto('map');
  assert.equal(await page.locator('.station-card').count(),5);
  assert.equal(await page.locator('.map-stop a').count(),5);
  assert.match(await page.locator('.recommended').locator('..').getAttribute('href'),/reading/);
  await page.locator('.map-stop.reading a').focus();
  await page.keyboard.press('Enter');
  await page.waitForURL('**/#lesson/reading');

  for(const [id,tier] of [['reading',0],['grammar',1],['spelling',2],['writing',1],['expression',2]]) {
    await goto('lesson/'+id);
    assert.equal(await page.locator('.lesson-hero h1').count(),1);
    if(id==='reading') {
      assert.equal(await page.locator('.ayah').count(),10);
      await page.locator('[data-ayah-select]').selectOption('5');
      await act('recite-play');
      await page.waitForFunction(()=>document.querySelector('.recitation audio').currentTime>0.1,null,{timeout:15000});
      assert.equal(await page.locator('[data-verse="5"].verse-playing').count(),1);
      await act('recite-pause');
      assert.equal(await page.locator('.recitation audio').evaluate(el=>el.paused),true);
      await page.locator('[data-repeat]').check();
      await act('recite-play');
      await page.waitForFunction(()=>document.querySelector('[data-verse="5"]').classList.contains('verse-playing'));
      await page.locator('.recitation audio').evaluate(el=>el.dispatchEvent(new Event('ended')));
      assert.ok(await page.locator('.recitation audio').evaluate(el=>el.src.endsWith('016005.mp3')));
      await act('recite-stop');
      assert.equal(await page.locator('.recitation audio').getAttribute('src'),null);
      await page.locator('.vocab-grid summary').first().click();
      assert.equal(await page.locator('.vocab-grid details[open]').count(),1);
      await page.locator('#companion').click();
      await page.getByRole('textbox', {name:'سؤالك عن الوحدة'}).fill('ما معنى الفلك؟');
      await page.getByRole('button', {name:'اسأل رفيق الضاد'}).click();
      assert.match(normalize(await page.locator('#companion-answer').textContent()),/السفن/);
      await act('faq/2',page.locator('dialog'));
      assert.match(await page.locator('dialog .example').textContent(),/الجيم/);
      await page.keyboard.press('Escape');
    }
    if(id==='grammar'||id==='spelling') {
      await act('concept-play');
      await act('concept-pause');
      assert.equal(await page.locator('.motion-grid').evaluate(el=>el.getAnimations({subtree:true}).length>0),true);
    }
    if(id==='writing') {
      await page.locator('[data-form="ـجـ"]').click();
      await page.locator('[data-animate="play"]').click();
      await page.locator('[data-animate="pause"]').click();
      const canvas=page.locator('canvas');
      await canvas.scrollIntoViewIfNeeded();
      const b=await canvas.boundingBox();
      await page.mouse.move(b.x+40,b.y+35);
      await page.mouse.down();
      await page.mouse.move(b.x+65,b.y+47,{steps:4});
      await page.mouse.up();
      assert.equal((await state()).drawings['lesson-writing'].length,1);
      await page.locator('[data-clear]').click();
      assert.equal((await state()).drawings['lesson-writing'].length,0);
      await canvas.focus();
      await page.keyboard.press('Space');
      await page.keyboard.press('ArrowLeft');
      await page.keyboard.press('Space');
      assert.equal((await state()).drawings['lesson-writing'].length,1);
      await page.locator('[data-linecheck="0"]').check();
      await page.locator('[data-linecheck="1"]').check();
      await page.locator('[data-save-line]').click();
      assert.equal((await state()).skills.writing.lineSaved,true);
    }
    if(id==='expression') {
      await page.locator('[data-notes="enrichment"]').fill('رحمة بالحيوان');
    }
    await goto('practice/'+id);
    assert.equal((await state()).attempts['practice/'+id]?.tier??tier,tier);
    const first=practice[id][tier][0];
    assert.equal(await page.locator('#question').textContent(),first.kind==='dictation'&&!await page.locator('#dictation').count()?dictationFallback(first).prompt:first.prompt);
    if(id==='reading') {
      await choose(practice[id][tier][0],{wrong:true});
      await act('submit');
      await act('submit');
      assert.match(await page.locator('.feedback').textContent(),/خطوة أبسط/);
      await act('remedial');
      await page.locator('dialog [data-remedial="1"]').click();
      assert.match(await page.locator('dialog .feedback').textContent(),/الزيتون نبات/);
      await page.keyboard.press('Escape');
      await page.reload();
      assert.match(await page.locator('.feedback').textContent(),/خطوة أبسط/);
    }
    await complete(practice[id][tier]);
    if(id==='reading') {
      assert.equal((await state()).skills.reading.score,67);
      await act('activity-reset');
      assert.equal(await page.locator('#question').textContent(),practice.reading[1][0].prompt);
      await complete(practice.reading[1]);
      assert.equal((await state()).skills.reading.score,100);
    }
    await goto('mastery/'+id);
    await complete(mastery[id]);
  }
  await goto('practice/reading');
  assert.equal(await page.locator('#question').textContent(),practice.reading[2][0].prompt);
  await goto('game/1');
  await page.locator('.sort-token').dragTo(page.locator('[data-choice="0"]'));
  assert.equal(await page.locator('[data-choice="0"]').getAttribute('aria-pressed'),'true');

  for(const [index,game] of games.entries()) {
    await goto('game/'+index);
    if(index===3) {
      await page.locator('[data-meaning="2"]').click();
      assert.match(await page.locator('.feedback').textContent(),/اختر كلمة/);
      for(const i of vocab.keys()) {
        await page.locator('[data-word="'+i+'"]').click();
        await page.locator('[data-meaning="'+i+'"]').click();
      }
    } else if(index===7) {
      await page.locator('[data-linecheck="0"]').check();
      await page.locator('[data-save-line]').click();
    } else await complete(game[3]);
  }
  assert.equal(Object.values((await state()).games).filter(Boolean).length,games.length);
  await assess('post',post);
  await goto('progress');
  assert.match(await page.locator('.chart+ p').textContent(),/٣٣/);
  assert.match(await page.locator('table').textContent(),/الخط/);
  await page.locator('a[href="#certificate"]').click();
  assert.match(await page.locator('.certificate h2').textContent(),/ندى/);
  await page.evaluate(()=>{window.print=()=>{document.body.dataset.printed='yes';};});
  await act('print');
  assert.equal(await page.locator('body').getAttribute('data-printed'),'yes');
  await goto('about');
  await page.locator('[data-academic=university]').fill('الجامعة');
  await page.reload();
  assert.equal(await page.locator('[data-academic=university]').inputValue(),'الجامعة');
  await goto('home');
  await act('start');
  await page.waitForURL('**/#post');

  const mobile=await context.newPage({viewport:{width:390,height:844}});
  await mobile.setViewportSize({width:390,height:844});
  mobile.on('pageerror',e=>errors.push(e.message));
  await mobile.goto(origin+'#home');
  await mobile.locator('.hero').waitFor();
  assert.equal(await mobile.evaluate(()=>document.documentElement.scrollWidth===innerWidth),true);
  await act('menu',mobile);
  await mobile.locator('nav a[href="#map"]').click();
  await mobile.locator('.map-stop').first().waitFor();
  assert.equal(await mobile.evaluate(()=>document.documentElement.scrollWidth===innerWidth),true);
  await act('menu',mobile);
  await mobile.locator('nav a[href="#games"]').click();
  await mobile.locator('.game-grid').waitFor();
  assert.equal(await mobile.evaluate(()=>document.documentElement.scrollWidth===innerWidth),true);
  await mobile.goto(origin+'#lesson/writing');
  await mobile.locator('canvas').waitFor();
  assert.equal(await mobile.evaluate(()=>document.documentElement.scrollWidth===innerWidth),true);
  await mobile.screenshot({path:'/tmp/bustan-mobile.png',fullPage:true});

  await context.setOffline(true);
  await page.goto(origin+'#lesson/reading');
  await page.reload();
  await page.locator('.quran').waitFor();
  await page.locator('.nature-grid img[src="assets/animals.webp"]').scrollIntoViewIfNeeded();
  await page.waitForFunction(()=>document.querySelector('img[src="assets/animals.webp"]').naturalWidth>0);
  assert.equal(await page.evaluate(async()=>{
    const audio=await fetch('./assets/audio/welcome.mp3',{headers:{Range:'bytes=0-1023'}});
    return audio.status===206&&(await audio.arrayBuffer()).byteLength===1024;
  }),true);
  await goto('home');
  await act('audio-play');
  await page.waitForFunction(()=>document.querySelector('.audio-status').textContent.includes('قيد التشغيل'));
  await goto('game/0');
  assert.equal(await page.locator('.completion').count(),1);
  await context.setOffline(false);
  await goto('progress');
  await act('reset');
  await page.getByRole('button',{name:'إلغاء'}).click();
  assert.equal((await state()).name,'ندى');
  await act('reset');
  await act('reset-confirm');
  await page.waitForURL('**/#home');
  assert.equal((await state()).name,'');
  assert.equal(Object.keys((await state()).exams).length,0);
  assert.deepEqual(errors,[]);
  console.log('Chromium passed: both assessments, three adaptive paths, five lessons, nine games, map navigation, recitation controls, offline narration, touch-size layout, local persistence, certificate and print action.');
} finally {
  await browser.close();
}
