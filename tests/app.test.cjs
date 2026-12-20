'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const vm=require('node:vm');
const root=path.resolve(__dirname,'..');

function createApp({fetchImpl}={}){
  const saved=new Map(),elements=new Map();
  const ids=new Set(['#nav','#quickAdd','#searchBtn','#themeBtn','#pageName','#topDate','#countdown','#todayCount','#content','#modalRoot','#toast']);
  const element=()=>({innerHTML:'',textContent:'',value:'',dataset:{},style:{},classList:{toggle(){},add(){},remove(){}},querySelector(){return null},querySelectorAll(){return []},addEventListener(){},focus(){},closest(){return null}});
  const document={querySelector(selector){if(!ids.has(selector))return null;if(!elements.has(selector))elements.set(selector,element());return elements.get(selector)},querySelectorAll(){return []},addEventListener(){},createElement:element,body:element(),activeElement:{tagName:'BODY'}};
  const fetcher=fetchImpl||(async()=>({ok:true,json:async()=>({choices:[{message:{content:'Test tutor response'}}],model:'test-model',usage:{prompt_tokens:2,completion_tokens:3}})}));
  class TestFormData{get(){return '1'}has(){return false}}
  const context={console,document,window:{matchMedia:()=>({matches:false,addEventListener(){}})},location:{protocol:'file:'},localStorage:{getItem:key=>saved.get(key)||null,setItem:(key,value)=>saved.set(key,value)},crypto:{randomUUID:()=>Math.random().toString(36).slice(2)},Date,Math,JSON,Intl,URL,AbortController,fetch:(...args)=>fetcher(...args),navigator:{clipboard:{writeText:async()=>{}}},confirm:()=>true,prompt:()=>null,alert(){},setTimeout:()=>0,setInterval:()=>0,clearInterval(){},clearTimeout(){},FormData:TestFormData,FileReader:class{}};
  context.window=context;vm.createContext(context);
  for(const file of ['schedule-data.js','scheduler.js','academics.js','ai.js','tutor.js','app.js'])vm.runInContext(fs.readFileSync(path.join(root,file),'utf8'),context,{filename:file});
  return {context,saved};
}

test('all V1–V7 application routes render',()=>{
  const {context}=createApp();
  const pages=['today','calendar','tasks','subjects','syllabus','revision','timer','analytics','settings','backlog','review','planning','academic','weak-areas','mistakes','practice','mocks','readiness','insights','journal','reports','tutor','quizzes','flashcards','saved-explanations','ai-settings'];
  for(const page of pages){assert.doesNotThrow(()=>vm.runInContext(`page=${JSON.stringify(page)};render()`,context),page)}
});

test('V5 records and task IDs survive schema migration',()=>{
  const {context}=createApp();
  const result=vm.runInContext(`(()=>{const old=migrate({version:5,tasks:[{id:'legacy-1',title:'Saved task',date:'2026-11-14'}],journal:[{notes:'private'}],mistakes:[{id:'mistake-1'}],subjects:fresh().subjects});return {version:old.version,task:old.tasks[0],journal:old.journal[0],mistake:old.mistakes[0],provider:old.aiSettings.provider,conversations:old.conversations}})()`,context);
  assert.equal(result.version,7);assert.equal(result.task.id,'legacy-1');assert.equal(result.journal.notes,'private');assert.equal(result.mistake.id,'mistake-1');assert.equal(result.provider,'disabled');assert.deepEqual(Array.from(result.conversations),[]);
});

test('academic context requires consent; only selected notes are included',()=>{
  const {context}=createApp();
  const result=vm.runInContext(`(()=>{tutorState.subjectId='math';tutorState.chapter='Quadratic Equations';data.journal=[{notes:'must not be shared'}];data.documents=[{id:'selected',name:'notes.md',text:'selected text'},{id:'other',name:'other.md',text:'other text'}];tutorState.selectedDocs=['selected'];data.aiSettings.contextSharing=false;let off=localContext();data.aiSettings.contextSharing=true;data.aiSettings.allowDocuments=true;let on=localContext();tutorState.contextCleared=true;let cleared=localContext();return {off,on,cleared}})()`,context);
  assert.deepEqual({...result.off},{ });assert.equal(result.on.subject,'Mathematics Standard');assert.equal(result.on.documents.length,1);assert.equal(result.on.documents[0].text,'selected text');assert.ok(!JSON.stringify(result.on).includes('must not be shared'));assert.deepEqual({...result.cleared},{ });
});

