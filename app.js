import {academic,stations,vocab,pre,post,mastery,practice,games,faqs,dictationFallback} from './content.js';
import verses from './quran.js';
import {key,fresh,readState,level,paths,normalize,correct,report,rating,nextStation,progress,stars,unit,certified,pct} from './engine.js';
import {icon} from './icons.js';
import {hasAudio,play,stop,pauseAudio,replay} from './media.js';
import {recitationPanel,bindRecitation} from './recitation.js';
import {board,bindBoard} from './handwriting.js';
import {esc,n,pc,button,link,bar,sound,question,valid,bindQuestion,feedback} from './activity.js';

const $ = id=>document.getElementById(id);
const main=$('content');
const modal=$('dialog');
const nav=[['home','الرئيسية','home'],['goals','الأهداف','target'],['map','خريطة البستان','map'],['games','ساحة الألعاب','game'],['progress','إنجازي','trophy']];
const artAlt=['شجرة مثمرة وكتاب مفتوح','ثلاث سلال ملوّنة تحت قوس من الأوراق','شمس وهلال فوق بركة ماء','دفتر خط مفتوح وريشة','زهور وفراشة'];
const natureAlt={animals:'الإبل والبقر والضأن في المرعى',rain:'مطر ينزل من السحاب',plants:'نخيل وعنب وزيتون',sea:'قارب وأسماك في البحر'};
const natureNames={animals:'الأنعام',rain:'ماء السماء',plants:'النباتات',sea:'البحر'};
const goalLabels=['أفهم ما أقرأ','أميّز أقسام الكلمة','أكتب لام التعريف','أتدرّب على خط النسخ','أعبّر بجملة سليمة'];
const course='الصف الخامس الأساسي · اللغة العربية · المنهاج الفلسطيني';
const title='رحلة في بستان الضاد';
const slogan='نزرع المعرفة، نستعيد المهارة، ونحصد الإتقان.';
let state=readState(localStorage);
let route='';
let station;
let active;
let drawer=false;
let storageError=false;
let currentFaq='';
function save() {
  try {localStorage.setItem(key,JSON.stringify(state));}
  catch {if(!storageError) announce('تعذّر حفظ التقدم على هذا الجهاز.');storageError=true;}
}
function announce(text) {$('announcement').textContent=text;}
const isExam = ()=>['pre','post'].includes(route) && !state.exams[route];
const stationFor = id=>stations.find(s=>s.id===id);
const stationIndex = s=>stations.indexOf(s);
const totalStars = ()=>stations.reduce((sum,s)=>sum+stars(state,s.id),0);
const seedCount = ()=>stations.filter(s=>state.skills[s.id]?.opened).length;
const fruitCount = ()=>Object.values(state.games).filter(Boolean).length;
const tip = (heading,body,type='')=>`<aside class="callout ${type}"><span class="call-icon">${icon(type==='success'?'check':'leaf')}</span><div><b>${heading}</b><p>${body}</p></div></aside>`;
const image = (s,cls='')=>`<img class="${cls}" src="assets/${s.id}.webp" alt="${artAlt[stationIndex(s)]}" width="345" height="575">`;
const subtitle = (head,body,eyebrow='',label='')=>`<section class="page-heading"><div>${eyebrow?`<span class="pill">${eyebrow}</span>`:''}<h1>${head}</h1><p>${body}</p></div>${label}</section>`;
const starsUI = (amount)=>`<span class="stars" aria-label="${n(amount)} من ٣ نجوم">${[0,1,2].map(i=>`<span class="${i<amount?'earned':''}">${icon('star')}</span>`).join('')}</span>`;
const stat = (sym,value,label,style='')=>`<div class="stat ${style}"><span class="stat-icon">${icon(sym)}</span><div><strong>${value}</strong><span>${label}</span></div></div>`;

function header() {
  const category=route.startsWith('lesson/')||route.startsWith('practice/')||route.startsWith('mastery/')?'map':route.startsWith('game/')?'games':route;
  $('header').innerHTML=`<div class="shell topbar">
  <a class="brand" href="#home" aria-label="${title}، الرئيسية"><span class="brand-mark">${icon('sprout')}</span><span>بستان الضاد<small>رحلتي في اللغة العربية</small></span></a>
  <nav aria-label="التنقل الرئيسي" class="${drawer?'open':''}">${nav.map(([id,label,symbol])=>`<a href="#${id}" ${category===id?'aria-current="page"':''}>${icon(symbol)}${label}</a>`).join('')}</nav>
  <div class="top-actions"><button type="button" class="icon-btn mobile-menu" data-act="menu" aria-label="القائمة" aria-expanded="${drawer}">${icon('menu')}</button>
  <button type="button" class="icon-btn sound-toggle" data-act="mute" aria-label="${state.muted?'تفعيل الصوت':'كتم الصوت'}" aria-pressed="${state.muted}">${icon(state.muted?'mute':'volume')}</button>
  <a href="#progress" class="total-pill" aria-label="إجمالي النجوم ${n(totalStars())}">${icon('star')} ${n(totalStars())}</a></div></div>`;
}

function footer() {
  $('footer').innerHTML=`<div class="shell foot"><span>${icon('sprout')} رحلة في بستان الضاد</span><span>الوحدة الأولى «عظمة الخالق» · الصف الخامس الأساسي</span><a href="#about">عن المشروع ${icon('info')}</a></div>`;
}

function home() {
  return `<div class="shell">
  <section class="hero" aria-labelledby="hero-title">
    <img class="hero-art" src="assets/orchard.webp" alt="رفيق الضاد يرحّب بالطلاب تحت شجرة مثمرة على طريق البستان" width="1400" height="933" fetchpriority="high">
    <div class="hero-content">
      <span class="pill hero-pill">${icon('leaf')} الوحدة الأولى · عظمة الخالق</span>
      <h1 id="hero-title">رحلة في <em>بستان الضاد</em></h1>
      <p class="slogan">${slogan}</p>
      <p class="hero-detail">مغامرة في خمس محطات لنقرأ ونكتب ونلعب ونتقن مهارات اللغة العربية.</p>
      <label class="welcome-name"><span>اسمك الأول أو اسم مستعار <small>(اختياري)</small></span><input id="student-name" type="text" maxlength="35" placeholder="اكتب اسمك هنا" autocomplete="off" value="${esc(state.name)}"></label>
      <div class="row start-row">${button(state.resume?'تابع رحلتك':'ابدأ رحلتك','start','primary','arrow')}${sound('welcome','اسمع الترحيب',true)}</div>
    </div>
  </section>
  <div class="stats">
    ${stat('map','٥ محطات','تعلّم واستكشف','mint')}
    ${stat('target',pc(unit(state)),'إنجاز الوحدة','sky')}
    ${stat('star',n(totalStars())+' نجمة','نجومك في البستان','gold')}
    ${stat('sprout',n(seedCount())+' بذرة','بذور شجرتك','rose')}
  </div>
  ${mapSection(false)}
  <div class="journey-strip">${icon('target')}<div><b>من أين أبدأ؟</b><p>اختبار قصير يساعدك على معرفة المهارة التي تحتاج إلى تدريب.</p></div>${link(state.exams.pre?'نتيجة التشخيص':'الاختبار التشخيصي','pre','secondary','arrow')}</div>
  </div>`;
}

