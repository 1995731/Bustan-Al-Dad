export const key = 'bustan-progress-v1';
export const ids = ['reading','grammar','spelling','writing','expression'];
export const fresh = () => ({name:'',route:'home',resume:'',exams:{},drafts:{},skills:{},games:{},forms:{},drawings:{},notes:{},attempts:{},muted:false});
export const readState = storage => {
  try {
    const old = JSON.parse(storage.getItem(key));
    return old && typeof old === 'object' ? {...fresh(),...old} : fresh();
  } catch { return fresh(); }
};
export const pct = (right,total) => total ? Math.round(100*right/total) : 0;
export const level = score => score==null ? 1 : score<60 ? 0 : score<80 ? 1 : 2;
export const paths = ['المسار العلاجي','المسار الموجّه','الإتقان والإثراء'];
export const normalize = text => text.normalize('NFC').replace(/[\u064B-\u065F\u0670\u0640]/g,'').trim().replace(/\s+/g,' ');
export function correct(q,answer) {
  if (q.kind==='order') return Array.isArray(answer) && answer.length===q.answer.length && answer.every((item,i)=>item===q.answer[i]);
  if (q.kind==='dictation') return typeof answer==='string' && normalize(answer)===normalize(q.answer);
  return answer===q.answer;
}
export function report(questions, answers, line) {
  const totals = {};
  for (const [i,q] of questions.entries()) {
    totals[q.skill] ??= {good:0,total:0};
    totals[q.skill].total++;
    totals[q.skill].good += Number(correct(q,answers[i]));
  }
  return {answers:[...answers],overall:pct(Object.values(totals).reduce((a,b)=>a+b.good,0),questions.length),
    skills:Object.fromEntries(Object.entries(totals).map(([id,x])=>[id,pct(x.good,x.total)])),
    writing:line.score, date:Date.now()};
}
export function rating(state,id) {
  const scores = [
    [state.exams.pre?.date??-1,id==='writing'?state.exams.pre?.writing:state.exams.pre?.skills[id]],
    [state.exams.post?.date??-1,id==='writing'?state.exams.post?.writing:state.exams.post?.skills[id]],
    [state.skills[id]?.date??-1,state.skills[id]?.score]
  ];
  return scores.filter(x=>x[1]!=null).sort((a,b)=>b[0]-a[0])[0]?.[1]??null;
}
export const nextStation = state => ids.map(id=>({id,score:rating(state,id)})).sort((a,b)=>(a.score??101)-(b.score??101))[0].id;
export const progress = (state,id) => {
  const x=state.skills[id]??{};
  return Number(!!x.opened)*20 + Number(!!x.practice)*30 + Number(x.best>=80)*50;
};
export const stars = (state,id) => {
  const x=state.skills[id]??{};
  return Number(!!x.practice)+Number(x.best>=60)+Number(x.best>=80);
};
export const unit = state => pct(ids.reduce((sum,id)=>sum+progress(state,id),0),500);
export const certified = state=>!!state.exams.pre && (state.exams.post?.overall??0)>=80 && (state.exams.post?.writing??0)>=67 && unit(state)===100;
