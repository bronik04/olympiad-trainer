/* A source belongs to one paper. Each answer still belongs to its original task and part. */
(function () {
  "use strict";
  const C=window.OlympiadApp;
  if(C?.school!=="elo")return;
  const {h,button,main,R,handlers,sessionParts:S}=C;
  const byId=new Map();
  function passage(t){
    const text=t.layout.material || "";
    if(text.startsWith("Все пункты задания\n"))return "";
    // The two exercises refer to the same passage under different printed instructions.
    return text.replace(/^(?:приведенные суждения\.|Текст из задания 14)\s*\n/u,"").trim();
  }
  for(const p of C.papers){
    const texts=new Set(p.tasks.filter(t=>t.topic==="Чтение" || t.layout.materialTitle==="Текст для чтения" ||
      /пропуск.*в текст/iu.test(t.layout.instruction)).map(passage).filter(Boolean));
    const sources=new Map();
    for(const t of p.tasks){
      const text=passage(t);
      const kind=t.audio?"audio":t.audioAlternative && text?"transcript":texts.has(text)?"reading":/__[AА]__/.test(text) && /__[EЕ]__/.test(text)?"cloze":t.missingAudio?"missing":t.topic==="Чтение"?"individual":"";
      if(!kind)continue;
      const key=kind+"\n"+(kind==="audio"?t.audio:text || t.id);
      if(!sources.has(key))sources.set(key,{kind,text,ids:[]});
      const source=sources.get(key);
      source.ids.push(t.id);byId.set(t.id,source);
    }
  }
  function expand(ids){
    const selected=new Set();
    for(const id of ids)for(const member of byId.get(id)?.ids || [id])selected.add(member);
    return [...selected];
  }
  for(const run of C.runs.values()){
    if(run.mode!=="practice" || run.finished || run.partScope || run.assignment)continue;
    const ids=expand(run.ids), current=run.ids[run.at];
    if(ids.length===run.ids.length && ids.every((id,i)=>id===run.ids[i]))continue;
    run.ids=ids;run.at=Math.max(0,ids.indexOf(current));C.save(run);
  }
  const currentRun=()=>C.runs.get(C.path()[1]);
  const task=id=>C.byTask.get(id).t;
  const displayed=(group,run)=>group.ids.filter(id=>run.ids.includes(id));
  function checksTogether(t,run){
    return run.mode==="practice" && t.mode==="auto" && ["reading","cloze","individual"].includes(byId.get(t.id)?.kind);
  }
  function indices(t,run){
    return S.partsFor(t,run).length?R.partIndices(t,run):[0];
  }
  function partLabel(t,i,run){
    return S.partsFor(t,run).length?C.labelFor(t,i):"Ответ";
  }
  function filled(t,run,i){
    const values=run.answers[t.id];
    return R.hasAnswer(Array.isArray(values)?values[i]:values);
  }
  function warnBeforeChecking(t,run){
    const missing=indices(t,run).filter(i=>!t.layout.conflictParts?.includes(C.labelFor(t,i)) && !filled(t,run,i));
    if(!missing.length)return false;
    const count=missing.length, first=missing[0];
    const message=(count===1?"Остался ":"Осталось ")+R.numeral(count,["пункт","пункта","пунктов"])+" без ответа.";
    const check=taskEl(t.id).querySelector('[data-do="check-answers"]');
    if(check){
      check.outerHTML='<div class="elo-check-warning"><p role="status">'+h(message)+' После проверки ответы изменить нельзя.</p><div>'+
        button("elo-resume","Перейти к пункту "+partLabel(t,first,run),"primary",first)+
        button("check-with-skips","Проверить с пропусками","plain")+'</div></div>';
      taskEl(t.id).querySelector('[data-do="elo-resume"]').focus();
    }
    return true;
  }
  function section(t,run,review){
    const m=t.layout;
    const requirements=m.requirements?'<details class="reading-source"><summary>Требования к работе</summary><div class="reading-text preserve">'+h(m.requirements)+'</div></details>':"";
    let instructions=m.instruction;
    if(m.practiceFormat==="reading")instructions="Для каждого утверждения выберите ответ по тексту.";
    if(m.parts?.length>1 && instructions==="Прослушайте запись и ответьте на вопрос.")instructions="Прослушайте запись и выберите один ответ на каждый вопрос.";
    const supplement=t.audio && passage(t)?'<div class="reading-text preserve">'+C.visualPractice.taskText(passage(t))+'</div>':"";
    return '<section class="elo-task" data-elo-task="'+h(t.id)+'"><header><p class="preserve">'+h(instructions)+'</p></header>'+
      (m.lengthHint?'<p class="length-hint">'+h(m.lengthHint)+'</p>':"")+requirements+supplement+
      S.material(t,run,review,false)+'<div class="interactive">'+S.interactive(run,review,t,true)+'</div></section>';
  }
  function sourcePanel(group,run,t,review){
    if(group.kind==="individual")return "";
    if(group.kind==="audio"){
      const audio=C.localFile(t.audio);
      const transcript=group.ids.map(id=>task(id).transcript).find(Boolean);
      const showTranscript=transcript && (review || run.mode==="practice" && displayed(group,run).some(id=>run.marks[id]));
      const details=showTranscript?'<details class="source-transcript"><summary>Текст аудиозаписи</summary><div class="source-passage preserve" lang="zh-Hans">'+h(transcript)+'</div></details>':"";
      return audio?'<div class="source-player"><span>Аудиозапись к заданиям</span><audio controls preload="metadata" data-run="'+h(run.id)+'" src="'+h(audio)+'" aria-label="Аудиозапись задания"></audio></div>'+details:'<p class="resource-note">Аудиозапись недоступна в этом комплекте.</p>';
    }
    if(group.kind==="missing")return '<p class="resource-note">'+h(t.note || "Аудиозапись отсутствует в архиве этого комплекта.")+'</p>';
    const guided=!review && run.mode==="practice" && t.layout.practiceFormat==="reading";
    return (group.kind==="transcript"?'<h2 class="elo-transcript-label">Расшифровка организаторов</h2>':"")+
      '<div class="source-passage preserve" data-elo-passage'+(guided?' data-guided-passage':"")+'>'+
      (guided?C.visualPractice.passage(group.text,S.currentQuotes(t,run)):C.visualPractice.taskText(group.text))+'</div>';
  }
  function navContents(t,run){
    return '<div class="elo-nav-letters">'+indices(t,run).map(i=>{
      const active=S.stepFor(run,t).at===i, label=partLabel(t,i,run);
      return button("elo-focus",label,"source-link"+(filled(t,run,i)?" filled":""),i,'data-task="'+h(t.id)+'" aria-label="Задание '+h(t.number)+', '+h(label)+'"'+(active?' aria-current="step"':""));
    }).join("")+'</div>';
  }
  function progress(t,run){
    const parts=indices(t,run);
    return 'Отвечено <b>'+parts.filter(i=>filled(t,run,i)).length+'</b> из '+parts.length;
  }
  function page({t,p,run,review,route,mode,navigation}){
    const group=byId.get(t.id);
    const listening=["audio","transcript","missing"].includes(group.kind), prev=run.at-1, next=run.at+1;
    const forward=next<run.ids.length?button(review?"review-jump":"jump","Следующее задание","primary",next):
      review?'<a class="primary" href="'+C.runHref(run.id)+'">К результатам</a>':button("end-last",run.mode==="exam"?"Перейти к сдаче":"К результатам","primary");
    return '<div class="source-work"><div class="lesson-top"><div><a href="'+route+'">'+(review?"К результатам":run.mode==="exam"?"К вариантам":"К темам")+'</a><span>'+mode+'</span></div>'+navigation+'</div>'+
      '<article class="exercise source-layout elo-layout" data-elo-sheet data-source-sheet tabindex="-1" aria-labelledby="elo-title"><div class="source-sheet elo-body"><header><h1 id="elo-title">'+(listening?"Аудирование":group.kind==="cloze"?"Текст с пропусками":"Чтение")+'</h1><p>'+h(C.stamp(p))+' · '+h(p.variant)+'</p></header>'+
      sourcePanel(group,run,t,review)+'<h2 class="source-subtitle">Задание '+h(t.number)+'</h2>'+
      section(t,run,review)+'<div class="lesson-turn"><div>'+(prev>=0?button(review?"review-jump":"jump","Назад","plain",prev):"")+'</div>'+forward+'</div></div>'+
      '<aside class="source-side elo-side"><details class="elo-map"><summary>Пункты задания</summary><nav aria-label="Пункты задания">'+navContents(t,run)+'</nav></details>'+
      '<p class="source-count">'+progress(t,run)+'</p>'+(review?"":button("finish",run.mode==="exam"?"Сдать вариант":"Завершить раунд","plain"))+'</aside></article></div>';
  }
  function taskEl(id){return main.querySelector('[data-elo-task="'+CSS.escape(id)+'"]');}
  function rowEl(run){const id=run.ids[run.at];return taskEl(id)?.querySelector('[data-item="'+S.stepFor(run,task(id)).at+'"]');}
  function updateNav(run){
    const id=run.ids[run.at],section=taskEl(id);
    if(!section)return;
    const active=S.stepFor(run,task(id)).at;
    for(const b of main.querySelectorAll('[data-do="elo-focus"]')){
      const n=Number(b.dataset.value),t=task(b.dataset.task);
      b.classList.toggle("filled",filled(t,run,n));
      if(id===t.id && active===n)b.setAttribute("aria-current","step");else b.removeAttribute("aria-current");
    }
    main.querySelector(".elo-side .source-count").innerHTML=progress(task(id),run);
  }
  function updateRow(run){
    const row=rowEl(run), sheet=main.querySelector("[data-elo-sheet]");
    if(!sheet || !row)return;
    for(const current of sheet.querySelectorAll(".answer-block[aria-current]")){
      current.removeAttribute("aria-current");
      current.querySelectorAll("[aria-keyshortcuts]").forEach(el=>el.removeAttribute("aria-keyshortcuts"));
    }
    row.setAttribute("aria-current","step");
    for(const btn of row.querySelectorAll("[data-shortcut]:enabled"))btn.setAttribute("aria-keyshortcuts",btn.dataset.shortcut);
    const t=task(run.ids[run.at]), passageEl=main.querySelector("[data-elo-passage]");
    if(passageEl && !run.finished && run.mode==="practice"){
      const guided=t.layout.practiceFormat==="reading";
      passageEl.toggleAttribute("data-guided-passage",guided);
      passageEl.innerHTML=C.visualPractice.passage(byId.get(t.id).text,guided?S.currentQuotes(t,run):[]);
    }
    updateNav(run);
  }
  function select(run,id,part){
    const index=run.ids.indexOf(id),step=S.stepFor(run,task(id));
    if(index<0 || !indices(task(id),run).includes(part))return;
    if(run.at!==index || step.at!==part){
      run.at=index;step.at=part;
      if(!run.finished)C.save(run);
      else if(C.path()[2]==="review")history.replaceState(null,"",C.runHref(run.id)+"/review/"+index);
      updateRow(run);
    }
  }
  function focusPart(run,id,i){
    select(run,id,i);
    const row=rowEl(run);
    if(row){row.focus({preventScroll:true});row.scrollIntoView({block:"nearest"});}
  }
  function focusIndex(run,index){
    const id=run.ids[index];
    if(!id || !taskEl(id))return false;
    focusPart(run,id,indices(task(id),run)[0]);return true;
  }
  function refresh(run,focus){
    const id=run.ids[run.at], section=taskEl(id);
    if(!section)return false;
    const group=byId.get(id);
    if(group.kind==="audio" && !main.querySelector(".elo-body > .source-transcript")){
      const panel=document.createElement("template");
      panel.innerHTML=sourcePanel(group,run,task(id),run.finished);
      const transcript=panel.content.querySelector(".source-transcript");
      if(transcript)main.querySelector(".elo-body > .source-player")?.after(transcript);
    }
    section.querySelector(".interactive").innerHTML=S.interactive(run,run.finished,task(id),true);
    updateRow(run);
    if(focus){
      const row=rowEl(run);
      const el=row?.querySelector(focus) || (focus===".writing-check"?section.querySelector(focus):null) || row;
      if(el){
        if(!el.matches("button,input,textarea"))el.tabIndex=-1;
        el.focus({preventScroll:true});
        if(focus===".quick-verdict")el.scrollIntoView({block:"nearest"});
      }
    }
    return true;
  }
  function restoreFocus(run){
    const map=main.querySelector(".elo-map");
    if(!map || !run)return;
    map.open=window.matchMedia("(min-width:761px)").matches;
    updateRow(run);
    if(taskEl(run.ids[run.at])!==main.querySelector("[data-elo-task]") || S.stepFor(run,task(run.ids[run.at])).at>0){
      const row=rowEl(run);
      row?.focus({preventScroll:true});
      row?.scrollIntoView({block:"nearest"});
    }
  }
  handlers["elo-focus"]=(raw,button)=>focusPart(currentRun(),button.dataset.task,Number(raw));
  handlers["elo-resume"]=(raw,button)=>{
    const run=currentRun(), id=button.closest("[data-elo-task]").dataset.eloTask;
    refresh(run);
    focusPart(run,id,Number(raw));
  };
  for(const type of ["focusin","click","input"])main.addEventListener(type,event=>{
    const section=event.target.closest("[data-elo-task]"),run=currentRun();
    if(!section || !run)return;
    const t=task(section.dataset.eloTask),row=event.target.closest("[data-item]");
    select(run,t.id,row?Number(row.dataset.item):S.stepFor(run,t).at);
    if(type!=="focusin")queueMicrotask(()=>{if(currentRun()===run)updateNav(run);});
  },true);
  main.addEventListener("keydown",event=>{
    const sheet=event.target.closest("[data-elo-sheet]"), run=currentRun();
    if(!sheet || !run || run.finished || event.defaultPrevented || event.isComposing || event.keyCode===229 ||
      event.ctrlKey || event.altKey || event.metaKey || event.shiftKey ||
      event.target.closest("textarea,input,select,a,audio,summary,[contenteditable=true]"))return;
    const row=rowEl(run), b=event.target.closest("button");
    if(!row || (b && !b.matches(".answer-option")))return;
    let action;
    if(/^[0-9-]$/.test(event.key))action=row.querySelector('[data-shortcut="'+event.key+'"]:enabled');
    else if(event.key===" " || event.key==="Enter"){
      if(b && b.getAttribute("aria-pressed")!=="true")return;
      action=row.querySelector('[data-do="commit-part"]:enabled');
      if(!action){
        if(row.querySelector('[data-do="commit-part"]:disabled'))return;
        const rows=[...sheet.querySelectorAll(".answer-block")],following=rows[rows.indexOf(row)+1];
        if(following){
          event.preventDefault();
          if(!event.repeat)focusPart(run,following.closest("[data-elo-task]").dataset.eloTask,Number(following.dataset.item));
          return;
        }
        const check=sheet.querySelector('[data-do="check-answers"]');
        if(check){event.preventDefault();check.focus();return;}
        action=sheet.querySelector(".lesson-turn .primary");
      }
    }
    if(action){event.preventDefault();if(!event.repeat)action.click();}
  });
  C.groups=C.eloSources={source:id=>byId.get(id),has:id=>byId.has(id),checksTogether,warnBeforeChecking,expand,page,focusIndex,refresh,restoreFocus};
})();