function orchardMap(suggested) {
  return `<div class="orchard-map" aria-label="مسار المحطات في البستان">
    <img src="assets/orchard-map.webp" alt="ممر متعرّج بين الأشجار والزهور وبركة ماء في البستان" width="1440" height="960">
    <ul class="map-stops">${stations.map(s=>{
      const score=progress(state,s.id);
      const status=score===100?'متقنة':score?'قيد التعلّم':'لم تبدأ';
      return `<li class="map-stop ${s.id} ${s.color}">
        <a href="#lesson/${s.id}" aria-label="${s.name}، ${status}، ${pc(score)}، ${n(stars(state,s.id))} نجوم${s.id===suggested?'، مقترحة لك':''}">
          <span class="map-marker">${icon(score===100?'check':s.icon)}</span>
          <span class="map-stop-label"><b>${s.name}</b><small>${s.id===suggested?'مقترحة لك':status} · ${pc(score)}</small></span>
        </a></li>`;
    }).join('')}</ul>
  </div>`;
}

function mapSection(full) {
  const suggested=state.exams.pre&&unit(state)<100?nextStation(state):null;
  const heading=full?'h1':'h2';
  return `<section class="map-section">
    <div class="section-head"><div><span class="section-kicker">${icon('map')} المحطات التعليمية</span><${heading}>خريطة بستان الضاد</${heading}><p>اختر محطتك واجمع النجوم عندما تتقن مهارة جديدة.</p></div>
    ${full?link('الاختبار البعدي','post','secondary','target'):link('عرض الخريطة','map','soft','arrow')}</div>
    ${full&&suggested?tip('محطتك المقترحة',`ابدأ بـ <strong>${stationFor(suggested).name}</strong> حسب أحدث نتائجك، أو اختر أي محطة من الخريطة.`):''}
    ${full?orchardMap(suggested):''}
    <div class="station-grid">
    ${stations.map((s,i)=>{
      const score=progress(state,s.id);
      return `<article class="station-card ${s.color}">
        <a class="station-pic" href="#lesson/${s.id}" tabindex="-1" aria-hidden="true">${image(s)}<span class="station-num">${n(i+1)}</span>${suggested===s.id?'<span class="recommended">مقترحة لك</span>':''}</a>
        <div class="station-body"><div class="station-title"><span class="mini-icon">${icon(s.icon)}</span><h3>${s.name}</h3></div><p>${s.title}</p>
        <div class="station-state"><span>${score===100?'متقنة':score?'قيد التعلّم':'لم تبدأ'}</span>${starsUI(stars(state,s.id))}</div>
        ${bar(score,'إنجاز '+s.name)}
        <a class="station-go" href="#lesson/${s.id}" aria-label="ادخل ${s.name}">${score?'تابع المحطة':'ادخل المحطة'} ${icon('arrow')}</a></div>
      </article>`;
    }).join('')}</div>
  </section>`;
}

function goals() {
  return `<div class="shell">${subtitle('ماذا سأتعلم؟','في نهاية الرحلة تستطيع إظهار هذه المهارات في القراءة والكتابة.','أهداف الوحدة',link('ابدأ التشخيص','pre','primary','arrow'))}
  <div class="goal-grid">${stations.map((s,i)=>`<article class="panel goal-card ${s.color}">${image(s)}<div><span class="mini-icon">${icon(s.icon)}</span><h2>${goalLabels[i]}</h2><p>${s.goal}</p><a href="#lesson/${s.id}">${s.name} ${icon('arrow')}</a></div></article>`).join('')}</div>
  ${tip('تعلّم على طريقتك','يمكنك الاستماع إلى الشرح أو قراءته، والتدرّب بأي ترتيب، وإعادة المحاولة حتى تتقن المهارة.')}
  </div>`;
}

function lesson(s) {
  const score=rating(state,s.id);
  const stage=level(score);
  const pathCopy=['ابدأ بهذا المثال المبسّط: '+s.example,'جرّب مثال الدرس ثم استخدم التلميحات عند الحاجة.','تحدّي الإثراء: '+s.enrich][stage];
  return `<div class="shell lesson">
    <a class="crumb" href="#map">${icon('back')} خريطة البستان</a>
    <section class="lesson-hero ${s.color}"><div><span class="pill">${icon(s.icon)} ${s.name}</span><h1>${s.title}</h1><p>${s.goal}</p><div class="row">${link('ابدأ التدريب','practice/'+s.id,'primary','arrow')}${link('التقويم القصير','mastery/'+s.id,'secondary','target')}</div></div>${image(s)}</section>
    <div class="lesson-layout"><div>
      <section class="panel"><h2>فكّر أولًا</h2><p>${s.intro}</p><h3>ماذا سأتعلم؟</h3><p>${s.goal}</p></section>
      <section class="panel"><h2>نتعلّم معًا</h2><p>${s.lesson}</p>${sound('lesson-'+s.id,'استمع إلى الشرح')}<div class="example"><b>مثال تطبيقي</b><p>${s.example}</p></div>${extraLesson(s)}</section>
      ${s.id==='writing'?board('lesson-writing','ج ح',{checks:state.skills.writing.lineChecks,saved:state.skills.writing.lineSaved}):''}
      ${s.id==='expression'?notes('enrichment','اكتب جملتين وعنوانًا',s.enrich):''}
      <section class="panel"><h2>خلاصة المحطة</h2><p>${s.summary}</p><div class="row">${link('تدريب يناسب مستواي','practice/'+s.id,'primary','game')}${link('اختبر مهارتي','mastery/'+s.id,'secondary','target')}</div></section>
    </div><aside>
      <section class="panel path-card"><span class="mini-icon ${s.color}">${icon('sprout')}</span><h2>${paths[stage]}</h2><p>${score==null?'يبدأ التدريب بتلميحات موجّهة قبل قياس مستواك.':'آخر تقدير لهذه المهارة '+pc(score)+'.'} ${pathCopy}</p>${bar(progress(state,s.id),'إنجاز المحطة')}${starsUI(stars(state,s.id))}</section>
      <section class="panel source"><h3>المرجع المدرسي</h3><p>اللغة العربية، الصف الخامس الأساسي، الجزء الأول، الطبعة الثالثة (٢٠٢٠)، ص ${s.page}.</p></section>
    </aside></div>
  </div>`;
}
function notes(id,label,prompt) {
  return `<section class="panel"><h2>${label}</h2><p>${prompt}</p><label class="field">مسوّدتي<textarea data-notes="${id}" rows="4" maxlength="700" placeholder="اكتب أفكارك هنا">${esc(state.notes[id])}</textarea></label>
  <p class="subtle">راجع عملك: هل للجمل معنى كامل؟ هل يعبّر العنوان عن الفكرة؟ احفظه للمراجعة الذاتية على جهازك.</p></section>`;
}
function extraLesson(s) {
  if(s.id==='reading') return reading();
  if(s.id==='grammar') return `<div class="mini-grid motion-grid" data-demo="grammar">
    ${[['شَجَرٌ','اسم','يدل على نبات دون زمن'],['أَنْزَلَ','فعل','حدث وقع في الماضي'],['مِنْ','حرف','يظهر معناه مع غيره']].map(([word,label,body],i)=>`<div class="mini-panel"><span class="mini-icon">${icon(['leaf','clock','basket'][i])}</span><strong>${word}</strong><b>${label}</b><span>${body}</span></div>`).join('')}
    </div>${demoControls('عرض التصنيف')}<p>${link('جرّب سلال النحو','game/1','soft','basket')}</p>`;
  if(s.id==='spelling') return `<div class="mini-grid motion-grid" data-demo="spelling">
    <div class="mini-panel gold"><span class="mini-icon">${icon('sun')}</span><strong>الشَّمْسُ</strong><span>لام مكتوبة، والشين مشددة.</span>${sound('الشَّمْسُ')}</div>
    <div class="mini-panel sky"><span class="mini-icon">${icon('clock')}</span><strong>الْقَمَرُ</strong><span>لام مكتوبة ومنطوقة.</span>${sound('الْقَمَرُ')}</div></div>
    ${demoControls('أظهر الفرق')}
    <details><summary>الحروف الشمسية والقمرية</summary><p><b>الشمسية:</b> ت ث د ذ ر ز س ش ص ض ط ظ ل ن</p><p><b>القمرية:</b> أ ب ج ح خ ع غ ف ق ك م هـ و ي</p></details>
    <p>${link('جرّب سلال الشمس والقمر','game/2','soft','sun')}</p>`;
  if(s.id==='writing') return '<p class="calligraphy">جَمالٌ · شَجَرٌ · ثَلْجٌ · خَرَجَ<br>حَلْيَةٌ · بَحْرٌ · مِلْحٌ · فَرِحَ</p>';
  return `<div class="story-art"><img src="assets/story.webp" alt="رجل قرب بئر يسقي كلبًا عطشان في الصحراء" loading="lazy"><div><h3>موقف للتعبير</h3><p>عطش رجلٌ في الصحراء، فنزل إلى البئر وشرب. وعندما رأى كلبًا يلهث، نزل مرة أخرى وملأ حذاءه ماءً ليسقيه.</p><p>فكّر في عنوان يعبّر عن مساعدة الرجل للكلب.</p>${link('أكمل أحداث القصة','game/6','soft','flower')}</div></div>`;
}

