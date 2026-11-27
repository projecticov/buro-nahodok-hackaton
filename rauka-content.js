/* Адаптер импортированных коротких сюжетов Rauka для движка «Детектив смыслов». */
(() => {
  const SKILL = { locate:'Поиск информации', understand:'Понимание и интеграция', evaluate:'Оценка и рефлексия' };
  const plain = s => String(s||'').replace(/<br\s*\/?\s*>/gi,'\n').replace(/<\/(p|div|tr|li|h[1-6]|blockquote|section)>/gi,'\n').replace(/<[^>]*>/g,' ').replace(/&nbsp;/g,' ').replace(/&amp;/g,'&').replace(/&quot;/g,'"').replace(/&#39;/g,"'").replace(/&lt;/g,'<').replace(/&gt;/g,'>').replace(/[ \t]+/g,' ').replace(/\n\s*\n+/g,'\n').trim();
  const markedText = s => plain(String(s||'').replace(/<span[^>]*data-s="([^"]+)"[^>]*>([\s\S]*?)<\/span>/gi,'[[$1|$2]]'));
  const candidates = docs => {
    const all=[]; for(const d of docs){const re=/\[\[([\w-]+)\|([\s\S]*?)\]\]/g;let m;while((m=re.exec(d.body||''))){if(!all.some(x=>x.id===m[1]))all.push({id:m[1],text:m[2].replace(/\s+/g,' ').trim()})}}
    return all;
  };
  const hints = h => Array.isArray(h)?h:(h?[String(h)]:[]);
  function blockCase(b,i){
    const docs=b.docs.map((d,j)=>({type:d.k==='chat'?'ЧАТ':d.k==='table'?'ТАБЛИЦА':d.k==='news'?'СТАТЬЯ':d.k==='poster'?'ОБЪЯВЛЕНИЕ':d.k==='lined'?'ЗАПИСКА':d.k==='squared'?'ЗАПИСИ':'ДОКУМЕНТ',title:d.title||`${b.t} · источник ${j+1}`,body:markedText(d.body)}));
    const spans=candidates(docs);
    const tasks=b.q.map((q,j)=>{
      const base={skill:SKILL[q.s]||SKILL.understand,tag:q.s==='locate'?'НАЙДИ В МАТЕРИАЛЕ':q.s==='evaluate'?'ПРОВЕРЬ ВЕРСИЮ':'РАЗБЕРИСЬ',difficulty:b.lvl||1,q:q.p,hints:hints(q.h),explanation:q.e||''};
      if(q.ty==='mc')return {...base,type:'mc',options:q.o||[],answer:Number(q.a)||0};
      if(q.ty==='loc'){
        const ids=q.a||[],opts=spans.map(x=>x.text);let answer=spans.findIndex(x=>x.id===ids[0]);
        if(answer<0){opts.push('Нужный фрагмент источника');answer=opts.length-1}
        return {...base,type:'mc',tag:'НАЙДИ В ТЕКСТЕ',options:opts,answer,explanation:q.e||'Найди отмеченный фрагмент в документе.'};
      }
      if(q.ty==='yn')return {...base,type:'yn',items:(q.it||[]).map(x=>[x[0],!!x[1]])};
      if(q.ty==='open')return {...base,type:'open',requiresAI:true,rubric:(q.r||[]).map(x=>({label:x[0],re:x[1]})),model:q.m||''};
      return {...base,type:'mc',options:q.o||['Проверить источники','Сделать вывод'],answer:Number(q.a)||0};
    });
    return {id:`rauka-${b.id}`,number:String(i+1).padStart(2,'0'),title:b.t,category:b.th||'ЧТЕНИЕ',level:`Уровень ${b.lvl||1}`,time:`${Math.max(3,Math.ceil(tasks.length*1.2))} мин`,icon:'◈',accent:['mint','amber','violet'][i%3],brief:b.intro,evidence:docs,tasks,source:'Rauka · короткие сюжетные уроки'};
  }
  function waxCase(unit,index){
    const src=window.CASE,lesson=unit,doc=src.docs.find(x=>x.id===lesson.doc);if(!doc)return null;
    const body=markedText(doc.sheet);const docs=[{type:doc.kind||'МАТЕРИАЛ ДЕЛА',title:doc.title,body,photos:(doc.photos||[]).map(p=>({src:`rauka-source/${String(p.src||'').replace(/^\/?/,'')}`,alt:p.alt||p.cap||'Иллюстрация к делу',cap:p.cap||''}))}];
    const spans=candidates(docs);
    const tasks=(lesson.qs||[]).map(q=>{
      const base={skill:SKILL[q.skill]||SKILL.understand,tag:q.skill==='locate'?'НАЙДИ В ТЕКСТЕ':q.skill==='evaluate'?'ОЦЕНИ ИСТОЧНИК':'СВЯЖИ ДЕТАЛИ',difficulty:2,q:q.prompt,hints:hints(q.hints),explanation:q.explain||''};
      if(q.type==='mc')return {...base,type:'mc',options:q.options||[],answer:Number(q.answer)||0};
      if(q.type==='locate'){const ids=q.answer||[];let answer=spans.findIndex(x=>x.id===ids[0]);return {...base,type:'mc',tag:'НАЙДИ В ТЕКСТЕ',options:spans.map(x=>x.text),answer:Math.max(0,answer)};}
      if(q.type==='yn')return {...base,type:'yn',items:(q.items||[]).map(x=>[x[0],!!x[1]])};
      if(q.type==='open')return {...base,type:'open',requiresAI:true,rubric:(q.rubric||[]).map(x=>({label:x.label,re:x.re})),model:q.model||''};
      return {...base,type:'mc',options:[],answer:0};
    });
    return {id:`rauka-wax-${lesson.id}`,number:String(index+1).padStart(2,'0'),title:lesson.title,category:'РАССЛЕДОВАНИЕ · ГРАВИТИ ФОЛЗ',level:src.level,time:`${lesson.mins||5} мин`,icon:'◈',accent:['amber','mint','violet'][index%3],brief:lesson.focus||src.lead,evidence:docs,tasks,source:'Rauka · дело «Убийство воскового Стэна»'};
  }
  const stories=(window.BLOCKS||[]).map(blockCase);
  const wax=(window.CASE?.lessons||[]).filter(x=>x.doc&&x.qs?.length).map((x,i)=>waxCase(x,i));
  window.RAUKA_CASES=[...stories,...wax.filter(Boolean)];
  // Show imported lessons first in the path and catalog, keep existing original cases in the archive.
  window.CASES.unshift(...window.RAUKA_CASES);
})();
