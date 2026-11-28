(function(){
  "use strict";
  const C=window.EloApp;if(!C)return;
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
  const cat=t=>t.layout.practiceFormat==="tone"?"Фонетика":R.category(t.topic);
  const ordered=list=>[...new Set(list)].filter(Boolean).sort((a,b)=>a.localeCompare(b,"ru",{numeric:true}));
  const stamp=p=>`${R.year(p.year)} · ${gradeName(p.grade)} · ${p.stage.toLowerCase()} этап`;
  const title=p=>`${stamp(p)} · ${p.variant || "Комплект"}`;
  const sortRuns=()=>[...runs.values()].sort((a,b)=>b.updated-a.updated);
  const listForm=(f,section)=>[
    field("Класс","grade",C.grades.map(n=>[n,n+" класс"]),f.grade,"Все классы"),
    field("Этап","stage",["Отборочный","Заключительный"],f.stage,"Оба этапа"),
    field("Учебный год","year",years.map(y=>[y,R.year(y)]),f.year,"Все годы"),
    section==="archive" && Object.values(f).some(Boolean) ? button("clear-archive","Сбросить","plain") : ""
  ].join("");
  function paperRow(p){
    const noAudio=p.tasks.filter(t=>t.missingAudio && !t.audioAlternative).length;
    const draft=sortRuns().find(r=>r.mode==="exam" && r.paperId===p.id && !r.finished);
    return `<div class="paper-row"><div><b>${h(gradeName(p.grade))}</b><small>${h(p.variant)}${p.demo && p.variant!=='Демоверсия'?' · Демоверсия':''}${noAudio?` · ${taskCount(noAudio)} без записи`:""}</small></div><span>${h(p.stage)} этап</span><span>${taskCount(p.tasks.length)}</span>${button("exam",draft?"Продолжить":"Решать","outline",p.id)}</div>`;
  }
  function example(){
    const sample=allItems.find(({p,t})=>p.year==="2025-2026" && p.grade==="7–8" && /1/.test(p.variant) && String(t.number)==="2");
    if(!sample)return "";
    return `<aside class="example"><div class="example-line"><span>Из варианта ${R.year(sample.p.year)}</span><span>№ 2</span></div><h2>Сколько черт в иероглифе?</h2><div class="han-row" lang="zh-Hans" aria-label="填, 霓, 赚, 篇, 像">${[..."填霓赚篇像"].map(v=>`<span>${v}</span>`).join("")}</div>${button("sample","Решить задание","text-link",sample.t.id)}</aside>`;
  }
  pages.archive=()=>{
    const f=filters.archive;
    const selected=papers.filter(p=>R.matches(p,f));
    const seasons=years.filter(y=>selected.some(p=>p.year===y));
    const draft=sortRuns().find(r=>!r.finished);
    return `<section class="opening"><div><h1>Варианты олимпиады</h1><p>Тренажёр ЕЛО по китайскому языку для 7–11 классов. Решайте задания прошлых лет и сверяйтесь с ключами организаторов.</p><div class="opening-actions"><a class="primary" href="#/practice">Практика по темам</a>${draft?`<a class="text-link" href="${runHref(draft.id)}">Продолжить попытку</a>`:""}</div></div>${example()}</section>
      <section class="catalog"><div class="section-head"><h2>Архив вариантов</h2><span>${paperCount(selected.length)}</span></div><div class="filters">${listForm(f,"archive")}</div>
      ${seasons.length ? seasons.map((y,i)=>{const group=selected.filter(p=>p.year===y);return `<details class="season" ${i===0?"open":""}><summary><strong>${R.year(y)}</strong><span>${paperCount(group.length)}</span></summary><div class="paper-list">${group.map(paperRow).join("")}</div></details>`;}).join("") : `<div class="empty">В архиве нет комплекта для выбранных условий. ${button("clear-archive","Показать все варианты","text-link")}</div>`}</section>`;
  };
  handlers["clear-archive"]=()=>{
    if (C.path()[1] === "grade") history.replaceState(null, "", "#/archive");
    filters.archive={};
    render();
  };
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
    const selected=roundSelection(f.topics,groups);
    const categories=ordered([...byTopic.keys(),...f.topics.keys()]);
    return `<section class="page-title"><h1>Практика по темам</h1><p>Отметьте одну или несколько тем. Кнопка «Виды» позволяет выбрать задания внутри каждой темы.</p></section><div class="practice-layout"><section class="topic-panel"><h2>Темы раунда</h2><details class="practice-refine" ${f.showFilters?"open":""}><summary>${h([f.grade?f.grade+" класс":"Все классы",f.stage,f.year?R.year(f.year):""].filter(Boolean).join(" · "))} · Фильтры</summary><div class="filters">${listForm(f,"practice")}</div>
      ${incomplete ? field("Материалы для аудирования","incomplete",[["no","Только с записью или текстом"],["yes","Включая задания без записи"]],f.incomplete||"no",null):""}
      </details><div class="practice-topics"><button type="button" class="all-topics" data-do="category" data-value="" aria-pressed="${!f.topics.size}"><span>Все темы</span><small>${total}</small></button>
      ${categories.map(topic=>topicRow(topic,byTopic.get(topic)||[],f)).join("")}</div></section>
      <aside class="setup"><h2>Ваш раунд</h2><p aria-live="polite">${selected?"Доступно":"Все темы ·"} ${taskCount(count)}</p>
      ${selected?'<ul class="round-topics">'+selected+'</ul>':""}
      ${formats.length?field("Формат практики","format",formats,f.format,"Все форматы"):""}${field("Размер раунда","size",sizes.map(n=>[String(n),taskCount(n)]),String(size),null)}
      ${button("practice","Начать практику","primary","",count && !unavailable?"":"disabled")}${unavailable?'<small>Измените фильтры или снимите выбор с темы или вида без заданий.</small>':""}</aside></div>`;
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
  handlers.practice=()=>{
    const f=filters.practice,{groups}=practicePool(),size=Number(f.size);
    if(groups.some(group=>!group.items.length))return;
    const batch=groups.length===1?R.sample(groups[0].items,size):R.mixedSample(groups.map(group=>group.items),size);
    const title=[...f.topics].map(([topic,kinds])=>kinds.size?topic+" ("+[...kinds].join(", ")+")":topic).join(" · ");
    start("practice",[title,C.practiceFormats.names[f.format]].filter(Boolean).join(" · ") || "Все темы",batch.map(({t})=>t.id));
  };
  function runRow(run){
    
    const attempted=run.ids.filter(id=>R.hasAnswer(run.answers[id])).length;
    const done=run.finished;
    return `<div class="run-row"><div><b>${h(run.title)}</b><small>${run.mode==="exam"?"Полный вариант":"Практика"} · ${new Date(run.updated).toLocaleDateString("ru-RU")} · ${done?taskCount(run.ids.length):"Заполнено "+attempted+" из "+run.ids.length}</small></div><a class="outline" href="${runHref(run.id)}">${done?"Разбор":"Продолжить"}</a></div>`;
  }
  pages.progress=()=>{
    const sorted=sortRuns(), plan=R.learningProgress(sorted,byTask), mistakes=plan.ids;
    return `<section class="page-title"><h1>Мой прогресс</h1><p>Здесь хранятся ваши попытки и задания для повторения в этом браузере.</p></section>
      <div class="progress-strip"><div><strong>${plan.checked}</strong><span>Проверено заданий</span></div><div><strong>${plan.correct}</strong><span>Верных ответов</span></div><div><strong>${mistakes.length}</strong><span>На повторение</span></div></div>
      ${mistakes.length?`<section class="repeat"><div><h2>Работа над ошибками</h2><p>${taskCount(mistakes.length)} для повторения.</p></div>${button("mistakes","Повторить ошибки","primary")}</section>`:""}
      <section><div class="section-head"><h2>Мои попытки</h2>${C.compareLink()}</div>${sorted.length ? sorted.map(runRow).join("") : '<div class="empty">Здесь появится первый сохранённый вариант или тематический раунд. <a href="#/archive">Выбрать вариант</a></div>'}</section>`;
  };
  handlers.mistakes=()=>{
    const plan=R.learningProgress(runs.values(),byTask);
    start("practice","Работа над ошибками",plan.ids,null,plan.partScope);
  };
  const videos=[
    ["2025/26 · Отборочный этап · 9 и 10–11 классы","https://disk.yandex.ru/i/ZDL09ZW69j4bkw"],
    ["2025/26 · Заключительный этап · 9 и 10–11 классы","https://disk.yandex.ru/i/VTiSzg-tKmCQ5Q"],
    ["2025/26 · Заключительный этап · 7–8 классы","https://disk.yandex.ru/i/SMKygfYLcPoxug"],
    ["2024/25 · Заключительный этап · 10–11 классы","https://disk.yandex.ru/i/VZ-ejMDrP1bYFw"]];
  pages.sources=()=>{
    const f=filters.sources, names=Object.keys(C.files);
    return `<section class="page-title"><h1>Источники и материалы</h1><p>${window.ELO_BANK.siteOnly ? "Задания и записи для аудирования взяты из материалов ЕЛО по китайскому языку." : "Оригинальные бланки, ответы, критерии и аудиозаписи из архива ЕЛО по китайскому языку."}</p></section><div class="sources-intro"><div><h2>Архив организаторов</h2><p><a href="https://elo.linguanet.ru/" target="_blank" rel="noopener">Сайт ЕЛО МГЛУ</a> · <a href="https://disk.yandex.ru/d/w2EN19ckpMFUZw" target="_blank" rel="noopener">Архив МГЛУ</a> · <a href="https://olimpiada.ru/activity/5003/tasks" target="_blank" rel="noopener">Олимпиада.ру</a></p></div><details><summary>Видеоразборы МГЛУ</summary><ul>${videos.map(([name,url])=>`<li><a href="${url}" target="_blank" rel="noopener">${h(name)}</a></li>`).join("")}</ul></details></div>
    <p class="source-credit">Контуры иероглифов — Hanzi Writer Data, Make Me a Hanzi и Arphic Technology. <a href="assets/components/ARPHICPL.txt">Лицензия Arphic Public License</a>.</p>${window.ELO_BANK.siteOnly ? "" : `<h2>Материалы по годам</h2><div class="filters">${listForm(f,"sources")}</div>${years.map(y=>{
      const paths=names.filter(path=>{const [year,stage,grade]=path.split("/");return year===y&&R.matches({year,stage:stage.split(" ")[0],grade:grade.split(" ")[0]},f);});
      if(!paths.length)return "";
      const groups=ordered(paths.map(s=>s.split("/").slice(1,-1).join(" / ")));
      return `<details class="season"><summary><strong>${R.year(y)}</strong><span>${R.numeral(paths.length,["файл","файла","файлов"])}</span></summary>${groups.map(group=>`<h3>${h(group)}</h3><ul class="source-list">${paths.filter(s=>s.split("/").slice(1,-1).join(" / ")===group).map(s=>`<li>${linkFile(s)}</li>`).join("")}</ul>`).join("")}</details>`;
    }).join("")||'<p class="empty">Для выбранных условий в архиве нет файлов.</p>'}`}`;
  };
  Object.assign(C,{cat,skill,stamp,title,sortRuns,runRow});
})();
