import {test} from 'node:test';
import assert from 'node:assert/strict';
import {statSync} from 'node:fs';
import {pre,post,stations,practice,mastery,games,dictationFallback} from '../content.js';
import '../audio-catalog.js';
import verses from '../quran.js';
import {level,pct,correct,report,fresh,readState,rating,progress,stars,unit,certified,nextStation,ids} from '../engine.js';

test('parallel tests measure the same four skills with unique items',()=>{
  for (const test of [pre,post]) {
    assert.equal(test.length,12);
    for (const id of ids.filter(x=>x!=='writing')) assert.equal(test.filter(q=>q.skill===id).length,3);
    assert.equal(test.filter(q=>q.kind==='order').length,1);
  }
  assert.equal(new Set([...pre,...post].map(q=>q.prompt)).size,24);
});
test('answer keys, Arabic dictation, explicit sequence and separate self rating',()=>{
  const high=report(pre,pre.map(q=>q.answer),{score:67});
  assert.equal(high.overall,100);
  assert.equal(high.writing,67);
  assert.deepEqual(high.skills,{reading:100,grammar:100,spelling:100,expression:100});
  const low=report(post,post.map(q=>Array.isArray(q.answer)?[3,1,0,2]:(q.answer+1)%q.choices.length),{score:0});
  assert.equal(low.overall,0);
  assert.equal(correct(pre[10],[0,1,2]),false);
  assert.equal(correct(mastery.spelling[2],' الطَّيْرُ '),true);
  assert.equal(correct(mastery.spelling[2],'اطير'),false);
  const alternative=dictationFallback(mastery.spelling[2]);
  assert.equal(alternative.choices[alternative.answer],'الطير');
  assert.equal(new Set(alternative.choices).size,3);
});
test('tier boundaries, distinct activities, current score and recommended station',()=>{
  assert.deepEqual([null,0,59,60,79,80,100].map(level),[1,0,0,1,1,2,2]);
  for(const s of stations) {
    assert.equal(practice[s.id].length,3);
    for(const bank of practice[s.id]) assert.equal(level(pct(2,bank.length)),1);
    assert.equal(new Set(practice[s.id].flat().map(q=>q.prompt)).size,practice[s.id].flat().length);
  }
  const state=fresh();
  state.exams.pre={date:1,skills:{reading:0,grammar:67,spelling:100,expression:100},writing:67};
  assert.equal(nextStation(state),'reading');
  state.skills.reading={date:2,score:100,best:100};
  assert.equal(rating(state,'reading'),100);
  assert.equal(nextStation(state),'grammar');
});
test('completion, stars, certificate gates and storage fallback',()=>{
  const state=fresh();
  assert.equal(unit(state),0);
  state.exams.pre={};
  state.exams.post={overall:83,writing:67};
  assert.equal(certified(state),false);
  for(const id of ids) state.skills[id]={opened:true,practice:true,best:100};
  assert.equal(progress(state,'reading'),100);
  assert.equal(stars(state,'reading'),3);
  assert.equal(unit(state),100);
  assert.equal(certified(state),true);
  state.exams.post.writing=33;
  assert.equal(certified(state),false);
  assert.deepEqual(readState({getItem:()=>'{ broken'}),fresh());
  assert.deepEqual(readState({getItem:()=>JSON.stringify(state)}),state);
});
test('content includes the complete numbered passage and nine playable games',()=>{
  assert.deepEqual(verses.map(v=>v.id),[5,6,7,8,9,10,11,12,13,14]);
  assert.match(verses[0].text,/خَلَقَهَا/);
  assert.match(verses.at(-1).text,/تَشۡكُرُونَ$/);
  assert.equal(games.length,9);
  assert.deepEqual(new Set(games[8][3].map(item=>item.choices[item.answer])),new Set(['حيوان','نبات','جماد']));
  const examPrompts=new Set([...pre,...post].map(item=>item.prompt));
  assert.ok(games.flatMap(game=>game[3]??[]).every(item=>!examPrompts.has(item.prompt)));
});
test('all offline audio catalog entries are present',()=>{
  for(const file of Object.values(globalThis.bustanRecordings)) {
    assert.ok(statSync(new URL('../'+file.slice(2),import.meta.url)).size>1000,file);
  }
});
