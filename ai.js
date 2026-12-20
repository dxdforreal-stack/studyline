/* Studyline AI provider adapter and structured-output validation. No secrets stored here. */
window.StudylineTutorCore=(()=>{
  const parseStructured=value=>{if(typeof value!=='string')return value;let s=value.trim().replace(/^```(?:json)?\s*/i,'').replace(/\s*```$/,'');try{return JSON.parse(s)}catch{let a=s.indexOf('{'),b=s.lastIndexOf('}');if(a>=0&&b>a)return JSON.parse(s.slice(a,b+1));throw new Error('Could not parse structured AI output.')}};
  const cleanMessages=messages=>messages.filter(m=>['user','assistant','system'].includes(m.role)&&typeof m.content==='string').map(m=>({role:m.role,content:m.content.slice(0,30000)}));
  async function send(settings,messages,{signal,temperature=.5,maxTokens=1600}={}){
    if(!settings||settings.provider==='disabled')throw new Error('AI is not configured. Choose a local endpoint or start the secure Studyline proxy.');
    let url,model=settings.model||'local-model',headers={'Content-Type':'application/json'},body;
    if(settings.provider==='local'){
      let endpoint;try{endpoint=new URL(settings.endpoint)}catch{throw new Error('Enter a valid local AI endpoint URL.')}
      if(!['http:','https:'].includes(endpoint.protocol)||(!['localhost','127.0.0.1','[::1]'].includes(endpoint.hostname)))throw new Error('For privacy, direct endpoints must run on this device. Use the secure proxy for remote providers.');
      url=endpoint.toString().replace(/\/$/,'')+'/chat/completions';
    }else if(settings.provider==='proxy'){url='/api/ai-chat'}else throw new Error('Unsupported AI provider mode.');
    body=JSON.stringify({model,messages:cleanMessages(messages),temperature,max_tokens:maxTokens,stream:false});
    const response=await fetch(url,{method:'POST',headers,body,signal});
    if(!response.ok){let detail='';try{detail=(await response.json()).error||''}catch{}throw new Error(detail||`AI provider returned HTTP ${response.status}.`)}
    const result=await response.json(),content=result.choices?.[0]?.message?.content;
    if(typeof content!=='string'||!content.trim())throw new Error('The AI provider returned an empty response.');
    return {content,model:result.model||model,usage:result.usage||null};
  }
  function validateQuiz(value){let x=parseStructured(value);if(!x||!Array.isArray(x.questions)||!x.questions.length)throw new Error('Quiz output had no questions.');if(x.questions.length>50)throw new Error('Quiz output exceeded the 50-question safety limit.');let questions=x.questions.map((q,i)=>{if(typeof q.question!=='string'||!q.question.trim())throw new Error(`Question ${i+1} is missing its prompt.`);let options=Array.isArray(q.options)?q.options.map(String):[];if(options.length&&options.length<2)throw new Error(`Question ${i+1} needs at least two options.`);if(typeof q.answer!=='string'&&typeof q.answer!=='number')throw new Error(`Question ${i+1} has no answer key.`);return {id:crypto.randomUUID(),question:q.question.slice(0,3000),options,answer:String(q.answer),explanation:String(q.explanation||'').slice(0,3000),topic:String(q.topic||'').slice(0,160),type:String(q.type||'short answer')}});return {title:String(x.title||'Studyline quiz').slice(0,120),questions,createdAt:new Date().toISOString()}}
  function validateDeck(value){let x=parseStructured(value);if(!x||!Array.isArray(x.cards)||!x.cards.length)throw new Error('Flashcard output had no cards.');if(x.cards.length>100)throw new Error('Deck output exceeded the 100-card safety limit.');return {title:String(x.title||'Studyline deck').slice(0,120),cards:x.cards.map((c,i)=>{if(typeof c.front!=='string'||typeof c.back!=='string'||!c.front.trim()||!c.back.trim())throw new Error(`Flashcard ${i+1} needs a front and back.`);return {id:crypto.randomUUID(),front:c.front.slice(0,3000),back:c.back.slice(0,5000),topic:String(c.topic||'').slice(0,160),dueDate:new Date().toISOString().slice(0,10),interval:0,ease:2.5,reviews:0}}),createdAt:new Date().toISOString()}}
  return {send,validateQuiz,validateDeck,cleanMessages};
})();
