(function(){
  "use strict";
  const C=window.OlympiadApp;if(!C)return;
  const {R,papers,byPaper,byTask,years,h,button,field,taskCount,paperCount,gradeName,linkFile,filters,pages,handlers,runs,save,start,render,runHref}=C;
  const allItems=[...byTask.values()];
  const formatSkills={pairs:"Антонимы",clock:"Обозначение времени",radical:"Графемы и ключи",
    tone:"Тоны",order:"Порядок частей высказывания",reading:"Понимание текста"};
  function skill(t){
    const layout=t.layout;
    if(formatSkills[layout.practiceFormat])return formatSkills[layout.practiceFormat];
    if(layout.parts?.some(p=>p.insertion))return "Место слова в предложении";
    if(/^(?:Сколько черт|(?:Определите|Укажите) количество черт)/i.test(layout.instruction))return "Количество черт";
    return t.skill||t.topic;
  }
  const cat=t=>t.category || (t.layout.practiceFormat==="tone"?"Фонетика":R.category(t.topic));
  const ordered=list=>[...new Set(list)].filter(Boolean).sort((a,b)=>a.localeCompare(b,"ru",{numeric:true}));
  const stamp=p=>`${R.year(p.year)} · ${gradeName(p.grade)} · ${p.stage}`;
  const title=p=>`${stamp(p)} · ${p.variant || "Комплект"}`;
  const sortRuns=()=>[...runs.values()].sort((a,b)=>b.updated-a.updated);
  const listForm=f=>[
    field("Класс","grade",C.grades.map(n=>[n,n+" класс"]),f.grade,"Все классы"),
    field("Этап","stage",C.olympiad.stages.map(s=>s.label),f.stage,"Все этапы"),
    field("Учебный год","year",years.map(y=>[y,R.year(y)]),f.year,"Все годы")
  ].join("");
  handlers.exam=id=>{
    const p=byPaper.get(id);
    const draft=sortRuns().find(r=>r.mode==="exam" && r.paperId===id && !r.finished);
    if(draft){location.hash=runHref(draft.id);return;}
    start("exam",title(p),p.tasks.map(t=>t.id),id);
  };
  handlers.sample=id=>start("practice","Задание из варианта", [id]);
  function practicePool() {
    const f=filters.practice, matching=allItems.filter(({p})=>R.matches(p,f));
    const usable=({t})=>!t.missingAudio || t.audioAlternative;
    const candidates=f.incomplete==="yes"?matching:matching.filter(usable);
    const byTopic=new Map();
    for(const item of candidates){
      const topic=cat(item.t);
      if(!byTopic.has(topic))byTopic.set(topic,[]);
      byTopic.get(topic).push(item);
    }
    const groups=[];
    for(const [topic,kinds] of f.topics){
      const items=byTopic.get(topic) || [];
      if(!kinds.size)groups.push({topic,name:"",items});
      for(const name of kinds)groups.push({topic,name,items:items.filter(({t})=>skill(t)===name)});
    }
    if(!groups.length)groups.push({topic:"",name:"",items:candidates});
    const formats=Object.entries(C.practiceFormats.names).filter(([key])=>
      groups.every(group=>group.items.some(({t})=>t.layout.practiceFormat===key)));
    if(!formats.some(([key])=>key===f.format))f.format="";
    if(f.format){
      for(const group of groups)group.items=group.items.filter(({t})=>t.layout.practiceFormat===f.format);
    }
    return {byTopic,groups,formats,incomplete:matching.filter(item=>!usable(item)).length,
      total:candidates.length, count:groups.reduce((sum,group)=>sum+group.items.length,0)};
  }
  function topicRow(topic,items,f){
    const selected=f.topics.get(topic), open=f.openTopics.has(topic);
    const panelId="practice-skills-"+encodeURIComponent(topic);
    const kinds=ordered([...items.map(({t})=>skill(t)),...(selected||[])]);
    const checked=selected?" checked":"";
    const options=open?kinds.map(name=>`<label><input type="checkbox" data-skill value="${h(name)}"${selected?.has(name)?" checked":""}><span>${h(name)}</span></label>`).join(""):"";
    return `<div class="practice-topic" data-topic="${h(topic)}"><div class="topic-line">
      <label class="topic-select"><input type="checkbox" data-category value="${h(topic)}"${checked}><span>${h(topic)}</span></label>
      <small>${items.length}</small><button type="button" class="topic-disclosure" data-do="toggle-skills" data-value="${h(topic)}" aria-label="Виды заданий — ${h(topic)}" aria-expanded="${open}" aria-controls="${panelId}">Виды <span aria-hidden="true">${open?"▴":"▾"}</span></button></div>
      <div class="topic-options" id="${panelId}"${open?"":" hidden"}>
        ${open?`<button type="button" data-do="all-skills" data-value="${h(topic)}" class="all-kinds" aria-pressed="${!!selected && !selected.size}">Все виды</button><fieldset><legend class="visually-hidden">Виды заданий — ${h(topic)}</legend>${options}</fieldset>`:""}
      </div></div>`;
  }
  function roundSelection(topics,groups){
    return [...topics].map(([topic,kinds])=>{
      const entries=groups.filter(group=>group.topic===topic);
      const names=kinds.size ? entries.map(group=>h(group.name)+(group.items.length?"":" (нет заданий)")).join(", ")
        : entries[0].items.length?"Все виды":"Нет заданий с такими фильтрами";
      return `<li><strong>${h(topic)}</strong><span>${names}</span></li>`;
    }).join("");
  }
  pages.practice=()=>{
    const f=filters.practice,{byTopic,groups,formats,total,count,incomplete}=practicePool();
    const size=Math.max(Number(f.size),groups.length);
    const sizes=[...new Set([5,10,20,size,groups.length])].filter(k=>k>=Math.max(5,groups.length)).sort((a,b)=>a-b);
    const unavailable=groups.some(group=>!group.items.length);
    const selected=roundSelection(f.topics,groups), round=prepare(groups);
    const categories=ordered([...byTopic.keys(),...f.topics.keys()]);
    return `<section class="page-title"><h1>Практика по темам</h1><p>Отметьте одну или несколько тем. Кнопка «Виды» позволяет выбрать задания внутри каждой темы.</p></section>${C.resumeCard()}<div class="practice-layout"><section class="topic-panel"><h2>Темы раунда</h2><details class="practice-refine" ${f.showFilters?"open":""}><summary>${h([f.grade?f.grade+" класс":"Все классы",f.stage,f.year?R.year(f.year):""].filter(Boolean).join(" · "))} · Фильтры</summary><div class="filters">${listForm(f)}</div>
      ${incomplete ? field("Материалы для аудирования","incomplete",[["no","Только с записью или текстом"],["yes","Включая задания без записи"]],f.incomplete||"no",null):""}
      </details><div class="practice-topics"><button type="button" class="all-topics" data-do="category" data-value="" aria-pressed="${!f.topics.size}"><span>Все темы</span><small>${total}</small></button>
      ${categories.map(topic=>topicRow(topic,byTopic.get(topic)||[],f)).join("")}</div></section>
      <aside class="setup"><h2>Ваш раунд</h2><p aria-live="polite">${selected?"Доступно":"Все темы ·"} ${taskCount(count)}</p>
      ${selected?'<ul class="round-topics">'+selected+'</ul>':""}
      ${formats.length?field("Формат практики","format",formats,f.format,"Все форматы"):""}${field("Размер раунда","size",sizes.map(n=>[String(n),taskCount(n)]),String(size),null)}
      <div class="round-launch"><strong data-round-volume>${round?h(volume(round.ids)):"Нет доступных заданий"}</strong>${button("practice","Начать практику","primary","",round?"":"disabled")}</div>${round?C.shareControls():""}${unavailable?'<small>Измените фильтры или снимите выбор с темы или вида без заданий.</small>':""}</aside></div>`;
  };
  C.main.addEventListener("toggle",e=>{
    if(e.target.matches(".practice-refine") && e.target.isConnected)filters.practice.showFilters=e.target.open;
  },true);
  function refreshTopic(topic,selector){
    const row='.practice-topic[data-topic="'+CSS.escape(topic)+'"]';
    const scroll=C.main.querySelector(row+" fieldset")?.scrollTop || 0;
    render();
    const list=C.main.querySelector(row+" fieldset");
    if(list)list.scrollTop=scroll;
    (C.main.querySelector(row+" "+selector) || C.main.querySelector(".all-topics"))?.focus({preventScroll:true});
  }
  C.main.addEventListener("change",e=>{
    const input=e.target;
    if(!input.matches("input[data-skill],input[data-category]"))return;
    const f=filters.practice,topic=input.closest("[data-topic]").dataset.topic;
    if(input.hasAttribute("data-category")){
      if(input.checked)f.topics.set(topic,new Set());
      else f.topics.delete(topic);
      refreshTopic(topic,"[data-category]");
      return;
    }
    if(!f.topics.has(topic))f.topics.set(topic,new Set());
    const kinds=f.topics.get(topic);
    if(input.checked)kinds.add(input.value);
    else kinds.delete(input.value);
    refreshTopic(topic,'[data-skill][value="'+CSS.escape(input.value)+'"]');
  });
  handlers["toggle-skills"]=topic=>{
    const open=filters.practice.openTopics;
    if(open.has(topic))open.delete(topic);else open.add(topic);
    refreshTopic(topic,'[data-do="toggle-skills"]');
  };
  handlers["all-skills"]=topic=>{
    filters.practice.topics.set(topic,new Set());
    refreshTopic(topic,'[data-do="all-skills"]');
  };
  handlers.category=()=>{
    filters.practice.topics.clear();
    filters.practice.openTopics.clear();
    render();C.main.querySelector(".all-topics")?.focus({preventScroll:true});
  };
  function sampleSources(groups,size,expand) {
    const picked = new Set(), covered = new Set();
    const pools = groups.map(({items})=>R.sample(items,Math.min(items.length,Math.max(size,groups.length))));
    const add = ({t}) => {
      for (const id of expand([t.id])) picked.add(id);
    };
    // Cover every requested kind before filling the remaining places.
    for (const [index,pool] of pools.entries()) {
      if (!pool.length) continue;
      if (!groups[index].items.some(({t})=>picked.has(t.id))) add(pool[0]);
      covered.add(pool[0].t.id);
    }
    const rest = pools.flat().filter(({t})=>!covered.has(t.id));
    for (const item of R.sample(rest,rest.length)) {
      if (picked.size >= size) break;
      add(item);
    }
    return [...picked].map(id=>byTask.get(id));
  }

  C.sampleSources=sampleSources;
  let prepared=null;
  function prepare(groups) {
    const f=filters.practice, size=Number(f.size);
    const key=JSON.stringify([size,f.grade,f.stage,f.year,f.incomplete,f.format,[...f.topics].map(([topic,set])=>[topic,[...set]])]);
    if(prepared?.key===key)return prepared;
    if(groups.some(group=>!group.items.length))return prepared=null;
    const sources=C.groups;
    const batch=sources?.expand && groups.some(g=>g.items.some(({t})=>sources.expand([t.id]).length>1))
      ? sampleSources(groups,size,sources.expand)
      : groups.length===1?R.sample(groups[0].items,size):R.mixedSample(groups.map(group=>group.items),size);
    const selected=batch.map(({t})=>t.id), ids=sources?.expand?.(selected) ?? selected;
    const topics=[...f.topics].map(([topic,kinds])=>kinds.size?topic+" ("+[...kinds].join(", ")+")":topic).join(" · ");
    const title=[topics,C.practiceFormats.names[f.format]].filter(Boolean).join(" · ") || "Все темы";
    return prepared={key,ids,title,mode:"practice"};
  }
  function volume(ids) {
    const sources=C.groups, texts=new Set(), audio=new Set();
    for(const id of ids) {
      const group=sources?.source?.(id);
      if(group?.kind==="audio")audio.add(group);
      else if(["reading","gap","cloze","poem","transcript"].includes(group?.kind))texts.add(group);
    }
    const sum=R.responseSummary({ids,answers:{},marks:{}},byTask);
    const counts=[];
    if(texts.size)counts.push(R.numeral(texts.size,["текст","текста","текстов"]));
    if(audio.size)counts.push(R.numeral(audio.size,["запись","записи","записей"]));
    counts.push(R.numeral(sum.total,["пункт","пункта","пунктов"]));
    return counts.join(" · ");
  }
  handlers.practice=()=>{
    const round=prepare(practicePool().groups);
    if(!round)return;
    start("practice",round.title,round.ids,null,null,round.assignment);
    prepared=null;
  };
  C.preparedRound=()=>prepare(practicePool().groups);
  function runRow(run){
    
    const counts=R.responseSummary(run,byTask);
    const done=run.finished;
    return `<div class="run-row"><div><b>${h(run.title)}</b><small>${run.mode==="exam"?"Полный вариант":"Практика"} · ${new Date(run.updated).toLocaleDateString("ru-RU")} · ${done?taskCount(run.ids.length):"Отвечено на "+counts.answered+" из "+counts.total+" пунктов"}</small></div><a class="outline" href="${runHref(run.id)}">${done?"Разбор":"Продолжить"}</a></div>`;
  }
  pages.progress=()=>{
    const sorted=sortRuns(), counts=R.responseHistory(sorted,byTask), mistakes=counts.mistakes.ids;
    return `<section class="page-title"><h1>Мой прогресс</h1><p>Здесь хранятся ваши попытки и задания для повторения в этом браузере.</p></section>
      <div class="progress-strip"><div><strong>${counts.correct+counts.wrong}</strong><span>Проверено пунктов</span></div><div><strong>${counts.correct}</strong><span>Верных ответов</span></div><div><strong>${counts.wrong}</strong><span>Ошибки</span></div><div><strong>${counts.skipped}</strong><span>Пропущено</span></div></div>
      ${mistakes.length?`<section class="repeat"><div><h2>Работа над ошибками</h2><p>${taskCount(mistakes.length)} для повторения.</p></div>${button("mistakes","Повторить ошибки","primary")}</section>`:""}
      ${counts.skipped?button("missed-history","Потренировать пропущенные","outline"):""}
      <section><div class="section-head"><h2>Мои попытки</h2>${C.compareLink()}</div>${sorted.length ? sorted.map(runRow).join("") : '<div class="empty">Здесь появится первый сохранённый вариант или тематический раунд. <a href="#/archive">Выбрать вариант</a></div>'}</section>`;
  };
  handlers.mistakes=()=>{
    const plan=R.responseHistory(runs.values(),byTask).mistakes;
    start("practice","Работа над ошибками",plan.ids,null,plan.partScope);
  };
  handlers["missed-history"]=()=>{
    const plan=R.responseHistory(runs.values(),byTask).blanks;
    start("practice","Пропущенные пункты",plan.ids,null,plan.partScope);
  };
  function sourceFileList() {
    if (C.bank.siteOnly) return "";
    const f = filters.sources;
    const other = new Set(Object.keys(C.files));
    const byYear = new Map(years.map(year => [year, new Set()]));
    for (const paper of papers) {
      const paths = new Set([
        ...(paper.sources || []), paper.source, paper.keySource, paper.gradingSource,
        ...paper.tasks.flatMap(t => [t.source, t.keySource, t.criteriaSource, t.audio])
      ]);
      const matches = R.matches(paper, f);
      for (const path of paths) {
        if (!path || !C.localFile(path)) continue;
        other.delete(path);
        if (matches) byYear.get(paper.year).add(path);
      }
    }
    function fileLinks(paths) {
      return '<ul class="source-list">' + paths.map(path => '<li>'+linkFile(path)+'</li>').join("") + '</ul>';
    }
    const sections = [];
    for (const [year,paths] of byYear) {
      if (!paths.size) continue;
      const groups = new Map();
      for (const path of ordered([...paths])) {
        const folders = path.split("/").slice(0,-1);
        if (folders[0] === year) folders.shift();
        const group = folders.join(" / ");
        if (!groups.has(group)) groups.set(group,[]);
        groups.get(group).push(path);
      }
      const files = [...groups].map(([group,groupPaths]) => (group ? '<h3>'+h(group)+'</h3>' : '') + fileLinks(groupPaths)).join("");
      sections.push(`<details class="season"><summary><strong>${h(R.year(year))}</strong><span>${R.numeral(paths.size,["файл","файла","файлов"])}</span></summary>${files}</details>`);
    }
    if (other.size && !f.grade && !f.stage && !f.year) {
      sections.push('<details class="season"><summary><strong>Другие материалы</strong></summary>'+fileLinks(ordered([...other]))+'</details>');
    }
    return '<h2>Материалы по годам</h2><div class="filters">'+listForm(f)+'</div>'+
      (sections.join("") || '<p class="empty">Для выбранных условий в архиве нет файлов.</p>');
  }
  pages.sources=()=>`<section class="page-title"><h1>Источники и материалы</h1><p>${h(C.olympiad.name)} · Китайский язык</p></section>${sourceFileList()}`;
  Object.assign(C,{cat,skill,stamp,title,sortRuns,runRow,sourceFileList});
})();
