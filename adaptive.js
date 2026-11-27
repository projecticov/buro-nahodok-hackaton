/* Адаптивный движок: профили сложности заданий + подбор следующего мини-сюжета. */
(() => {
  const DIMENSIONS=[
    {id:'text',label:'Язык и сложность текста'},
    {id:'reasoning',label:'Глубина вывода'},
    {id:'sources',label:'Интеграция источников'},
    {id:'ambiguity',label:'Неоднозначность данных'},
    {id:'response',label:'Самостоятельность ответа'}
  ];
  const clamp=n=>Math.max(1,Math.min(5,Math.round(n*10)/10));
  const cue=(s,re)=>re.test(String(s||''));
  function infer(caseData,t){
    const q=String(t.q||''),skill=String(t.skill||''),docs=caseData.evidence||[],docText=docs.map(d=>d.body||'').join(' '),level=Number(caseData.levelNumber||caseData.originLevel||t.difficulty||2);
    const words=(docText.match(/[\p{L}\p{N}]+/gu)||[]).length, promptWords=(q.match(/[\p{L}\p{N}]+/gu)||[]).length;
    const text=clamp(1+Math.min(2.2,(words/450)*.7)+Math.min(.8,Math.max(0,level-1)*.18)+(promptWords>24?.3:0));
    let reasoning=skill.includes('Поиск')||skill.includes('Извлеч')||skill==='locate'?1.4:skill.includes('Оцен')||skill==='evaluate'?3.4:2.5;
    if(cue(q,/почему|объясн|вывод|обосну|сопостав|сравн|противореч|подтвержд/i))reasoning+=.6;
    if(t.type==='open')reasoning+=.4;
    const multi=docs.length>1&&cue(q,/оба|двух|нескольк|сравн|сопостав|документ|источник|вместе/i);
    const sources=clamp(docs.length<2?1:multi?Math.min(5,2.6+docs.length*.45):1.5+Math.min(1,(docs.length-1)*.3));
    const ambiguity=clamp(skill.includes('Оцен')||skill==='evaluate'?3.3:1.7+(cue(q,/сомнев|ненадёж|не подтверж|вводить|противореч|слабо обосн|мнение|слух/i)?1.1:0)+(multi?.5:0));
    const response=clamp(t.type==='open'?4.2+(multi?.5:0):t.type==='yn'?2.4:t.type==='mc'?1.5:1.3);
    const measured={text:true,reasoning:true,sources:multi,ambiguity:skill.includes('Оцен')||skill==='evaluate'||cue(q,/сомнев|ненадёж|не подтверж|противореч|мнение|слух/i),response:t.type==='open'};
    return {text,reasoning,sources,ambiguity,response,measured};
  }
  function profile(state){
    if(!state.adaptive)state.adaptive={dimensions:{},recentStories:[],stories:{},sessions:0};
    if(!state.adaptive.dimensions)state.adaptive.dimensions={};
    for(const d of DIMENSIONS)if(!state.adaptive.dimensions[d.id])state.adaptive.dimensions[d.id]={level:2,attempts:0,correct:0};
    if(!Array.isArray(state.adaptive.recentStories))state.adaptive.recentStories=[];
    if(!state.adaptive.stories)state.adaptive.stories={};
    return state.adaptive;
  }
  function annotate(cases){for(const c of cases)for(const t of c.tasks){t.difficultyProfile=t.difficultyProfile||infer(c,t);t.measuredDimensions=t.difficultyProfile.measured||{};}return cases}
  function update(state,t,correct){const p=profile(state),v=t.difficultyProfile||{};for(const d of DIMENSIONS){if(v.measured?.[d.id]===false)continue;const x=p.dimensions[d.id],difficulty=Number(v[d.id]||2),expected=1/(1+Math.exp((difficulty-x.level)*1.05)),outcome=correct?1:0,rate=.48/Math.sqrt(1+x.attempts*.18);x.level=clamp(x.level+rate*(outcome-expected));x.attempts++;if(correct)x.correct++;}}
  function storyVector(c){const out={};for(const d of DIMENSIONS){const vals=c.tasks.map(t=>Number(t.difficultyProfile?.[d.id])).filter(Number.isFinite);out[d.id]=vals.length?vals.reduce((a,b)=>a+b,0)/vals.length:2;}return out;}
  function recommendMany(cases,state,limit=5,excludeId=''){
    const p=profile(state),done=state.done||{};let candidates=cases.filter(c=>c.id!==excludeId&&!done[c.id]?.completed);if(!candidates.length)candidates=cases.filter(c=>c.id!==excludeId);if(!candidates.length)return [];
    const recent=new Set(p.recentStories.slice(-3));
    const scored=candidates.map(c=>{const v=storyVector(c);let dist=0,weight=0;for(const d of DIMENSIONS){const x=p.dimensions[d.id],w=x.attempts>=2?1:.3,target=Math.min(5,x.level+(x.attempts>=2?.35:.15));dist+=Math.abs(v[d.id]-target)*w;weight+=w;}const exposure=p.stories[c.id]||0;const recency=recent.has(c.id)?1.2:0;const categoryRecent=p.recentCategories?.slice(-2).includes(c.category)?0.5:0;return {case:c,score:dist/Math.max(weight,.1)+exposure*.8+recency+categoryRecent,vector:v}}).sort((a,b)=>a.score-b.score);
    return scored.slice(0,limit);
  }
  function recommend(cases,state,excludeId=''){return recommendMany(cases,state,1,excludeId)[0]?.case||cases[0]||null;}
  function finishStory(state,c){const p=profile(state);p.stories[c.id]=(p.stories[c.id]||0)+1;p.recentStories.push(c.id);p.recentStories=p.recentStories.slice(-6);p.recentCategories=p.recentCategories||[];p.recentCategories.push(c.category);p.recentCategories=p.recentCategories.slice(-4);p.sessions++;}
  function level(state){const p=profile(state),xs=DIMENSIONS.map(d=>p.dimensions[d.id].level);return clamp(xs.reduce((a,b)=>a+b,0)/xs.length)}
  window.ADAPTIVE_ENGINE={DIMENSIONS,annotate,profile,update,recommend,recommendMany,storyVector,finishStory,level};
})();