const demoControls=label=>`<div class="row demo-controls">${button(label,'concept-play','secondary small','play')}${button('وقفة / متابعة','concept-pause','secondary small','pause')}</div>`;

function reading() {
  return `<section class="reading-box" aria-labelledby="passage">
  <h3 id="passage">مِنْ نِعَمِ الخالِقِ</h3>
  <p>أسبغ اللهُ – عزَّ وجلَّ – علينا نِعَمًا لا تُعَدُّ ولا تُحصى، ظاهرةً وباطنةً، هي قناطيرُ من الخير، ومسالكُ للسعادة، ومدعاةٌ للاستزادة بالحمد والشكر. وهذه الآياتُ (٥–١٤) من سورة النحل المكيّة، فيها بعضُ النِّعَم العظيمة، والعطايا الوفيرة التي خلقها الله تعالى بدقّة وإتقان؛ لتهيئة سبل العيش الكريم للبشريّة على كوكب الأرض.</p>
  <figure><figcaption>سورة النحل · الآيات ٥–١٤</figcaption><div class="quran" lang="ar" translate="no">${verses.map(({id,text})=>`<span data-verse="${id}">${text} <span class="ayah" aria-label="الآية ${n(id)}">${n(id)}</span></span>`).join(' ')}</div></figure>
  ${recitationPanel()}
  <div class="nature-grid">${Object.entries(natureAlt).map(([id,alt])=>`<figure><img src="assets/${id}.webp" alt="${alt}" loading="lazy"><figcaption>${natureNames[id]}</figcaption></figure>`).join('')}</div>
  <h3>بطاقات المفردات</h3><p>اختر كلمة لتكشف معناها.</p>
  <div class="vocab-grid">${vocab.map(([word,meaning,img])=>`<details><summary><img src="assets/${img}.webp" alt="" width="44" height="44" loading="lazy"><b>${word}</b></summary><p>${meaning}</p></details>`).join('')}</div>
  <div class="row reading-games">${link('طابق الكلمات بمعانيها','game/3','soft','book')}${link('صنّف الأسماء من الآيات','game/8','soft','basket')}</div>
  </section>`;
}

function gamesPage() {
  return `<div class="shell">${subtitle('ساحة الألعاب اللغوية','العب لتتمرّن على مهارات الوحدة. كل لعبة تكملها تضيف ثمرة إلى شجرتك.','تعلّم باللعب',stat('fruit',n(fruitCount()),'ثمارك','gold'))}
  <div class="game-grid">${games.map(([name,description,symbol],i)=>`<article class="panel game-card ${stations[i%5].color}">
   <span class="mini-icon">${icon(symbol)}</span><h2>${name}</h2><p>${description}</p>
   <div class="row spread">${link(state.games[i]?'العب مجددًا':'العب الآن','game/'+i,'secondary','arrow')}${state.games[i]?'<span class="pill">ثمرة مجمّعة</span>':''}</div>
  </article>`).join('')}</div></div>`;
}

function matchingPage() {
  const d=state.attempts[route]??={matched:[]};
  if(d.matched.length===vocab.length) return `<div class="shell narrow">${subtitle('جمعت ثمرة!','ربطت كلمات الآيات بمعانيها.','الكلمة ومعناها')}<section class="panel completion"><span class="big-icon">${icon('fruit')}</span><strong>${n(vocab.length)} مطابقات</strong><div class="row">${link('كل الألعاب','games','primary','game')}${button('العب مجددًا','match-reset','secondary','retry')}</div></section></div>`;
  const start=d.matched.length>=5?5:0;
  const group=[0,1,2,3,4].map(i=>i+start);
  const options=[2,4,0,3,1].map(i=>i+start);
  const entry=(i,kind,text)=>`<button type="button" class="option" data-${kind}="${i}" ${d.matched.includes(i)?'disabled':''} aria-pressed="${kind==='word'&&d.selected===i}">${esc(text)}${d.matched.includes(i)?icon('check'):''}</button>`;
  return `<div class="shell narrow"><a class="crumb" href="#games">${icon('back')} ساحة الألعاب</a>${subtitle('الكلمة ومعناها','اختر كلمة من العمود الأول ثم اختر معناها من العمود الثاني.')}
    <section class="panel"><p>${n(d.matched.length)} من ${n(vocab.length)} مطابقات</p>${bar(d.matched.length*10,'تقدم المطابقة')}
    <div class="matching-grid"><div><h3>الكلمة</h3>${group.map(i=>entry(i,'word',vocab[i][0])).join('')}</div>
    <div><h3>المعنى</h3>${options.map(i=>entry(i,'meaning',vocab[i][1])).join('')}</div></div>
    <div class="feedback ${d.good?'good':'helpful'}" role="status">${esc(d.hint)}</div></section></div>`;
}

function bindMatching() {
  const d=state.attempts[route];
  main.querySelectorAll('[data-word]').forEach(el=>el.onclick=()=>{
    d.selected=Number(el.dataset.word);
    main.querySelectorAll('[data-word]').forEach(x=>x.setAttribute('aria-pressed',x===el));
    save();
  });
  main.querySelectorAll('[data-meaning]').forEach(el=>el.onclick=()=>{
    const index=Number(el.dataset.meaning);
    if(d.selected==null) {
      d.hint='اختر كلمة أولًا، ثم ابحث عن معناها.';
      d.good=false;
    } else if(d.selected===index) {
      d.matched.push(index);
      d.hint='أحسنت! «'+vocab[index][0]+'» تعني «'+vocab[index][1]+'».';
      d.good=true;
      delete d.selected;
      if(d.matched.length===vocab.length) state.games[3]=true;
    } else {
      d.hint='أعد قراءة المعنى وفكّر في موضع الكلمة في الآيات. يمكنك تجربة معنى آخر.';
      d.good=false;
    }
    save();
    rerenderQuestion(d.good?'[data-word]:not(:disabled)':'[data-meaning="'+index+'"]');
    announce(d.hint);
  });
}

