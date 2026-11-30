/* Questions keep their original grading records, even when they share a page. */
(function () {
  "use strict";
  const C = window.OlympiadApp;
  if (C?.school !== "spbu") return;
  const {byTask, h, button, main, R, handlers} = C;
  const byId = new Map();
  for (const paper of C.papers) {
    const sources = new Map();
    for (const t of paper.tasks) {
      const kind = t.audio ? "audio" : t.display.gap ? "gap" : t.topic === "Чтение" ? "reading" :
        t.skill === "Узнайте русское стихотворение" ? "poem" : "";
      const material = t.audio || t.layout.material;
      if (!kind || !material) continue;
      const key = kind+"\n"+material;
      if (!sources.has(key)) sources.set(key,{kind,material,ids:[]});
      const source = sources.get(key);
      source.ids.push(t.id);
      byId.set(t.id,source);
    }
  }

  function expand(ids) {
    const result = new Set();
    for (const id of ids) {
      if (result.has(id)) continue;
      for (const member of byId.get(id)?.ids || [id]) result.add(member);
    }
    return [...result];
  }
  function upgrade(run) {
    if (!run || run.finished || run.assignment || run.mode !== "practice") return;
    const current=run.ids[run.at];
    let ids;
    if(run.partScope) {
      // Earlier versions expanded scoped mistakes on start. Keep any work already done.
      const groups=new Set(Object.keys(run.partScope).map(id=>byId.get(id)).filter(Boolean));
      ids=run.ids.filter(id=>!groups.has(byId.get(id)) || run.partScope[id] || run.marks[id] || R.hasAnswer(run.answers[id]));
    } else ids=expand(run.ids);
    if (ids.length !== run.ids.length || ids.some((id,i)=>id!==run.ids[i])) {
      run.ids = ids;
      run.at = Math.max(0,ids.indexOf(current));
      C.save(run);
    }
  }
  for (const run of C.runs.values()) upgrade(run);
  const titles = {audio:"Аудирование",reading:"Чтение",poem:"Стихотворение",gap:"Текст с пропусками"};
  const currentRun = () => C.runs.get(C.path()[1]);
  const getTask = id => byTask.get(id).t;
  const excluded = t => t.origin === "disputed" || t.origin === "unavailable";
  const answered = (run,id) => R.hasAnswer(run.answers[id]);
  const rowSelector = "[data-source-question]";
  const rows = () => [...main.querySelectorAll(rowSelector)];
  const indexOf = row => Number(row.dataset.sourceQuestion);
  const isVerdict = t => /утверждение/iu.test(t.skill);
  const directions = {
    choice: {title:"Выберите один ответ", instruction:"Выберите один ответ на каждый вопрос."},
    binary: {title:"Верно или неверно?", instruction:"Отметьте, верно ли каждое утверждение."},
    ternary: {title:"Верно, неверно или не сказано?", instruction:"Отметьте, верно ли утверждение, неверно или об этом не сказано."},
    written: {title:"Впишите ответ", instruction:"Впишите ответ на каждый вопрос."},
    idiom: {instruction:"Подберите идиому для каждого пропуска."},
    gap: {instruction:"Выберите подходящий вариант для каждого пронумерованного пропуска."}
  };
  function directionFor(t) {
    if (t.display.gap) return t.skill.includes("идиому") ? directions.idiom : directions.gap;
    const part=t.layout.parts[0];
    if (isVerdict(t)) return (part?.options || t.sourceOptions)?.length===3 ? directions.ternary : directions.binary;
    return part?.textInput ? directions.written : directions.choice;
  }
  function sourcePanel(group,t,run) {
    if (group.kind === "audio") {
      const showText=t.transcript && (run.mode==="practice" || run.finished);
      return '<div class="source-player"><span>Учебная озвучка по расшифровке СПбГУ</span><audio controls preload="metadata" data-run="'+h(run.id)+'" src="'+h(C.localFile(t.audio))+'" aria-label="Запись к вопросам"></audio></div>'+
        (showText?'<details class="source-transcript"><summary>'+(run.finished?"Расшифровка аудирования":"Показать текст записи")+'</summary><div class="source-passage preserve" lang="zh-Hans">'+h(t.transcript)+'</div></details>':"");
    }
    return '<div class="source-passage preserve" lang="zh-Hans">'+(group.kind==="gap"?C.exerciseView.gaps(group.material,t.display):h(group.material))+'</div>';
  }
  function rowBody(t,run) {
    if (excluded(t)) {
      if(run.mode==="exam" && !run.finished)return '<p class="answer-origin">Расхождение в бланке · без оценки</p>';
      return '<p class="answer-origin">Расхождение в бланке · без оценки</p><details class="source-transcript"><summary>Почему пункт исключён</summary>'+
        (t.sourceOptions?.length?'<ul>'+t.sourceOptions.map(o=>'<li>'+h(o)+'</li>').join("")+'</ul>':"")+'<p>'+h(t.explanation || t.note)+'</p>'+C.solutionNote(t,0,"")+'</details>';
    }
    const value = run.answers[t.id]?.[0] || "";
    const show = run.finished || (run.mode==="practice" && !!run.marks[t.id]);
    const part = t.layout.parts[0], key = t.parts[0];
    let controls;
    if (part.textInput) {
      controls='<div class="spbu-entry"><label class="manual-response">'+h(t.display.label)+'<input data-group-input type="text" autocomplete="off" value="'+h(value)+'" '+(show?"readonly":"")+'></label>'+
        (!show && run.mode==="practice"?button("group-check","Проверить","outline","",value.trim()?"":"disabled"):"")+'</div>';
    } else {
      controls='<div class="group-options'+(isVerdict(t)?' binary':'')+'" role="group" aria-label="Варианты ответа">'+part.options.map((opt,i)=>{
        const num=String(i+1), picked=value===num, good=show && R.partCorrect(t,0,num);
        const style=good?" right":picked?(show?" mistaken":" chosen"):"";
        return '<button type="button" class="answer-option'+style+'" data-do="group-choice" data-value="'+num+'" aria-pressed="'+picked+'" '+(show?"disabled":'aria-keyshortcuts="'+num+'"')+'><kbd aria-hidden="true">'+num+'</kbd><span lang="zh-Hans">'+h(opt)+'</span></button>';
      }).join("")+'</div>';
    }
    let feedback="";
    if (show) {
      const correct=R.partCorrect(t,0,value);
      const solution=part.textInput?key.answer:part.options[Number(key.answer)-1];
      feedback='<p class="quick-verdict '+(correct?"positive":value?"negative":"neutral")+'" role="status"><strong>'+(correct?"Верно":value?"Неверно":"Без ответа")+'</strong>'+
        (correct?"":'<span>Верный ответ — '+h(solution)+'</span>')+'</p>';
    }
    return controls+feedback+(show?C.solutionNote(t,0,value):"")+(t.origin==="trainer"?'<p class="answer-origin">Ответ составлен для тренажёра</p>':"");
  }
  const rangeLabel = items => items.length===1 ? String(items[0].q.number) : items[0].q.number+"–"+items.at(-1).q.number;
  const completedCount = (run,ids) => ids.filter(id=>!excluded(getTask(id)) && answered(run,id)).length;

  function page(context) {
    const {t,p,run,review,route,mode,navigation}=context;
    const group=byId.get(t.id);
    if (C.spbuIdioms?.matches(group.ids)) return C.spbuIdioms.page(context,group.ids);
    const members=group.ids.filter(id=>run.ids.includes(id));
    const first=run.ids.indexOf(members[0]), last=run.ids.indexOf(members.at(-1));
    const nav=review?"review-jump":"jump";
    const count=members.filter(id=>!excluded(getTask(id))).length;
    const completed=completedCount(run,members);
    const questionTitle=group.kind==="audio"?"Вопросы к записи":group.kind==="gap"?"Пропуски в тексте":"Вопросы к тексту";
    const sections=[];
    for (const id of members) {
      const q=getTask(id), direction=directionFor(q);
      if (sections.at(-1)?.direction!==direction) sections.push({direction,items:[]});
      sections.at(-1).items.push({q,i:run.ids.indexOf(id)});
    }
    const split=sections.length>1 && (group.kind==="reading" || group.kind==="audio");
    const active=sections.findIndex(({items})=>items.some(({q})=>q.id===t.id));
    let questions=split?"":'<h2 class="source-subtitle">'+questionTitle+'</h2>';
    let links="";
    for (const [part,{direction,items}] of sections.entries()) {
      const headingId="source-section-"+items[0].i, labelId=headingId+"-links";
      const numbers=items.map(({q,i})=>button("group-focus",String(q.number),"source-link"+(answered(run,q.id)?" filled":""),i,
        'aria-label="Вопрос '+h(q.number)+'"'+(i===run.at?' aria-current="step"':""))).join("");
      if (split) {
        links+='<div class="source-nav-section" role="group" aria-labelledby="'+labelId+'"><span id="'+labelId+'">'+h(direction.title)+'</span><div class="source-nav-numbers">'+numbers+'</div></div>';
        if (part!==active) continue;
        questions+='<section class="source-section" aria-labelledby="'+headingId+'"><h2 id="'+headingId+'"><span>'+h(rangeLabel(items))+'.</span> '+h(direction.title)+'</h2>';
      } else {
        links+=numbers;
        questions+='<p class="source-instruction">'+h(rangeLabel(items))+'. '+h(direction.instruction)+'</p>';
      }
      for (const {q,i} of items) {
        questions+='<section class="source-question" data-source-question="'+i+'" tabindex="-1" aria-labelledby="q-'+i+'"><h3 id="q-'+i+'"><span class="source-number">'+h(q.number)+'</span><span'+(!q.display.gap && group.kind!=="poem"?' lang="zh-Hans"':"")+'>'+h(q.display.gap?"Пропуск "+q.display.gap:q.prompt)+'</span></h3><div class="group-response">'+rowBody(q,run)+'</div></section>';
      }
      if (split) questions+='</section>';
    }
    const head=titles[group.kind], stage=p.stage==="Заключительный"?"Финал":"Отбор";
    const previousPart=split && sections[active-1], nextPart=split && sections[active+1];
    const prev=previousPart ? button("group-focus","Назад · вопросы "+rangeLabel(previousPart.items),"plain",previousPart.items[0].i) :
      first>0 ? button(nav,"Назад","plain",first-1) : "";
    const next=nextPart ? button("group-focus","Далее · вопросы "+rangeLabel(nextPart.items),"primary",nextPart.items[0].i) :
      last+1<run.ids.length ? button(nav,"Следующее задание","primary",last+1) :
      review ? '<a class="primary" href="'+C.runHref(run.id)+'">К результатам</a>' : button("end-last","К результатам","primary");
    const pageNumber=split?' <span class="source-page-number">Страница '+(active+1)+' из '+sections.length+'</span>':"";
    const pageItems=split?sections[active].items:sections.flatMap(section=>section.items);
    const pageIds=pageItems.filter(({q})=>!excluded(q)).map(({q})=>q.id);
    const mapLabel=(pageItems.length===1?"Вопрос ":"Вопросы ")+rangeLabel(pageItems);
    const sourceLink=C.exerciseView.sourceLink(t,run,members.filter(id=>!excluded(getTask(id))));
    const map='<aside class="source-side source-group-map"><button type="button" class="source-map-toggle" data-do="source-map-toggle" aria-expanded="false" aria-controls="source-map-panel"><span>'+
      h(mapLabel)+' · <span data-page-answered>'+completedCount(run,pageIds)+'</span> из '+pageIds.length+'</span></button>'+
      '<div id="source-map-panel"><h2>Вопросы</h2><nav aria-label="Перейти к вопросу">'+links+'</nav><p class="source-count" aria-live="polite">Отвечено <b>'+completed+'</b> из '+count+'</p>'+
      '<span data-group-source>'+sourceLink+'</span>'+(review?"":button("finish",run.mode==="exam"?"Сдать вариант":"Завершить раунд","plain"))+'</div></aside>';
    return '<div class="source-work"><div class="lesson-top"><div><a href="'+route+'">'+(review?"К результатам":run.mode==="exam"?"К вариантам":"К темам")+'</a><span>'+h(mode)+'</span></div>'+navigation+'</div>'+
      '<div class="source-layout'+(split?' source-layout-split':'')+'">'+map+'<article class="exercise spbu-card source-sheet" data-source-sheet '+(split?'data-source-page="'+(active+1)+'" ':"")+'tabindex="-1" aria-labelledby="exercise-title"><header><h1 id="exercise-title">'+head+'</h1><p>'+h(stage+" "+R.year(p.year)+" · "+p.variant+" · "+C.gradeName(p.grade))+pageNumber+'</p></header>'+
      sourcePanel(group,t,run)+questions+'<div class="lesson-turn"><div>'+prev+'</div><div>'+next+'</div></div></article></div></div>';
  }

  function updatePosition(run,i) {
    const id=run.ids[i];
    for (const b of main.querySelectorAll(".source-link,.question-map .cell")) {
      const n=Number(b.dataset.value);
      if (n===i) b.setAttribute("aria-current","step");
      else b.removeAttribute("aria-current");
      if (b.classList.contains("cell")) b.classList.toggle("current",n===i);
    }
    const summary=main.querySelector(".question-map summary");
    if (summary) summary.textContent="Задание "+(i+1)+" из "+run.ids.length;
    const q=getTask(id);
    if (q.display.gap) {
      const panel=main.querySelector(".source-passage");
      panel.innerHTML=C.exerciseView.gaps(q.layout.material,q.display);
    }
  }
  function activate(run,i) {
    if (i===run.at) return;
    run.at=i;
    if (!run.finished) C.save(run);
    updatePosition(run,i);
  }
  function focusIndex(run,i) {
    if (main.querySelector("[data-idiom-sheet]")) return C.spbuIdioms.focusIndex(run,i);
    const row=main.querySelector('[data-source-question="'+i+'"]');
    if (!row) return false;
    activate(run,i);
    main.querySelector(".question-map")?.removeAttribute("open");
    main.querySelector(".source-map-toggle").setAttribute("aria-expanded","false");
    row.focus({preventScroll:true});
    const heading=row.previousElementSibling;
    const target=heading?.matches(".source-section > h2") ? heading : row;
    const sheet=row.closest(".source-sheet"), player=sheet.querySelector(".source-player");
    if (player) sheet.style.setProperty("--source-player-height",player.offsetHeight+"px");
    target.scrollIntoView({block:"start"});
    return true;
  }
  function restoreFocus(run) {
    if (main.querySelector("[data-idiom-sheet]")) return C.spbuIdioms.restoreFocus(run);
    const sheet=main.querySelector("[data-source-sheet]");
    if (!sheet || !run) return;
    const first=rows()[0];
    if (run.at!==indexOf(first) || Number(sheet.dataset.sourcePage)>1) focusIndex(run,run.at);
    else if (sheet.dataset.sourcePage) first.focus({preventScroll:true});
  }
  function updateAnswer(el,value,check) {
    const run=currentRun(), row=el.closest(rowSelector);
    if (!run || !row || run.finished) return;
    const i=indexOf(row), t=getTask(run.ids[i]);
    if (excluded(t) || run.marks[t.id]) return;
    activate(run,i);
    run.answers[t.id]=[value];
    if (check && run.mode==="practice") run.marks[t.id]={status:R.autoStatus(t,run),time:Date.now()};
    C.save(run);
    if (el.matches("input")) {
      const checkButton=row.querySelector('[data-do="group-check"]');
      if (checkButton) checkButton.disabled=!value.trim();
    } else {
      row.querySelector(".group-response").innerHTML=rowBody(t,run);
      row.focus({preventScroll:true});
      if (run.marks[t.id] && matchMedia("(max-width:760px)").matches) {
        row.querySelector(".quick-verdict").scrollIntoView({block:"nearest"});
      }
    }
    const filled=answered(run,t.id), side=main.querySelector(".source-side");
    side.querySelector('[data-value="'+i+'"]').classList.toggle("filled",filled);
    const members=byId.get(t.id).ids.filter(id=>run.ids.includes(id) && !excluded(getTask(id)));
    side.querySelector(".source-count b").textContent=completedCount(run,members);
    if (check) side.querySelector("[data-group-source]").innerHTML=C.exerciseView.sourceLink(t,run,members);
    side.querySelector("[data-page-answered]").textContent=completedCount(run,rows().map(r=>run.ids[indexOf(r)]));
    const cell=main.querySelector('.question-map .cell[data-value="'+i+'"]');
    if (cell) {
      const status=run.marks[t.id]?.status;
      if (status) cell.classList.add(status);
      cell.setAttribute("aria-label","Задание "+t.number+", "+(status==="correct"?"Верно":status==="wrong"?"На повторение":filled?"Есть ответ":"Без ответа"));
    }
  }
  handlers["source-map-toggle"]=(_,el)=>{
    el.setAttribute("aria-expanded",String(el.getAttribute("aria-expanded")!=="true"));
  };
  handlers["group-focus"]=v=>{
    const run=currentRun(), i=Number(v);
    if (!focusIndex(run,i)) return handlers[run.finished?"review-jump":"jump"](i);
    if (run.finished) history.replaceState(history.state,"",C.runHref(run.id)+"/review/"+i);
  };
  handlers["group-choice"]=(v,el)=>updateAnswer(el,v,true);
  handlers["group-check"]=(_,el)=>updateAnswer(el,el.closest(rowSelector).querySelector("input").value,true);
  main.addEventListener("input",e=>{if(e.target.matches("[data-group-input]")) updateAnswer(e.target,e.target.value,false);});
  main.addEventListener("focusin",e=>{
    const row=e.target.closest(rowSelector);
    if (row && !currentRun()?.finished) activate(currentRun(),indexOf(row));
  });
  main.addEventListener("keydown",e=>{
    const target=e.target;
    if (target.closest("[data-idiom-sheet]") || !target.closest("[data-source-sheet]") || e.isComposing || e.keyCode===229 || e.altKey || e.ctrlKey || e.metaKey || e.shiftKey ||
      target.closest("audio,summary,a") || (target.closest("button") && !target.closest("[data-do=group-choice]"))) return;
    const run=currentRun();
    if (!run || run.finished) return;
    const all=rows(), row=target.closest(rowSelector) || all.find(r=>indexOf(r)===run.at) || all[0];
    const input=target.matches("input");
    if (input && e.key!=="Enter") return;
    const option=!input && /^[1-9]$/.test(e.key) && row.querySelector('[data-do="group-choice"][data-value="'+e.key+'"]:enabled');
    if (option) {e.preventDefault();if(!e.repeat)option.click();return;}
    if (!["Enter"," "].includes(e.key) || target.matches("button")) return;
    const check=row.querySelector('[data-do="group-check"]:enabled');
    if (!check && !answered(run,run.ids[indexOf(row)]) && !excluded(getTask(run.ids[indexOf(row)]))) return;
    e.preventDefault();
    if (e.repeat) return;
    if (check) { check.click(); return; }
    const next=all[all.indexOf(row)+1];
    if (next) focusIndex(run,indexOf(next));
    else main.querySelector(".source-sheet .lesson-turn .primary")?.click();
  });
  C.groups=C.spbuGroups={source:id=>byId.get(id),has:id=>byId.has(id),expand,sample:(groups,size)=>C.sampleSources(groups,size,expand),page,focusIndex,restoreFocus};
})();
