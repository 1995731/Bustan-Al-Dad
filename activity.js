import {icon} from './icons.js';
import {correct} from './engine.js';

export const esc = value => String(value??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
export const n = x=>Number(x).toLocaleString('ar',{numberingSystem:'arab'});
export const pc = x=>n(x)+'٪';
export const button = (label,action,style='secondary',symbol='')=>`<button type="button" class="btn ${style}" data-act="${action}">${symbol?icon(symbol):''}${label}</button>`;
export const link = (label,route,style='secondary',symbol='')=>`<a class="btn ${style}" href="#${route}">${symbol?icon(symbol):''}${label}</a>`;
export const bar = (x,label='التقدم')=>`<div class="progress"><progress aria-label="${label}" max="100" value="${x}"></progress><span>${pc(x)}</span></div>`;
export const sound = (value,label='استمع',compact=false)=>`<div class="audio-group ${compact?'compact':''}" data-sound="${esc(value)}">
  ${button(label,'audio-play','secondary small','volume')}
  <button type="button" data-act="audio-pause" class="icon-btn" aria-label="إيقاف مؤقت أو متابعة" title="وقفة / متابعة">${icon('pause')}</button>
  <button type="button" data-act="audio-repeat" class="icon-btn" aria-label="تكرار الصوت" title="تكرار الصوت">${icon('retry')}</button>
  <span class="audio-status" role="status"></span></div>`;

function orderMarkup(q,answer) {
  const order=Array.isArray(answer)?answer:[];
  const shuffled=[...q.choices.keys()].sort((a,b)=>((a*11+7)%9)-((b*11+7)%9));
  return `<div class="sentence" aria-label="الجملة الحالية">${order.length?order.map(i=>`<button type="button" data-remove="${i}" aria-label="أزل ${esc(q.choices[i])}">${esc(q.choices[i])}</button>`).join(''):'<span>انقر الكلمات بالترتيب هنا.</span>'}</div>
  <div class="tiles" aria-label="الكلمات المتاحة">${shuffled.filter(i=>!order.includes(i)).map(i=>`<button type="button" data-choice="${i}">${esc(q.choices[i])}</button>`).join('')}</div>`;
}
function choices(q,answer) {
  const design=['sort','fruit','match'].includes(q.kind)?q.kind:'choice';
  return `<div class="choices ${design}" role="group" aria-label="خيارات السؤال">${q.choices.map((x,i)=>`<button type="button" class="option" data-choice="${i}" aria-pressed="${i===answer}">${icon(design==='sort'?'basket':design==='fruit'?'fruit':design==='match'?'leaf':'check')} <span>${esc(x)}</span></button>`).join('')}</div>`;
}
export function question(q,session,{exam=false,allowHint=false,next='',previous=false,hero='',section=''}={}) {
  const value=session.value;
  const word=q.token??q.prompt.match(/«([^»]+)»/)?.[1];
  const token=q.kind==='sort'&&!exam&&word?`<div class="sort-instructions"><div class="sort-token" draggable="${!session.success}">${icon(q.skill==='grammar'?'fruit':'leaf')} ${esc(word)}</div><span>اسحب البطاقة إلى السلة أو اختر السلة بالنقر.</span></div>`:'';
  return `<section class="panel activity" aria-labelledby="question">
    <div class="row spread"><span class="pill">${esc(section)}</span><span class="subtle">${n(session.index+1)} / ${n(session.total)}</span></div>
    ${bar((session.index/session.total)*100,'تقدم النشاط')}
    ${hero}
    <h2 id="question" tabindex="-1">${esc(q.prompt)}</h2>
    ${q.audio?sound(q.audio,'استمع إلى الكلمة'):''}
    <div data-response>${token}${q.kind==='order'?orderMarkup(q,value):q.kind==='dictation'?`<label class="field">إجابتك<input id="dictation" type="text" autocomplete="off" spellcheck="false" value="${esc(value)}" placeholder="اكتب الكلمة هنا"></label>`:choices(q,value)}</div>
    <div class="feedback ${session.success?'good':session.feedback?'helpful':''}" role="status">${session.feedback?icon(session.success?'check':'help')+'<span>'+esc(session.feedback)+'</span>':''}</div>
    ${!exam&&session.feedback&&!session.success&&session.misses>1?button('جرّب مثالًا علاجيًا','remedial','secondary small','leaf'):''}
    ${!exam&&session.feedback?sound(session.success?'success':'support','استمع إلى الإرشاد',true):''}
    <div class="row controls">
     ${session.success?button(next||'السؤال التالي','advance','primary','arrow'):button(exam?(next||'التالي'):'تحقّق من إجابتي','submit','primary',exam?'arrow':'check')}
     ${allowHint&&!session.success?button('تلميح','hint','secondary','help'):''}
     ${previous?button('السؤال السابق','previous','secondary','back'):''}
    </div>
  </section>`;
}

export function bindQuestion(node,q,session,onChange) {
  const response=node.querySelector('[data-response]');
  if (session.success) response.querySelectorAll('button,input').forEach(x=>x.disabled=true);
  if(q.kind==='sort' && response.querySelector('.sort-token') && !session.success) {
    const token=response.querySelector('.sort-token');
    token.addEventListener('dragstart',event=>event.dataTransfer.setData('application/x-bustan-tile','station-word'));
    response.querySelectorAll('[data-choice]').forEach(el=>{
      el.addEventListener('dragover',event=>event.preventDefault());
      el.addEventListener('drop',event=>{
        event.preventDefault();
        if(event.dataTransfer.getData('application/x-bustan-tile')==='station-word') el.click();
      });
    });
  }
  response.oninput=event=>{
    if(event.target.id!=='dictation') return;
    session.value=event.target.value;
    onChange();
  };
  response.onclick=event=>{
    const action=event.target.closest('[data-choice],[data-remove]');
    if (!action || session.success) return;
    if (q.kind==='order') {
      session.value ??= [];
      if (action.hasAttribute('data-remove')) session.value=session.value.filter(i=>i!==Number(action.dataset.remove));
      else session.value=[...session.value,Number(action.dataset.choice)];
      response.innerHTML=orderMarkup(q,session.value);
      (response.querySelector('.tiles button')||response.querySelector('.sentence button'))?.focus();
    } else {
      session.value=Number(action.dataset.choice);
      response.querySelectorAll('[data-choice]').forEach(x=>x.setAttribute('aria-pressed',x===action));
    }
    onChange();
  };
}

export const valid = (q,value)=>q.kind==='order'?value?.length===q.choices.length:q.kind==='dictation'?!!value?.trim():typeof value==='number';

export function feedback(q,session,hint,explanation) {
  const ok=correct(q,session.value);
  if (!session.checked) session.firstCorrect=ok;
  session.checked=true;
  session.misses=(session.misses??0)+Number(!ok);
  session.success=ok;
  session.feedback=ok?['أحسنت! ','عمل رائع! ','أجدتَ الاختيار. '][session.index%3]+q.why:
    session.misses>1?'لنأخذ خطوة أبسط. '+explanation+' '+hint:'جرّب مرة أخرى. '+hint;
}
