import {stations, mastery, practice} from './content.js';

export const lines = {
  welcome:'مرحبًا بك في رحلة في بستان الضاد. أنا رفيق الضاد. هيا نكتشف معًا عظمة الخالق، وننمي مهاراتنا في اللغة العربية.',
  instructions:'اقرأ السؤال برويّة، ثم اختر الإجابة المناسبة. يمكنك الانتقال إلى السؤال التالي عندما تكون جاهزًا.',
  success:'أحسنت! تأمّل لماذا كانت إجابتك صائبة، ثم تابع رحلتك.',
  support:'خذ وقتك. اقرأ التلميح، وجرّب من جديد.',
  'example-sun':'الشَّمْسُ',
  'example-moon':'الْقَمَرُ',
  ...Object.fromEntries(stations.map(s=>['lesson-'+s.id,s.lesson+' '+s.example])),
  ...Object.fromEntries([...mastery.spelling,...practice.spelling.flat()].filter(q=>q.audio).map((q,i)=>['spelling-'+(i+1),q.audio]))
};

// Associate only produced and verified MP3s with these keys.
export const recordings = {};
// Add an approved original recording here only after verifying redistribution rights.
export const recitation = null;
let voices = [];
const synth = globalThis.speechSynthesis;
const refresh = () => { voices = synth?.getVoices().filter(v=>v.lang.toLowerCase().startsWith('ar'))??[]; };
refresh();
synth?.addEventListener('voiceschanged',refresh);
let player;
let previous;
let speaking = false;
export const voiceAvailable = () => voices.length>0;
export const hasAudio = value => voiceAvailable() || !!findFile(value);
function findFile(value) {
  const id = value in lines ? value : Object.keys(lines).find(k=>lines[k]===value);
  return recordings[id];
}
export function stop() {
  synth?.cancel();
  if (player) {player.pause(); player=null;}
  speaking=false;
}
export async function play(value,onStatus) {
  stop();
  const file=findFile(value);
  const words=lines[value]??value;
  previous=value;
  if (file) {
    player=new Audio(file);
    try { await player.play(); onStatus('الصوت قيد التشغيل.'); }
    catch { onStatus('تعذّر تشغيل الملف الصوتي.'); }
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
export function pauseAudio(onStatus) {
  if (player && !player.paused) {player.pause();onStatus('توقف الصوت مؤقتًا.');return;}
  if (player) {player.play().then(()=>onStatus('استؤنف التشغيل.')).catch(()=>onStatus('تعذّر استئناف الصوت.'));return;}
  if (speaking && synth.paused) {synth.resume();onStatus('استؤنف التشغيل.');return;}
  if (speaking) {synth.pause();onStatus('توقف الصوت مؤقتًا.');return;}
  onStatus('اضغط تشغيل لبدء الصوت.');
}
export const replay = (value,onStatus)=>play(value||previous,onStatus);