function activityPage(type,id) {
  const game=type==='game'?games[id]:null;
  if(game && id==='3') return matchingPage();
  if(game && !game[3]) return `<div class="shell narrow"><a class="crumb" href="#games">${icon('back')} ساحة الألعاب</a>${subtitle(game[0],game[1])}
  ${board('game-writing','ج ح',{checks:state.forms.gameLine??[],saved:!!state.games[id]})}</div>`;
  const s=stationFor(id);
  // Preserve earned fruit while clearing older unfinished ordering items.
  if(route==='game/4' && state.attempts[route] && !state.attempts[route].finished && !state.attempts[route].orderRevision) {
    delete state.attempts[route];
  }
  const d=state.attempts[route]??={index:0,results:[],tier:type==='practice'?level(rating(state,id)):null};
  if(route==='game/4') d.orderRevision=1;
  if(route==='game/6' && !d.finished && !d.storyRevision) {
    d.index=0;
    d.results=[];
    delete d.session;
    d.storyRevision=1;
  }
  const bank=game?game[3]:type==='practice'?practice[id][d.tier]:mastery[id];
  if(d.finished) {
    const score=pct(d.results.filter(Boolean).length,d.results.length);
    const message=game?'أكملت جميع مراحل اللعبة وجمعت ثمرة.':(score>=80?'أظهرتَ إتقانًا في المحاولة الأولى.':'تستطيع متابعة التدريب وإعادة التقويم بعد المراجعة.');
    const skill=game?null:rating(state,id);
    return `<div class="shell narrow">
     ${subtitle(game?'جمعت ثمرة!':'أنهيت النشاط',message,game?'ساحة الألعاب':s.name)}
     <section class="panel completion"><span class="big-icon">${icon(game?'fruit':'star')}</span><strong>${pc(score)}</strong><p>الإجابات الصحيحة من المحاولة الأولى</p>
     ${game?'':`<p>المسار الآن: <b>${paths[level(skill)]}</b></p>${s.id==='writing'&&!state.skills.writing.lineSaved?`<p>أكمل المقارنة الذاتية في لوحة مرسم الخط لاحتساب إتقان المحطة.</p>`:''}`}
     <div class="row">${type==='practice'?link('إلى التقويم القصير','mastery/'+id,'primary','target'):game?link('كل الألعاب','games','primary','game'):link(score>=80?'العودة إلى الخريطة':'تدرّب وفق مستواي',score>=80?'map':'practice/'+id,'primary','arrow')}${button('محاولة جديدة','activity-reset','secondary','retry')}${s?link('راجع الدرس','lesson/'+id):''}</div></section></div>`;
  }
  const original=bank[d.index];
  const session=d.session??={};
  session.visual ??= original.kind==='dictation'&&!hasAudio(original.audio);
  const q=session.visual?dictationFallback(original):original;
  const skill=stationFor(q.skill);
  Object.assign(session,{index:d.index,total:bank.length});
  active={type,id,d,q,bank,session,skill};
  return `<div class="shell narrow">
    <a class="crumb" href="#${game?'games':'lesson/'+id}">${icon('back')} ${game?'ساحة الألعاب':s.name}</a>
    ${subtitle(game?game[0]:type==='practice'?'تدريب '+s.skill:'تقويم '+s.skill,game?game[1]:type==='practice'?paths[d.tier]:'أجب أولًا، ثم اقرأ تفسير الإجابة وجرّب مرة أخرى عند الحاجة.')}
    ${type==='practice'&&d.tier===0?tip('مثال يساعدك',s.example):type==='practice'&&d.tier===2?tip('تحدّ إضافي',s.enrich):''}
    ${q!==original?tip('الكتابة البصرية','يمكنك متابعة التدريب البصري عندما لا يتوفر صوت عربي على جهازك.'):''}
    ${question(q,session,{allowHint:true,section:skill.name,next:d.index===bank.length-1?'عرض النتيجة':'تابع',hero:game&&['sort','fruit'].includes(q.kind)?image(id==='1'?stationFor('reading'):skill,'sort-art'):''})}
    </div>`;
}

function exam(type) {
  const table=type==='pre'?pre:post;
  const name=type==='pre'?'الاختبار التشخيصي القبلي':'الاختبار البعدي';
  const saved=state.exams[type];
  if(saved) return `<div class="shell">
    ${subtitle('تقرير '+name,'هذه النتيجة تساعدك على اختيار التدريب التالي.',type==='pre'?'بداية الرحلة':'قياس التقدم',link('لوحة الإنجاز','progress','secondary','trophy'))}
    <div class="report-grid">
    ${stations.map(s=>{const score=s.id==='writing'?saved.writing:saved.skills[s.id];return `<article class="panel report-card ${s.color}"><span class="mini-icon">${icon(s.icon)}</span><h2>${s.skill}</h2><strong>${pc(score)}</strong>${bar(score,s.skill)}<p>${s.id==='writing'?'تقويم ذاتي مستقل':paths[level(score)]}</p>${link('راجع المحطة','lesson/'+s.id,'secondary small','arrow')}</article>`;}).join('')}
    </div>
    ${type==='pre'?tip('ابدأ من '+stationFor(nextStation(state)).name,'اقترح التطبيق هذه المحطة حسب المهارة التي تحتاج إلى دعم. يمكنك زيارة المحطات الأخرى أيضًا.'):state.exams.pre?tip('التغير بين الاختبارين',changeText(saved.overall-state.exams.pre.overall)):tip('نتيجتك البعدية',pc(saved.overall)+' في أسئلة المهارات اللغوية.')}
    <div class="row">${link('استكشف الخريطة','map','primary','map')}${link('عرض لوحة الإنجاز','progress','secondary','trophy')}</div></div>`;
  const d=state.drafts[type]??={started:false,index:0,answers:[],lineChecks:[false,false,false]};
  if(!d.started) return `<div class="shell narrow">
    ${subtitle(name,type==='pre'?'اكتشف ما تتقنه وما تحتاج إلى مراجعته.':'قِس ما تعلمته بعد رحلتك بين المحطات.','١٢ سؤالًا ومهمة خط')}
    <section class="panel"><h2>قبل أن تبدأ</h2><p>أجب عن ١٢ سؤالًا في القراءة والنحو والإملاء والتعبير، ثم قارن خطّك بالنموذج في مهمة مستقلة.</p><p>يمكنك الرجوع إلى السؤال السابق. يظهر التقرير بعد تسليم الإجابات.</p>${sound('instructions','استمع إلى التعليمات')}<div class="row">${button('ابدأ الاختبار','exam-start','primary','arrow')}${link('العودة إلى الخريطة','map')}</div></section></div>`;
  if(d.index===table.length) return `<div class="shell narrow">
     ${subtitle(name,'أتممت أسئلة المهارات اللغوية. بقيت مهمة الخط.')}
     ${board('exam-'+type,type==='pre'?'جَمالٌ حِينَ':'شَجَرٌ وَبَحْرٌ',{exam:true,checks:d.lineChecks})}
     <label class="panel checkline"><input type="checkbox" id="exam-line-done" ${d.lineDone?'checked':''}> كتبتُ النموذج على اللوحة أو على ورقة، وقارنته بالنموذج.</label>
     <div class="row">${button('سلّم واعرض تقريري','exam-submit','primary','check')}${button('السؤال السابق','exam-back','secondary','back')}</div><p id="exam-status" role="status"></p></div>`;
  const q=table[d.index];
  const session={index:d.index,total:table.length,value:d.answers[d.index]};
  active={type:'exam',d,q,session,bank:table};
  return `<div class="shell narrow">${subtitle(name,'اختر إجابتك أو رتّب الكلمات، ثم تابع.')}${question(q,session,{exam:true,next:d.index===table.length-1?'إلى مهمة الخط':'التالي',previous:d.index>0,section:stationFor(q.skill).skill})}</div>`;
}

