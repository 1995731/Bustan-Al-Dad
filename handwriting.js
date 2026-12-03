import {icon} from './icons.js';

const forms = ['ج','ح','جـ','حـ','ـجـ','ـحـ','ـج','ـح'];

export function board(id, model='ج ح', options={}) {
  const {checks=[], saved=false, exam=false}=options;
  const checkLabels = ['قارنتُ جسم الحرف بنموذج النسخ.','وضعتُ نقطة الجيم وتركتُ الحاء بلا نقطة.','راجعتُ موضع الحرف على السطر واتصاله.'];
  return `<section class="panel board-panel" data-board="${id}">
  <h2>${exam?'مهمة الخط المستقلة':'لوحة الخط'}</h2>
  <p>${exam?'انسخ النموذج على اللوحة أو على ورقة، ثم قارن كتابتك به وحدّد المعايير التي حققتها.':'اختر نموذجًا وتتبّع الحرف. يمكنك استخدام الفأرة أو لمس اللوحة أو التحرك بالأسهم واستخدام المسافة لرفع القلم وخفضه.'}</p>
  ${exam?'':'<div class="row calligraphy-forms" aria-label="أشكال الحرفين">'+forms.map((x,i)=>`<button type="button" data-form="${x}" aria-label="${['جيم مفردة','حاء مفردة','جيم أولية','حاء أولية','جيم وسطية','حاء وسطية','جيم متطرفة','حاء متطرفة'][i]}">${x}</button>`).join('')+'</div>'}
  <p class="copy-model">نموذج النسخ <b>${model}</b></p>
  ${exam?'':`<div class="demo">
   <div><h3>اتجاه الكتابة</h3><p data-directions>ابدأ من اليمين في الجزء العلوي، ثم اسحب الخط يسارًا؛ انزل بالقوس أسفل السطر في الشكل المفرد أو المتطرف، وأضف نقطة الجيم.</p>
   <div class="row"><button class="btn secondary small" type="button" data-animate="play">${icon('play')} حرّك النموذج</button><button class="btn secondary small" type="button" data-animate="pause">${icon('pause')} وقفة / متابعة</button></div></div>
   <svg class="trace-demo" viewBox="0 0 200 120" role="img" aria-label="رسم مبسّط يبيّن اتجاه كتابة جسم الحرف">
    <path d="M8 48h182" stroke="#b1c7b5" stroke-dasharray="4 5"/><path class="trace-shadow" d="M151 26 Q135 16 123 27 Q105 40 76 48 Q113 46 128 48 Q92 53 80 73 Q69 98 117 102 Q139 103 153 91"/>
    <path class="trace-line" pathLength="1" d="M151 26 Q135 16 123 27 Q105 40 76 48 Q113 46 128 48 Q92 53 80 73 Q69 98 117 102 Q139 103 153 91"/>
    <circle cx="114" cy="78" r="3.8" class="trace-dot"/>
   </svg>
  </div>`}
  <canvas tabindex="0" aria-label="لوحة رسم الحرف. سهم للحركة، ومسافة لتبديل وضع القلم، ويمكن استخدام ورقة بدلًا من الرسم" width="720" height="245"></canvas>
  <div class="row board-actions"><button type="button" class="btn secondary small" data-clear>${icon('retry')} امسح وأعد المحاولة</button><span class="subtle" role="status" data-board-status>${saved?'حُفظ التقويم الذاتي.':'قارن: الجسم، النقطة، السطر والاتصال.'}</span></div>
  <fieldset><legend>التقويم الذاتي</legend>
   ${checkLabels.map((x,i)=>`<label class="checkline"><input type="checkbox" data-linecheck="${i}" ${checks[i]?'checked':''}> ${x}</label>`).join('')}
  </fieldset>
  ${exam?'':`<button type="button" class="btn primary small" data-save-line>${icon('check')} احفظ المقارنة</button>`}
  <small>النتيجة تقديرك الذاتي لجودة الكتابة.</small>
  </section>`;
}

