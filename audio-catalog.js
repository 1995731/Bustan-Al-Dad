const keys = [
  'welcome','instructions','success','support',
  'lesson-reading','lesson-grammar','lesson-spelling','lesson-writing','lesson-expression',
  'example-sun','example-moon','spelling-1','spelling-2','spelling-3',
  'guide','guide-exam','guide-start',
  'hint-reading','hint-grammar','hint-spelling','hint-writing','hint-expression',
  'faq-0','faq-1','faq-2','faq-3','faq-4'
];

// Shared by the browser modules and the classic service worker.
globalThis.bustanRecordings = Object.freeze(Object.fromEntries(
  keys.map(key=>[key,'./assets/audio/'+key+'.mp3'])
));