const changeText = difference=>difference===0?'بقيت الدرجة كما هي.':difference>0?'تحسّن بمقدار '+n(difference)+' نقطة مئوية.':'انخفض بمقدار '+n(-difference)+' نقطة مئوية.';

function graph() {
  const preValue=state.exams.pre?.overall;
  const postValue=state.exams.post?.overall;
  return `<section class="panel"><h2>تطوّري في الاختبارين</h2><p>تُحسب النسب من الأسئلة الاثني عشر. مهمة الخط تظهر منفصلة.</p>
  <div class="chart" role="group" aria-label="مقارنة الاختبار القبلي والبعدي">
  ${[['القبلي',preValue],['البعدي',postValue]].map(([label,value])=>`<div><b>${label}</b><span class="chart-track"><span style="--value:${value??0}%"></span></span><strong>${value==null?'لم يُسلّم':pc(value)}</strong></div>`).join('')}</div>
  ${preValue!=null&&postValue!=null?`<p><b>${changeText(postValue-preValue)}</b></p>`:''}
  <div class="row">${link(preValue!=null?'تقرير القبلي':'ابدأ القبلي','pre','secondary small')}${link(postValue!=null?'تقرير البعدي':'ابدأ البعدي','post','secondary small')}</div></section>`;
}

function tree() {
  const count=stations.filter(s=>progress(state,s.id)===100).length;
  return `<section class="panel tree-panel" data-growth="${count}"><div class="tree-stage" role="img" aria-label="شجرة الطالب، أتقنت ${n(count)} محطات"><span class="soil"></span><span class="stem"></span>${Array.from({length:count+1},(_,i)=>`<span class="tree-leaf tree-leaf-${i}">${i>0?icon('fruit'):''}</span>`).join('')}</div><div><h2>شجرتي تنمو</h2><p>أتقنت ${n(count)} من ٥ محطات. أنجز التدريب والتقويم لتكبر شجرتك.</p></div></section>`;
}

function progressPage() {
  const achieved=certified(state);
  const review=stations.filter(s=>rating(state,s.id)!=null&&rating(state,s.id)<80);
  return `<div class="shell">${subtitle(state.name?'إنجاز '+esc(state.name):'لوحة إنجازي','تابع رحلتك، وانظر إلى نمو مهاراتك وشجرتك.','تقدّم الوحدة')}
    <div class="stats">${stat('target',pc(unit(state)),'إكمال الوحدة','sky')}${stat('star',n(totalStars()),'النجوم','gold')}${stat('sprout',n(seedCount()),'البذور','mint')}${stat('fruit',n(fruitCount()),'الثمار','rose')}</div>
    <div class="dashboard-layout">
      <div>${graph()}${state.exams.pre&&state.exams.post?`<section class="panel"><h2>المقارنة حسب المهارة</h2><div class="table-wrap"><table><thead><tr><th>المهارة</th><th>القبلي</th><th>البعدي</th><th>التغيّر</th></tr></thead><tbody>${stations.map(s=>{const before=s.id==='writing'?state.exams.pre.writing:state.exams.pre.skills[s.id];const after=s.id==='writing'?state.exams.post.writing:state.exams.post.skills[s.id];return `<tr><th scope="row">${s.id==='writing'?'الخط (ذاتي)':s.skill}</th><td>${pc(before)}</td><td>${pc(after)}</td><td>${changeText(after-before)}</td></tr>`;}).join('')}</tbody></table></div></section>`:''}
      <section class="panel"><h2>مستواي في كل مهارة</h2><div class="skill-list">${stations.map(s=>{const score=rating(state,s.id);return `<div><span class="mini-icon ${s.color}">${icon(s.icon)}</span><span><b>${s.skill}</b><small>${score==null?'بانتظار التقييم':paths[level(score)]}${s.id==='writing'?' · تقدير ذاتي في مهمة الخط':''}</small></span>${score==null?'<span>—</span>':bar(score,'مستوى '+s.skill)}${link('المحطة','lesson/'+s.id,'secondary small')}</div>`;}).join('')}</div></section>
      <section class="panel"><h2>ماذا أفعل الآن؟</h2>${review.length?`<ul>${review.map(s=>`<li><a href="#practice/${s.id}">${s.name}</a> · ${paths[level(rating(state,s.id))]} · ${s.hint}</li>`).join('')}</ul>`:state.exams.pre?'<p>جرّب أنشطة الإثراء، وأكمل المحطات والاختبار البعدي إن بقي منها شيء.</p>':'<p>ابدأ الاختبار القبلي حتى تحصل على توصيات تناسب مهاراتك.</p>'}</section>
      </div><aside>
      ${tree()}
      <section class="panel"><h2>شاراتي</h2><div class="badge-list">${[...stations.map(s=>[s.badge,progress(state,s.id)===100]),['حارس بستان الضاد',achieved]].map(([label,earned])=>`<div class="${earned?'earned':''}">${icon('trophy')} <span>${label}</span><small>${earned?'تحققت':'لم تتحقق'}</small></div>`).join('')}</div></section>
      <section class="panel"><h2>شهادة الإتمام</h2><p>أكمل القبلي وأتقن المحطات الخمس، وحقّق ٨٠٪ فأكثر في البعدي ومعيارين على الأقل في مهمة خطه.</p>${achieved?link('عرض الشهادة','certificate','primary','print'):''}</section>
      </aside>
    </div>${button('إعادة ضبط التقدم','reset','danger','retry')}</div>`;
}

function certificate() {
  if(!certified(state)) return `<div class="shell narrow">${subtitle('شهادة الإتمام','تُتاح الشهادة عند تحقيق معايير الإنجاز.')}${link('عرض المعايير','progress')}</div>`;
  return `<div class="shell narrow"><div class="row print-controls">${link('لوحة الإنجاز','progress')}${button('اطبع الشهادة','print','primary','print')}</div>
  <section class="certificate"><div class="big-icon">${icon('trophy')}</div><p>رحلة في بستان الضاد</p><h1>شهادة إتمام</h1><p>تُمنح إلى</p><h2>${esc(state.name||'متعلّم بستان الضاد')}</h2><p>لإتمام الوحدة الأولى «عظمة الخالق» وإتقان المحطات اللغوية الخمس.</p><p>اللغة العربية · الصف الخامس الأساسي · المنهاج الفلسطيني</p><p>${new Intl.DateTimeFormat('ar-PS',{dateStyle:'long',timeZone:'Asia/Hebron'}).format(state.exams.post.date)}</p></section></div>`;
}