export function bindBoard(node, stored, onSave, onChecks) {
  const canvas=node.querySelector('canvas');
  const ctx=canvas.getContext('2d');
  let model=node.querySelector('.copy-model b').textContent;
  let strokes=stored??[];
  let cursor=[520,91];
  let keyboardPen=false;
  let pointer=null;
  let keyMode=false;
  const status=node.querySelector('[data-board-status]');
  const readChecks=()=>Array.from(node.querySelectorAll('[data-linecheck]'),x=>x.checked);
  function draw() {
    ctx.clearRect(0,0,720,245);
    ctx.strokeStyle='#b7ccba';
    ctx.setLineDash([9,10]);
    ctx.beginPath();
    ctx.moveTo(12,136);
    ctx.lineTo(708,136);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.font='110px Amiri, serif';
    ctx.textAlign='center';
    ctx.fillStyle='#c1d3c5';
    ctx.fillText(model,360,136,680);
    ctx.strokeStyle='#246045';
    ctx.fillStyle='#246045';
    ctx.lineWidth=5;
    ctx.lineCap='round';
    ctx.lineJoin='round';
    for (const stroke of strokes) {
      if (stroke.length===1) {
        ctx.beginPath(); ctx.arc(...stroke[0],2.5,0,2*Math.PI);ctx.fill();continue;
      }
      ctx.beginPath();
      ctx.moveTo(...stroke[0]);
      for (const point of stroke.slice(1)) ctx.lineTo(...point);
      ctx.stroke();
    }
    if(keyMode) {
      ctx.strokeStyle=keyboardPen?'#27593e':'#875113';
      ctx.lineWidth=2;
      ctx.beginPath();ctx.arc(...cursor,7,0,2*Math.PI);ctx.stroke();
    }
  }
  function coord(ev) {
    const rect=canvas.getBoundingClientRect();
    return [Math.round((ev.clientX-rect.left)*720/rect.width),Math.round((ev.clientY-rect.top)*245/rect.height)];
  }
  function addPoint(point) {
    const line=strokes.at(-1);
    if (line.length<800) line.push(point);
    draw();
  }
  function begin(point) {
    if (strokes.length>=100) strokes=strokes.slice(-99);
    strokes=[...strokes,[point]];
  }
  canvas.addEventListener('pointerdown',ev=>{
    if (!ev.isPrimary || ev.button!==0) return;
    keyMode=false;
    keyboardPen=false;
    pointer=ev.pointerId;
    canvas.setPointerCapture(pointer);
    begin(coord(ev));
    draw();
  });
  canvas.addEventListener('pointermove',ev=>{if(ev.pointerId===pointer) addPoint(coord(ev));});
  const finish=ev=>{
    if(pointer!==ev.pointerId) return;
    pointer=null;
    onSave(strokes);
  };
  for (const type of ['pointerup','pointercancel','lostpointercapture']) canvas.addEventListener(type,finish);
  canvas.addEventListener('keydown',ev=>{
    const movement={ArrowLeft:[-8,0],ArrowRight:[8,0],ArrowUp:[0,-8],ArrowDown:[0,8]};
    if (ev.key!==' ' && !movement[ev.key]) return;
    ev.preventDefault();
    keyMode=true;
    if (ev.key===' ') {
      if (ev.repeat) return;
      keyboardPen=!keyboardPen;
      if (keyboardPen) begin(cursor);
      else onSave(strokes);
      status.textContent=keyboardPen?'القلم يكتب الآن. استخدم الأسهم.':'القلم مرفوع.';
    } else {
      const [dx,dy]=movement[ev.key];
      cursor=[Math.max(4,Math.min(716,cursor[0]+dx)),Math.max(4,Math.min(241,cursor[1]+dy))];
      if (keyboardPen) addPoint(cursor);
    }
    draw();
  });
  canvas.addEventListener('blur',()=>{if (keyboardPen) onSave(strokes); keyboardPen=false; keyMode=false; draw();});
  node.querySelector('[data-clear]').onclick=()=>{strokes=[];keyboardPen=false;onSave(strokes);draw();status.textContent='اللوحة جاهزة لمحاولة جديدة.';};
  node.querySelectorAll('[data-linecheck]').forEach(input=>input.onchange=()=>onChecks(readChecks(),false));
  const save=node.querySelector('[data-save-line]');
  if(save) save.onclick=()=>{
    if (!readChecks().some(Boolean)) {status.textContent='اختر معيارًا واحدًا على الأقل بعد المقارنة.';return;}
    onChecks(readChecks(),true);
    status.textContent='حُفظ التقويم الذاتي.';
  };
  const demo=node.querySelector('.trace-demo');
  const path=demo?.querySelector('.trace-line');
  let animation;
  function animate() {
    animation?.cancel();
    animation=path.animate([{strokeDashoffset:1},{strokeDashoffset:0}],{duration:matchMedia('(prefers-reduced-motion: reduce)').matches?1:2600,fill:'both'});
  }
  node.querySelectorAll('[data-form]').forEach(btn=>btn.onclick=()=>{
    model=btn.dataset.form;
    node.querySelector('.copy-model b').textContent=model;
    node.querySelectorAll('[data-form]').forEach(x=>x.setAttribute('aria-pressed',x===btn));
    node.querySelector('.trace-dot').hidden=!model.includes('ج');
    const connected=model.endsWith('ـ');
    const body=connected?'M151 26 Q135 16 123 27 Q105 40 76 48 L46 48':'M151 26 Q135 16 123 27 Q105 40 76 48 Q113 46 128 48 Q92 53 80 73 Q69 98 117 102 Q139 103 153 91';
    demo.querySelector('.trace-shadow').setAttribute('d',body);
    path.setAttribute('d',body);
    const dot=demo.querySelector('.trace-dot');
    dot.setAttribute('visibility',model.includes('ج')?'visible':'hidden');
    dot.setAttribute('cy',connected?'66':'78');
    node.querySelector('[data-directions]').textContent=connected?'ابدأ رأس الحرف من اليمين، ثم اسحب يسارًا على السطر نحو الحرف التالي. أضف النقطة إن كان الحرف جيمًا.':'ابدأ الرأس من اليمين، ثم انزل بالقوس أسفل السطر. أضف نقطة الجيم داخل التجويف أسفل رأسها.';
    draw();
    if(strokes.length) status.textContent='ظهر النموذج الجديد. امسح الرسم السابق عند الحاجة.';
  });
  if(demo) {
    node.querySelector('[data-animate="play"]').onclick=animate;
    node.querySelector('[data-animate="pause"]').onclick=()=>{
      if(!animation) {animate();return;}
      if(animation.playState==='running') animation.pause();
      else if(animation.playState==='paused') animation.play();
      else animate();
    };
  }
  draw();
  document.fonts?.ready.then(draw);
}
