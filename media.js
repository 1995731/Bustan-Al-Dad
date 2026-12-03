import {stations, mastery, practice, faqs} from './content.js';
import './audio-catalog.js';

const recordings = globalThis.bustanRecordings;

export const lines = {
  welcome:'مرحبًا بك في رحلة في بستان الضاد. أنا رفيق الضاد. هيا نكتشف معًا عظمة الخالق، وننمي مهاراتنا في اللغة العربية.',
  instructions:'اقرأ السؤال برويّة، ثم اختر الإجابة المناسبة. يمكنك الانتقال إلى السؤال التالي عندما تكون جاهزًا.',
  success:'أحسنت! تأمّل لماذا كانت إجابتك صائبة، ثم تابع رحلتك.',
  support:'خذ وقتك. اقرأ التلميح، وجرّب من جديد.',
  guide:'أنا رفيق الضاد. اقرأ الإرشاد واختر تدريبًا يناسب مستواك. يمكنك إعادة المحاولة متى شئت.',
  'guide-exam':'اقرأ كل سؤال بهدوء. يمكنك الرجوع إلى السؤال السابق، ثم عرض التقرير بعد التسليم.',
  'guide-start':'ابدأ بالاختبار القبلي كي أقترح لك محطة تناسبك.',
  'example-sun':'الشَّمْسُ',
  'example-moon':'الْقَمَرُ',
  ...Object.fromEntries(stations.map(s=>['lesson-'+s.id,s.lesson+' '+s.example])),
  ...Object.fromEntries(stations.map(s=>['hint-'+s.id,s.hint])),
  ...Object.fromEntries(faqs.map(([,text],i)=>['faq-'+i,text])),
  ...Object.fromEntries([...mastery.spelling,...practice.spelling.flat()].filter(q=>q.audio).map((q,i)=>['spelling-'+(i+1),q.audio]))
};

let voices = [];
const synth = globalThis.speechSynthesis;
const refresh = () => { voices = synth?.getVoices().filter(v=>v.lang.toLowerCase().startsWith('ar'))??[]; };
refresh();
synth?.addEventListener('voiceschanged',refresh);
let player;
let current;
let speaking = false;
export const voiceAvailable = () => voices.length>0;
export const hasAudio = value => voiceAvailable() || !!findFile(value);
function findFile(value) {
  const id = value in lines ? value : Object.keys(lines).find(k=>lines[k]===value);
  return recordings[id];
}
export function stop() {
  current=undefined;
  synth?.cancel();
  if (player) {player.pause(); player=null;}
  speaking=false;
}
export async function play(value,onStatus) {
  stop();
  const file=findFile(value);
  const words=lines[value]??value;
  current=value;
  if (file) {
    const clip=new Audio(file);
    player=clip;
    clip.addEventListener('ended',()=>{if(player===clip) onStatus('انتهى الصوت.');});
    try {
      await clip.play();
      if(player===clip && !clip.paused) onStatus('الصوت قيد التشغيل.');
    } catch {
      if(player===clip) onStatus('تعذّر تشغيل الملف الصوتي. يمكنك متابعة النص المكتوب.');
    }
    return;
  }
  if (!synth || !voiceAvailable()) {onStatus('الصوت العربي غير متاح على هذا الجهاز. يمكنك متابعة النص المكتوب.');return;}
  const utterance=new SpeechSynthesisUtterance(words);
  utterance.voice=voices.find(x=>x.localService)??voices[0];
  utterance.lang=utterance.voice.lang;
  utterance.rate=.85;
  utterance.onstart=()=>{speaking=true;onStatus('الصوت قيد التشغيل.');};
  utterance.onend=()=>{speaking=false;onStatus('انتهى الصوت.');};
  utterance.onerror=event=>{if(!['canceled','interrupted'].includes(event.error)) onStatus('تعذّر النطق على هذا الجهاز.');};
  synth.speak(utterance);
}
export function pauseAudio(value,onStatus) {
  if (current!==value) {onStatus('اضغط تشغيل لبدء هذا المقطع.');return;}
  if (player && !player.paused) {player.pause();onStatus('توقف الصوت مؤقتًا.');return;}
  if (player) {player.play().then(()=>onStatus('استؤنف التشغيل.')).catch(()=>onStatus('تعذّر استئناف الصوت.'));return;}
  if (speaking && synth.paused) {synth.resume();onStatus('استؤنف التشغيل.');return;}
  if (speaking) {synth.pause();onStatus('توقف الصوت مؤقتًا.');return;}
  onStatus('اضغط تشغيل لبدء الصوت.');
}
export const replay = (value,onStatus)=>play(value,onStatus);