function about() {
  const stages=[
    ['التحليل','حدّد المشروع الحاجة إلى استدراك القراءة والنحو والإملاء والخط والتعبير لدى طلبة الصف الخامس بعد الحرب والانقطاع المتكرر. يقيس التشخيص البداية في كل مهارة.'],
    ['التصميم','صيغت أهداف قابلة للملاحظة لكل محطة، ونُظّمت الأنشطة من التمهيد إلى الشرح ثم التدريب والتقويم. يقيس الاختباران المهارات نفسها بأسئلة مختلفة.'],
    ['التطوير','حُوّلت أمثلة الوحدة إلى أنشطة تصنيف ومطابقة وترتيب وإملاء، مع رسومات أصلية ولوحة خط ونصوص صوتية تعليمية.'],
    ['التنفيذ','التطبيق متجاوب ويعمل على استضافة ثابتة مجانية. يحفظ التقدم محليًا ويخزّن موارده الأساسية للاستخدام دون اتصال بعد تحميلها.'],
    ['التقويم','يقارن التطبيق القبلي والبعدي، ويُحدّث مستوى كل مهارة بعد التدريب والتقويم. يراجع الطالب خطّه وفق ثلاثة معايير، وتتوفر شهادة عند تحقيق الشروط.']
  ];
  const strategies=[
    ['التعلم باللعب','تجمع ثمرة عند إكمال اللعبة ونجومًا عند إتقان المحطات.','games'],
    ['التعلم التكيفي','يختار أحدث تقييم أحد ثلاثة بنوك مختلفة لكل مهارة.','map'],
    ['التعلم الذاتي','تختار ترتيب المحطات، وتعود إلى آخر نقطة على جهازك.','home'],
    ['التعلم للإتقان','يمكن مراجعة الدرس وإعادة التقويم، وتُستكمل المحطة عند بلوغ ٨٠٪.','progress'],
    ['التعلم بالوسائط المتعددة','تربط محطة القراءة صور النعم بالآيات، ويوضح مرسم الخط اتجاه الكتابة بنموذج متحرك.','lesson/writing'],
    ['حل المشكلات','تختار كلمة تناسب السياق، وترتّب أحداثًا في جمل، وتستنتج منافع النعم من أدلة النص.','lesson/expression']
  ];
  return `<div class="shell narrow about">${subtitle('عن المشروع',academic,'رحلة في بستان الضاد')}
  <section class="panel"><h2>المشكلة والفئة المستهدفة</h2><p>يساعد المشروع طلبة الصف الخامس في المنهاج الفلسطيني على استدراك المهارات اللغوية التي تأثرت بالحرب والانقطاع المتكرر عن التعليم. يتعلّم الطالب على قدر سرعته، ويستأنف تقدمه دون تسجيل حساب.</p><h3>الأهداف</h3><ul>${stations.map(s=>`<li>${s.goal}</li>`).join('')}</ul><p>${course}، الوحدة الأولى «عظمة الخالق».</p></section>
  <section class="panel"><h2>نموذج ADDIE في التطبيق</h2><dl class="academic-list">${stages.map(([label,body])=>`<div><dt>${label}</dt><dd>${body}</dd></div>`).join('')}</dl></section>
  <section class="panel"><h2>استراتيجيات التدريس</h2><dl class="academic-list">${strategies.map(([label,body,id])=>`<div><dt><a href="#${id}">${label}</a></dt><dd>${body}</dd></div>`).join('')}</dl></section>
  <section class="panel"><h2>أدوات المشروع وتكلفته</h2><ul><li>ChatGPT وCodex للصياغة التربوية وبناء التطبيق والتصحيح والتكيّف.</li><li>ImageGen للرسوم الأصلية في البستان والدروس.</li><li>استُخدم نموذج Nabra-82M لإنتاج المقاطع التعليمية بالفصحى، وحُفظت ملفاتها داخل التطبيق. تعذّر التوليد عبر ElevenLabs بسبب نفاد رصيد الحساب.</li><li>رفيق الضاد مساعد تعليمي يعتمد على قواعد محلية وقاعدة معرفة مرتبطة بالوحدة.</li></ul><p>يستخدم التطبيق استضافة ثابتة وتخزينًا محليًا، ويعمل دون اشتراك أو قاعدة بيانات مدفوعة. حقل الاسم اختياري. يمكن استخدام اسم مستعار، وتبقى المدخلات على الجهاز.</p></section>
  <section class="panel"><h2>بيانات العرض الأكاديمي</h2><p>تُحفظ هذه الحقول على جهازك.</p><div class="form-grid">${[['student','اسم الطالبة'],['university','الجامعة'],['course','المساق'],['supervisor','المشرف الأكاديمي']].map(([id,label])=>`<label class="field">${label}<input data-academic="${id}" maxlength="100" value="${esc(state.forms[id])}"></label>`).join('')}</div></section>
  <section class="panel"><h2>المصادر</h2><p>كتاب اللغة العربية للصف الخامس الأساسي، الجزء الأول، وزارة التربية والتعليم الفلسطينية، الطبعة الثالثة، ٢٠٢٠، ص ٦–١٢. نص الآيات بالرسم العثماني من Quran JSON (Tanzil).</p><p>تلاوة الشيخ محمود خليل الحصري من المصحف المعلّم تُبث مباشرة عبر مؤسسة القرآن عند طلبها. <a href="https://api-docs.quran.foundation/legal/developer-terms/#31-acceptable-use" target="_blank" rel="noopener noreferrer">شروط استخدام التسجيلات</a></p></section></div>`;
}

const faqTopics = [/اسم|فعل|حرف|نحو/,/لام|شمس|قمر|املاء/,/جيم|حاء|نسخ|خط/,/فراغ|جملة|تعبير|عنوان/,/اي[ةات]|مفردات|معنى|قراءة|النحل/];
function understandQuestion(value) {
  const query = normalize(value).replace(/[أإآ]/g,'ا');
  const word = vocab.find(([label])=>{
    const term = normalize(label).replace(/[أإآ]/g,'ا');
    return query.includes(term) || query.split(/[^\p{L}]+/u).includes(term.replace(/^ال/,''));
  });
  if(word) return {text:'«'+word[0]+'» تعني '+word[1],audio:''};
  const topic = faqTopics.findIndex(pattern=>pattern.test(query));
  if(topic!==-1) return {text:faqs[topic][1],audio:'faq-'+topic};
  return {text:'جرّب سؤالًا عن أقسام الكلمة، أو اللام الشمسية والقمرية، أو الجيم والحاء، أو مفردات الآيات، أو إكمال الجمل.',audio:''};
}

