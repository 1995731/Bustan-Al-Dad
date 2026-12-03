import {button, n} from './activity.js';

const first = 5;
const last = 14;
const source = 'https://quran.com/ar/reciters/12/an-nahl';
// Official Quran Foundation recording URLs. Stream directly from the audio host.
const audioBase = 'https://mirrors.quranicaudio.com/everyayah/Husary_Muallim_128kbps/';

export function recitationPanel() {
  const verses = Array.from({length:last-first+1},(_,i)=>first+i);
  return `<section class="recitation reading-listen" aria-labelledby="recitation-title">
    <div class="recitation-heading">
      <span class="mini-icon mint" aria-hidden="true">۞</span>
      <div><h3 id="recitation-title">المصحف المعلّم · محمود خليل الحصري</h3>
      <p>سورة النحل، الآيات ٥–١٤ · رواية حفص عن عاصم</p></div>
    </div>
    <div class="row recitation-controls">
      <label class="recitation-select">المقطع <select data-ayah-select><option value="">جميع آيات الدرس</option>${verses.map(id=>`<option value="${id}">الآية ${n(id)}</option>`).join('')}</select></label>
      ${button('شغّل التلاوة','recite-play','primary small','play')}
      ${button('وقفة','recite-pause','secondary small','pause')}
      ${button('إيقاف','recite-stop','secondary small','close')}
      <label class="checkline"><input type="checkbox" data-repeat> تكرار</label>
    </div>
    <audio preload="none"></audio>
    <p data-recitation-status role="status"></p>
    <p>يحتاج التشغيل إلى الإنترنت. التسجيل الأصلي عبر <a href="${source}" data-audio-source target="_blank" rel="noopener noreferrer">مؤسسة القرآن · Quran.com</a>.</p>
  </section>`;
}

export function bindRecitation(panel, {muted, stopLesson, showVerse}) {
  const audio = panel.querySelector('audio');
  const selection = panel.querySelector('[data-ayah-select]');
  const repeat = panel.querySelector('[data-repeat]');
  const status = panel.querySelector('[data-recitation-status]');
  let current;
  let actionId = 0;

  function reset(message='') {
    actionId++;
    current = undefined;
    audio.pause();
    audio.removeAttribute('src');
    audio.load();
    showVerse(null);
    status.textContent = message;
  }

  async function start(id) {
    if (muted()) {
      status.textContent = 'الصوت مكتوم. يمكنك تفعيله من أعلى الصفحة.';
      return;
    }
    if (navigator.onLine===false) {
      status.textContent = 'تحتاج التلاوة إلى اتصال. يمكنك قراءة الآيات ومتابعة الأنشطة دون اتصال.';
      return;
    }
    const action = ++actionId;
    stopLesson();
    if (id!==current) {
      current = id;
      audio.src = audioBase+'016'+String(id).padStart(3,'0')+'.mp3';
    }
    status.textContent = 'جارٍ تحميل التلاوة…';
    try {
      await audio.play();
      if (action===actionId && !audio.paused) {
        showVerse(id);
        status.textContent = 'الآن تُتلى الآية '+n(id)+' من سورة النحل.';
      }
    } catch (error) {
      if (action===actionId && error.name!=='AbortError') {
        reset('تعذّر تشغيل التلاوة. تحقّق من الاتصال أو افتح رابط المصدر.');
      }
    }
  }

  audio.addEventListener('error',()=>{
    if (current!=null) reset('تعذّر تشغيل التلاوة. تحقّق من الاتصال أو افتح رابط المصدر.');
  });
  audio.addEventListener('ended',()=>{
    if (!selection.value && current<last) start(current+1);
    else if (repeat.checked) {
      audio.currentTime = 0;
      start(Number(selection.value)||first);
    } else reset('انتهت التلاوة.');
  });
  audio.addEventListener('pause',()=>{
    if (current!=null && audio.paused && !audio.ended) {
      actionId++;
      showVerse(null);
      status.textContent = 'توقفت التلاوة مؤقتًا.';
    }
  });
  selection.addEventListener('change',()=>reset());
  panel.querySelector('[data-act="recite-play"]').onclick = ()=>start(current??(Number(selection.value)||first));
  panel.querySelector('[data-act="recite-pause"]').onclick = ()=>audio.pause();
  panel.querySelector('[data-act="recite-stop"]').onclick = ()=>reset('توقفت التلاوة.');
  panel.querySelector('[data-audio-source]').addEventListener('click',()=>{
    stopLesson();
    reset();
  });
}
