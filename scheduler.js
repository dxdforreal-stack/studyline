/* Studyline V3: deterministic planning rules. Pure functions; no DOM or storage. */
window.StudylineEngine = (() => {
  const DAY = 86400000;
  const priorities = { high: 30, medium: 20, low: 10 };
  const asDate = value => { const [y,m,d] = String(value).slice(0,10).split('-').map(Number); return Date.UTC(y,m-1,d); };
  const iso = stamp => new Date(stamp).toISOString().slice(0,10);
  const addDays = (date,n) => iso(asDate(date)+n*DAY);
  const dayIndex = date => new Date(asDate(date)).getUTCDay();
  const validDate = value => /^\d{4}-\d\d-\d\d$/.test(String(value||'').slice(0,10));
  const completed = t => t.status === 'completed';
  const pending = t => !['completed','skipped','waiting'].includes(t.status);
  const effortPoints = t => ({'very light':1,'light':1,'moderate':2,'heavy':3}[String(t.effort||'').toLowerCase()] || (t.group==='optional'?1:t.group==='secondary'?1:2));
  const kind = t => t.type==='revision'||/revision|recall|revisit/i.test(t.title||'')?'revision':(t.group==='secondary'||t.group==='optional'?'secondary':'major');
  function classify(tasks,today){return tasks.map(t=>({task:t,bucket:completed(t)?'completed':t.status==='skipped'?'skipped':t.status==='waiting'?'waiting':!validDate(t.date)?'unscheduled':t.date<today?'overdue':t.date===today?'due-today':'upcoming'}));}
  function priorityScore(task,ctx={},today=iso(Date.now())){
    const s=(ctx.subjects||[]).find(x=>x.id===task.subjectId), chapter=s?.chapters?.find(c=>c.name===task.chapter);
    let score=priorities[task.priority]||20;
    score+=({high:12,medium:6,low:0}[s?.priority]||0);
    if(chapter?.difficulty==='high'||chapter?.confidence==='difficult'||chapter?.confidence==='not-understood')score+=12;
    if(task.blocks?.length)score+=Math.min(12,task.blocks.length*4);
    if(task.prerequisiteFor?.length)score+=6;
    if(task.type==='revision'||kind(task)==='revision')score+=6;
    if(validDate(task.originalDueDate||task.date)&&task.date<today)score+=Math.min(18,4+Math.floor((asDate(today)-asDate(task.date))/DAY)*2);
    const exam=ctx.examDates?.[task.subjectId];
    if(validDate(exam)){const gap=(asDate(exam)-asDate(today))/DAY;if(gap>=0&&gap<=21)score+=Math.round((21-gap)/2);}
    score+=Math.min(8,(task.postponements||0)*2);
    return score;
  }
  function capacity(date,ctx={}){
    const availability=(ctx.restDays||[]).includes(date)?'rest':(ctx.availability?.[dayIndex(date)]||'full');
    const base=ctx.limits||{major:2,secondary:3,effort:5};
    if(availability==='rest')return {availability,major:0,secondary:0,effort:0};
    if(availability==='light')return {availability,major:1,secondary:Math.min(2,base.secondary),effort:Math.min(3,base.effort)};
    if(availability==='optional')return {availability,major:0,secondary:Math.min(1,base.secondary),effort:Math.min(2,base.effort)};
    return {availability,major:base.major,secondary:base.secondary,effort:base.effort};
  }
  function workload(tasks,date){const list=tasks.filter(t=>t.date===date&&pending(t));return {major:list.filter(t=>kind(t)==='major').length,secondary:list.filter(t=>kind(t)==='secondary'||kind(t)==='revision').length,effort:list.reduce((n,t)=>n+effortPoints(t),0),tasks:list};}
  function backlogHealth(tasks,today){const c=classify(tasks,today),overdue=c.filter(x=>x.bucket==='overdue').map(x=>x.task),score=overdue.reduce((n,t)=>n+priorityScore(t,{},today),0);let state=overdue.length===0?'clear':overdue.length<=3&&score<100?'manageable':overdue.length<=7&&score<220?'needs-attention':'overloaded';return {state,overdue:overdue.length,score,highPriority:overdue.filter(t=>t.priority==='high').length};}
  function suggestReschedule(tasks,ctx={},today=iso(Date.now()),options={}){
    const items=classify(tasks,today).filter(x=>x.bucket==='overdue'||x.bucket==='unscheduled'||pending(x.task)&&x.task.date>=today&&capacity(x.task.date,ctx).availability==='rest').map(x=>({...x.task})).filter(t=>t.suggestionDismissedFor!==today).sort((a,b)=>priorityScore(b,ctx,today)-priorityScore(a,ctx,today));
    const load=new Map();for(const t of tasks)if(validDate(t.date)&&pending(t)){let x=load.get(t.date)||{major:0,secondary:0,effort:0,subjects:{}};x[kind(t)==='major'?'major':'secondary']++;x.effort+=effortPoints(t);x.subjects[t.subjectId]=(x.subjects[t.subjectId]||0)+1;load.set(t.date,x)}
    const protectedDates=new Set(Object.values(ctx.examDates||{}));
    const maxDays=options.days||42,plans=[];
    for(const task of items){let chosen=null;const base=validDate(task.date)&&task.date>today?task.date:today;for(let offset=1;offset<=maxDays;offset++){const date=addDays(base,offset),cap=capacity(date,ctx),w=load.get(date)||{major:0,secondary:0,effort:0,subjects:{}};if(cap.availability==='rest'||protectedDates.has(date))continue;const major=kind(task)==='major',revision=kind(task)==='revision',slot=major?w.major<cap.major:w.secondary<cap.secondary;if(!slot||w.effort+effortPoints(task)>cap.effort||(w.subjects?.[task.subjectId]||0)>=2)continue;
        const exam=ctx.examDates?.[task.subjectId],examDays=validDate(exam)?(asDate(exam)-asDate(date))/DAY:999;if(examDays<0)continue;
        if(revision&&examDays<2)continue;chosen={date,availability:cap.availability,examDays};break;}
      if(!chosen)continue;const old=task.date||null;task.date=chosen.date;const w=load.get(chosen.date)||{major:0,secondary:0,effort:0,subjects:{}};w[kind(task)==='major'?'major':'secondary']++;w.effort+=effortPoints(task);w.subjects[task.subjectId]=(w.subjects[task.subjectId]||0)+1;load.set(chosen.date,w);
      const reasons=[];if(task.priority==='high')reasons.push('high-priority task');if(task.blocks?.length||task.prerequisiteFor?.length)reasons.push('prerequisite for other work');if((task.postponements||0)>=2)reasons.push('repeated postponement; consider splitting');if(old&&old<today)reasons.push(`${Math.floor((asDate(today)-asDate(old))/DAY)} days overdue`);if(chosen.examDays<=14)reasons.push(`${subjectName(ctx,task.subjectId)} exam in ${chosen.examDays} days`);if(ctx.subjects?.find(s=>s.id===task.subjectId)?.priority==='high')reasons.push('subject is marked high priority');if(!reasons.length)reasons.push('earliest available day within your workload limit');
      plans.push({taskId:task.id,title:task.title,from:old,to:chosen.date,score:priorityScore({...task,date:old},ctx,today),reason:reasons.join('; '),alternatives:[1,2,3,4,5].map(i=>addDays(chosen.date,i)).filter(d=>capacity(d,ctx).availability!=='rest'&&!protectedDates.has(d)).slice(0,2)});
    }
    return plans;
  }
  function subjectName(ctx,id){return (ctx.subjects||[]).find(s=>s.id===id)?.name||id||'Subject';}
  function subjectHealth(subjects,tasks,today){return subjects.map(s=>{const chapters=s.chapters||[],notReady=chapters.filter(c=>c.status!=='Exam Ready'&&c.status!=='Fully Prepared'),weak=chapters.filter(c=>c.weak||['difficult','not-understood','needs-practice'].includes(c.confidence)||(c.topics||[]).some(t=>typeof t==='object'&&['difficult','not-understood','needs-practice'].includes(t.confidence))),recent=tasks.filter(t=>t.subjectId===s.id&&t.status==='completed'&&t.completedAt&&asDate(today)-asDate(t.completedAt.slice(0,10))<=14).length,rev=tasks.filter(t=>t.subjectId===s.id&&(t.type==='revision'||kind(t)==='revision')&&t.status==='completed').length;let state=notReady.length>=4||weak.length>=3?'needs-attention':notReady.length?'in-progress':'ready';let message=weak.length?`${s.name}: ${weak.length} weak chapter/topic${weak.length===1?'':'s'} need practice.`:notReady.length?`${s.name}: ${notReady.length} chapter${notReady.length===1?' remains':'s remain'} before exam-ready.`:`${s.name}: all tracked chapters are exam-ready.`;if(!recent&&notReady.length)message=`${s.name} has had no completed work in 14 days; ${notReady.length} chapters remain.`;return {subjectId:s.id,name:s.name,state,remaining:notReady.length,weak:weak.length,recentTasks:recent,revisionTasks:rev,message};});}
  function simulate(tasks,ctx,today,missedDates){const missed=new Set(missedDates),anchor=missedDates.reduce((max,d)=>d>max?d:max,today),clone=tasks.map(t=>({...t,simulationFrom:missed.has(t.date)?t.date:null,date:missed.has(t.date)?addDays(anchor,-1):t.date})),availability={...(ctx.availability||{})};const plans=suggestReschedule(clone,{...ctx,availability,restDays:[...(ctx.restDays||[]),...missedDates]},anchor,{days:35});for(const p of plans){const task=clone.find(t=>t.id===p.taskId);if(task?.simulationFrom)p.from=task.simulationFrom}const candidates=clone.filter(t=>pending(t)&&(t.simulationFrom||t.date<today)),placed=new Set(plans.map(p=>p.taskId)),blocked=candidates.filter(t=>!placed.has(t.id)).map(t=>({taskId:t.id,title:t.title,reason:'No available slot before the subject deadline within current workload limits.'})),affected=plans.length,byDate={};plans.forEach(p=>byDate[p.to]=(byDate[p.to]||0)+1);return {plans,blocked,affected,byDate,anchor,health:backlogHealth(clone,anchor)}};
  function weeklyReview(tasks,subjects,today){const start=addDays(today,-6),week=tasks.filter(t=>validDate(t.completedAt||t.date)&&((t.completedAt||t.date).slice(0,10)>=start)&&(t.completedAt||t.date).slice(0,10)<=today);const completedCount=week.filter(t=>t.status==='completed').length,postponed=week.filter(t=>(t.postponements||0)>0).length,skipped=week.filter(t=>t.status==='skipped').length;return {completed:completedCount,postponed,skipped,subjectCounts:subjects.map(s=>({name:s.name,count:week.filter(t=>t.subjectId===s.id&&t.status==='completed').length})),observations:completedCount? [`${completedCount} task${completedCount===1?'':'s'} completed in the last seven days.`,...(postponed?`${postponed} task${postponed===1?' was':'s were'} postponed; consider splitting repeated slips.`:[])]:['No tasks were marked complete this week. Adjust the plan to fit your available study days.']};}
  return {classify,priorityScore,capacity,workload,backlogHealth,suggestReschedule,subjectHealth,simulate,weeklyReview,addDays,kind,effortPoints};
})();