function assistantBody() {
  const ongoing=station??active?.skill;
  const advice=isExam()?'اقرأ كل سؤال بهدوء. يمكنك الرجوع إلى السؤال السابق، ثم عرض التقرير بعد التسليم.':
    ongoing?ongoing.hint+' '+(
      level(rating(state,ongoing.id))===0?'ابدأ بالمثال المبسّط في التدريب العلاجي.':
      level(rating(state,ongoing.id))===2?'جرّب تحدّي الإثراء بعد المراجعة.':'استعن بتلميحات التدريب الموجّه عند الحاجة.'
    ):state.exams.pre?'أقترح البدء بـ '+stationFor(nextStation(state)).name+' بناءً على أحدث نتائجك.':'ابدأ بالاختبار القبلي كي أقترح لك محطة تناسبك.';
  const selected=faqs.find(([q])=>q===currentFaq);
  const cue=isExam()?'guide-exam':ongoing?'hint-'+ongoing.id:state.exams.pre?'guide':'guide-start';
  return `<div class="assistant-intro"><img src="assets/mascot.webp" alt="رفيق الضاد، شخصية ذات أوراق خضراء" width="66" height="66"><div><p>${advice}</p>${sound(cue,'اسمع الإرشاد',true)}</div></div>
    ${isExam()?'':`<div class="faq"><h3>كيف أساعدك؟</h3>
    <form id="ask-companion"><label class="field">سؤالك عن الوحدة<input name="query" required maxlength="100" placeholder="مثلًا: ما معنى الفلك؟"></label>
    <button type="submit" class="btn secondary small">اسأل رفيق الضاد</button></form>
    <div id="companion-answer" aria-live="polite"></div>${faqs.map(([q],i)=>`<button type="button" class="btn secondary small" data-act="faq/${i}" aria-pressed="${q===currentFaq}">${q}</button>`).join('')}
    ${selected?`<div class="example" role="status"><p>${selected[1]}</p>${sound('faq-'+faqs.indexOf(selected),'اسمع الشرح',true)}</div>`:''}</div>
    <div class="row">${ongoing?link('تدريب '+ongoing.skill,'practice/'+ongoing.id,'primary small','arrow'):link(state.exams.pre?'المحطة المقترحة':'ابدأ التشخيص',state.exams.pre?'lesson/'+nextStation(state):'pre','primary small','arrow')}</div>`}
    <small>مساعد تعليمي قائم على قواعد ومعرفة محلية بالوحدة.</small>`;
}
function openModal(titleText,body) {
  modal.innerHTML=`<div class="dialog-head"><h2 id="dialog-title">${titleText}</h2><form method="dialog"><button type="submit" class="icon-btn" aria-label="إغلاق">${icon('close')}</button></form></div>${body}`;
  if(!modal.open) modal.showModal();
}

function remedial() {
  if(!active || active.type==='exam') return;
  const {skill,q}=active;
  const options=practice[skill.id][0].filter(item=>item!==q);
  const item=options[0];
  openModal('خطوة علاجية',`<p>${skill.example}</p><h3>${esc(item.prompt)}</h3>
    <div class="choices">${item.choices.map((choice,i)=>`<button class="option" type="button" data-remedial="${i}">${esc(choice)}</button>`).join('')}</div>
    <p class="feedback" role="status"></p><form method="dialog"><button class="btn secondary">العودة إلى السؤال</button></form>`);
  modal.querySelectorAll('[data-remedial]').forEach(el=>el.onclick=()=>{
    const ok=correct(item,Number(el.dataset.remedial));
    const status=modal.querySelector('.feedback');
    status.textContent=ok?'حسنًا! '+item.why:'أعد قراءة المثال، ثم جرّب خيارًا آخر.';
    status.className='feedback '+(ok?'good':'helpful');
  });
}

function resetDialog() {
  openModal('إعادة ضبط التقدم',`<p>سيُحذف الاسم والتقدم والنتائج المحفوظة وبيانات العرض من هذا المتصفح. هل تريد المتابعة؟</p>
  <div class="row">${button('احذف التقدم','reset-confirm','danger','retry')}<form method="dialog"><button class="btn secondary">إلغاء</button></form></div>`);
}

function currentRoute() {
  const hash=location.hash.slice(1);
  if (!hash||hash==='content') return route||'home';
  const [type,id,extra]=hash.split('/');
  if (extra!==undefined) return 'home';
  if(['home','goals','map','games','progress','pre','post','about','certificate'].includes(type)&&id===undefined) return type;
  if(['lesson','practice','mastery'].includes(type)&&stationFor(id)) return hash;
  if(type==='game'&&games[Number(id)]&&String(Number(id))===id) return hash;
  return 'home';
}
function visit() {
  if(location.hash==='#content') {main.focus();return;}
  if(modal.open) modal.close();
  stop();
  conceptAnimations.forEach(animation=>animation.cancel());
  conceptAnimations=[];
  main.querySelector('.recitation audio')?.pause();
  drawer=false;
  currentFaq='';
  route=currentRoute();
  state.route=route;
  if(!['home','about','progress','certificate'].includes(route)) state.resume=route;
  save();
  render();
  window.scrollTo(0,0);
  main.focus({preventScroll:true});
}
function render() {
  active=null;
  const [type,id]=route.split('/');
  station=stationFor(id);
  if(type==='lesson' || ['practice','mastery'].includes(type)) {
    const x=state.skills[id]??={};
    if(!x.opened) {x.opened=true;save();}
  }
  header();
  footer();
  const views={home,goals,map:()=>`<div class="shell inner-map">${mapSection(true)}</div>`,games:gamesPage,progress:progressPage,
    pre:()=>exam('pre'),post:()=>exam('post'),about,certificate,lesson:()=>lesson(station),
    game:()=>activityPage(type,id),practice:()=>activityPage(type,id),mastery:()=>activityPage(type,id)};
  main.innerHTML=views[type]();
  document.title=(main.querySelector('h1')?.textContent??'خريطة البستان')+' | بستان الضاد';
  if(route==='game/3') bindMatching();
  if(active) bindQuestion(main.querySelector('.activity'),active.q,active.session,()=>{
    if(active.type==='exam') active.d.answers[active.session.index]=active.session.value;
    save();
  });
  const canvas=main.querySelector('[data-board]');
  if(canvas) {
    const boardId=canvas.dataset.board;
    bindBoard(canvas,state.drawings[boardId],strokes=>{state.drawings[boardId]=strokes;save();},(checks,saved)=>{
      if(boardId.startsWith('exam-')) state.drafts[route].lineChecks=checks;
      else if(boardId==='game-writing') {
        state.forms.gameLine=checks;
        if(saved) {state.games[7]=true;announce('جمعت ثمرة جديدة.');}
      } else {
        const skill=state.skills.writing;
        skill.lineChecks=checks;
        if(saved) {
          skill.lineSaved=true;
          if(skill.knowledgeBest>=80 && checks.filter(Boolean).length>=2) skill.best=Math.max(skill.best??0,skill.knowledgeBest);
        }
      }
      save();
      header();
    });
  }
  const reciter=main.querySelector('.recitation');
  if(reciter) bindRecitation(reciter,{muted:()=>state.muted,stopLesson:stop,showVerse:id=>{
    main.querySelectorAll('[data-verse]').forEach(verse=>verse.classList.toggle('verse-playing',Number(verse.dataset.verse)===id));
  }});
  if(storageError) main.insertAdjacentHTML('afterbegin','<p class="shell media-note">الحفظ المحلي غير متاح. تبقى رحلتك الحالية مفتوحة حتى تغادر الصفحة.</p>');
}

function rerenderQuestion(focus='#question') {
  const y=window.scrollY;
  render();
  window.scrollTo(0,y);
  const target=main.querySelector(focus);
  if(target) {
    if(!target.matches('button,input,a')) target.setAttribute('tabindex','-1');
    target.focus({preventScroll:true});
  }
}

function submitQuestion() {
  if(!active) return;
  const {type,d,q,session,skill}=active;
  if(!valid(q,session.value)) {
    const message=q.kind==='order'?'اختر الكلمات كلها بالترتيب.':'أضف إجابتك قبل المتابعة.';
    session.feedback=message;
    const box=main.querySelector('.feedback');
    box.textContent=message;
    box.classList.add('helpful');
    return;
  }
  if(type==='exam') {
    d.answers[d.index]=session.value;
    d.index++;
    save();
    rerenderQuestion(d.index===active.bank.length?'h1':'#question');
    window.scrollTo(0,0);
    return;
  }
  if(session.success) return;
  feedback(q,session,skill.hint,skill.lesson);
  save();
  rerenderQuestion('.feedback');
}