test('AI disabled and remote direct endpoints fail safely',async()=>{
  const {context}=createApp();
  await assert.rejects(vm.runInContext(`StudylineTutorCore.send({provider:'disabled'},[])`,context),/not configured/);
  await assert.rejects(vm.runInContext(`StudylineTutorCore.send({provider:'local',endpoint:'https://example.com/v1'},[])`,context),/run on this device/);
});

test('quiz and flashcard outputs are validated and bounded',()=>{
  const {context}=createApp();
  assert.equal(vm.runInContext(`StudylineTutorCore.validateQuiz('{"questions":[{"question":"2+2?","options":["3","4"],"answer":"4"}]}').questions.length`,context),1);
  assert.equal(vm.runInContext(`StudylineTutorCore.validateDeck('{"cards":[{"front":"Term","back":"Definition"}]}').cards.length`,context),1);
  assert.throws(()=>vm.runInContext(`StudylineTutorCore.validateQuiz('{}')`,context),/no questions/i);
  assert.throws(()=>vm.runInContext(`StudylineTutorCore.validateDeck('{"cards":[{}]}')`,context),/front and back/i);
});

test('quiz scoring and spaced review update only actual attempts',()=>{
  const {context}=createApp();
  const result=vm.runInContext(`(()=>{let q={id:'q',questions:[{question:'2+2?',options:['3','4'],answer:'4',explanation:'Add.'}],subjectId:'math',chapter:'Quadratics',answers:[]};data.quizzes=[q];tutorState.quizId='q';quizAnswer({});let d={id:'d',subjectId:'math',chapter:'Quadratics',cards:[{id:'c',front:'Q',back:'A',interval:0}]};data.flashcardDecks=[d];tutorState.deckId='d';rateFlashcard('good');return {score:q.score,total:q.total,session:data.practiceSessions.at(-1),due:data.flashcardDecks[0].cards[0].dueDate,revision:data.revisions.find(r=>r.cardId==='c')}})()`,context);
  assert.equal(result.score,1);assert.equal(result.total,1);assert.equal(result.session.correct,1);assert.ok(result.due);assert.equal(result.revision.source,'flashcard');
});

test('conversation saves successful answers and reports provider failures',async()=>{
  const {context}=createApp();
  await vm.runInContext(`data.aiSettings.provider='local';data.aiSettings.endpoint='http://localhost:1234/v1';sendTutorMessage('Explain the topic')`,context);
  const messages=vm.runInContext(`data.conversations[0].messages`,context);
  assert.equal(messages[0].role,'user');assert.equal(messages[1].content,'Test tutor response');
  const fail=createApp({fetchImpl:async()=>({ok:false,status:502,json:async()=>({error:'provider unavailable'})})}).context;
  const error=await vm.runInContext(`StudylineTutorCore.send({provider:'local',endpoint:'http://localhost:1234/v1'},[])`,fail).catch(e=>e);
  assert.match(error.message,/provider unavailable/);
});

test('CBSE schedule seed is complete and internally consistent',()=>{const {context}=createApp();const result=vm.runInContext(`({days:SCHEDULE_DATA.entries.length,tasks:SCHEDULE_DATA.entries.reduce((n,d)=>n+d.tasks.length,0),hours:SCHEDULE_DATA.entries.reduce((n,d)=>n+d.plannedHours,0),todayCount:data.tasks.length,dailyMismatch:SCHEDULE_DATA.entries.filter(d=>d.tasks.reduce((n,t)=>n+t.durationMinutes,0)!==d.plannedHours*60).length})`,context);assert.deepStrictEqual({...result},{days:86,tasks:516,hours:500,todayCount:516,dailyMismatch:0})});