function advance() {
  if(!active?.session.success) return;
  const {type,id,d,bank,session}=active;
  d.results[d.index]=session.firstCorrect;
  d.index++;
  d.session={};
  if(d.index===bank.length) {
    d.finished=true;
    const score=pct(d.results.filter(Boolean).length,bank.length);
    if(type==='game') state.games[id]=true;
    else {
      const skill=state.skills[id];
      skill.score=score;
      skill.date=Date.now();
      if(type==='practice') skill.practice=true;
      else if(id==='writing'){
        skill.knowledgeBest=Math.max(skill.knowledgeBest??0,score);
        if(skill.lineSaved&&skill.lineChecks.filter(Boolean).length>=2) skill.best=Math.max(skill.best??0,score);
      } else skill.best=Math.max(skill.best??0,score);
      const other=state.attempts['practice/'+id];
      if(type==='mastery'&&other&&other.tier!==level(score)) delete state.attempts['practice/'+id];
    }
  }
  save();
  rerenderQuestion(d.finished?'h1':'#question');
  window.scrollTo(0,0);
}

function mediaAction(action,el) {
  const group=el.closest('[data-sound]');
  if (!group) return;
  const status=message=>{group.querySelector('.audio-status').textContent=message;announce(message);};
  if(state.muted) {status('الصوت مكتوم. يمكنك تفعيله من أعلى الصفحة.');return;}
  const liveRecitation=main.querySelector('.recitation audio');
  if(liveRecitation&&!liveRecitation.paused) {status('أوقف التلاوة قبل تشغيل شرح صوتي.');return;}
  if(action==='audio-pause') pauseAudio(group.dataset.sound,status);
  else if(action==='audio-repeat') replay(group.dataset.sound,status);
  else play(group.dataset.sound,status);
}

let conceptAnimations=[];
function concept(action,el) {
  const deck=el.closest('.panel').querySelector('[data-demo]');
  if(action==='concept-pause'&&conceptAnimations.length) {
    for (const animation of conceptAnimations) {
      if(animation.playState==='paused') animation.play();
      else if(animation.playState==='running') animation.pause();
    }
    return;
  }
  const favorite=matchMedia('(prefers-reduced-motion: reduce)').matches;
  conceptAnimations.forEach(a=>a.cancel());
  conceptAnimations=Array.from(deck.children,(child,i)=>child.animate([
    {backgroundColor:'transparent',transform:'none'},
    {backgroundColor:'#cdeccc',transform:favorite?'none':'translateY(-4px)'},
    {backgroundColor:'transparent',transform:'none'}
  ],{duration:favorite?1:1250,delay:favorite?0:i*650,fill:'backwards'}));
  announce(deck.dataset.demo==='grammar'?'شجر اسم، أنزل فعل، ومن حرف.':'تكتب اللام في الشمس والقمر، وتُلفظ في القمر.');
}

function handle(action,el) {
  if(action.startsWith('audio-')) {mediaAction(action,el);return;}
  if(action.startsWith('concept-')) {concept(action,el);return;}
  if(action.startsWith('faq/')) {
    currentFaq=faqs[Number(action.split('/')[1])][0];
    openModal('رفيق الضاد',assistantBody());
    modal.querySelector('[aria-pressed="true"]')?.focus();
    return;
  }
  switch(action) {
    case 'start': location.hash=state.resume||'goals'; break;
    case 'menu': drawer=!drawer; header(); $('header').querySelector('.mobile-menu').focus(); break;
    case 'mute': state.muted=!state.muted; if(state.muted) {stop();main.querySelector('.recitation audio')?.pause();} save(); header(); $('header').querySelector('.sound-toggle').focus(); break;
    case 'exam-start': state.drafts[route].started=true;save();rerenderQuestion();break;
    case 'exam-back': state.drafts[route].index--;save();rerenderQuestion();break;
    case 'previous': active.d.index--;save();rerenderQuestion();break;
    case 'submit': submitQuestion(); break;
    case 'remedial': remedial();break;
    case 'hint': {
      active.session.feedback=active.skill.hint;
      save();rerenderQuestion('.feedback');break;
    }
    case 'advance': advance(); break;
    case 'match-reset': delete state.attempts[route];save();rerenderQuestion('h1');break;
    case 'activity-reset': delete state.attempts[route]; save();rerenderQuestion();break;
    case 'exam-submit': {
      const draft=state.drafts[route];
      if(!draft.lineDone) {$('exam-status').textContent='أكّد أنك كتبت النموذج وقارنته قبل التسليم.';return;}
      const table=route==='pre'?pre:post;
      state.exams[route]=report(table,draft.answers,{score:pct(draft.lineChecks.filter(Boolean).length,3)});
      delete state.drafts[route];
      for(const s of stations) {
        const k='practice/'+s.id;
        if(state.attempts[k]?.tier!==level(rating(state,s.id))) delete state.attempts[k];
      }
      save();rerenderQuestion('h1');window.scrollTo(0,0);break;
    }
    case 'reset': resetDialog();break;
    case 'reset-confirm':
      modal.close();state=fresh();save();
      if(route==='home') render();
      else location.hash='home';
      announce('حُذف التقدم وبدأت رحلة جديدة.');break;
    case 'print': window.print();break;
  }
}

modal.addEventListener('submit',event=>{
  if(event.target.id!=='ask-companion' || isExam()) return;
  event.preventDefault();
  stop();
  const {text,audio}=understandQuestion(new FormData(event.target).get('query'));
  modal.querySelector('#companion-answer').innerHTML='<div class="example"><p>'+esc(text)+'</p>'+
    (audio?sound(audio,'اسمع الشرح',true):'')+'</div>';
});

document.addEventListener('click',event=>{
  const el=event.target.closest('[data-act]');
  if(el) handle(el.dataset.act,el);
  const anchor=event.target.closest('a[href^="#"]');
  if(anchor && modal.open) modal.close();
  if(anchor&&anchor.hash===location.hash&&anchor.hash!=='#content') {
    drawer=false;header(); main.focus();window.scrollTo(0,0);
  }
});
document.addEventListener('input',event=>{
  const el=event.target;
  if(el.id==='student-name') state.name=el.value.trim();
  else if(el.id==='exam-line-done') state.drafts[route].lineDone=el.checked;
  else if(el.dataset.academic) state.forms[el.dataset.academic]=el.value;
  else if(el.dataset.notes) state.notes[el.dataset.notes]=el.value;
  else return;
  save();
});
document.addEventListener('keydown',event=>{
  if(event.key==='Enter'&&event.target.id==='student-name') {event.preventDefault();handle('start',event.target);}
  if(event.key==='Enter'&&event.target.id==='dictation') {event.preventDefault();submitQuestion();}
});
$('companion').onclick=()=>openModal('رفيق الضاد',assistantBody());
modal.addEventListener('close',()=>{currentFaq='';stop();});
window.addEventListener('hashchange',visit);
visit();
if('serviceWorker' in navigator) navigator.serviceWorker.register('./sw.js',{updateViaCache:'none'}).catch(()=>{});
