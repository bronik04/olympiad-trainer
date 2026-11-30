/* Each blank retains its own source task, saved answer and grading record. */
(function () {
  "use strict";
  const C = window.OlympiadApp;
  if (C?.school !== "spbu") return;
  const {h, R, main, button, handlers} = C;
  const task = id => C.byTask.get(id).t;
  const currentRun = () => C.runs.get(C.path()[1]);
  const options = t => t.layout.parts[0].options;
  const value = (run,t) => String(run.answers[t.id]?.[0] || "");
  const word = (t,n) => options(t)[Number(n)-1] || "";
  const locked = (run,t) => run.finished || !!run.marks[t.id];
  const sheet = () => main.querySelector("[data-idiom-sheet]");
  const gaps = () => [...main.querySelectorAll("[data-idiom-gap]")];
  const gapIndex = el => Number(el.dataset.idiomGap);
  const currentTask = run => task(run.ids[run.at]);

  function matches(ids) {
    const tasks=ids.map(task);
    if (tasks.length<2 || !tasks.every(t=>t.display.gap && /идиом/iu.test(t.skill) && t.layout.parts[0]?.options?.length)) return false;
    const bank=options(tasks[0]);
    return tasks.every(t=>options(t).length===bank.length && options(t).every((w,i)=>w===bank[i]));
  }

  function outcome(run,t) {
    if (!locked(run,t)) return "";
    const picked=value(run,t);
    if (!picked) return "skipped";
    return R.partCorrect(t,0,picked) ? "correct" : "wrong";
  }
  const labels={correct:"Верно",wrong:"Неверно",skipped:"Без ответа"};
  const signs={correct:"✓",wrong:"×",skipped:"—"};

  function gapButton(run,t,i) {
    const n=t.display.gap, chosen=word(t,value(run,t)), status=outcome(run,t);
    const label="Пропуск "+n+(chosen?", "+chosen:"")+(status?", "+labels[status]:"");
    return '<button type="button" data-do="idiom-focus" data-value="'+i+'" data-idiom-gap="'+i+'" class="idiom-gap '+status+
      '" lang="ru" aria-pressed="'+(i===run.at)+'" aria-label="'+h(label)+'"><span class="idiom-number">'+n+'</span>'+
      (chosen?'<span class="idiom-word" lang="zh-Hans">'+h(chosen)+'</span>':'')+
      (status?'<span class="idiom-mark" aria-hidden="true">'+signs[status]+'</span>':'')+'</button>';
  }
  function passage(run,groupIds) {
    const all=groupIds.map(task), byNumber=new Map(all.map(t=>[t.display.gap,t]));
    const pattern=/[（(]\s*(\d+)\s*[）)](?:[ \t]*[_＿]+)?([。，！？；]?)/gu;
    const text=all[0].layout.material;
    let pos=0, html="";
    for (const match of text.matchAll(pattern)) {
      html+=h(text.slice(pos,match.index));
      const n=Number(match[1]), t=byNumber.get(n), i=t?run.ids.indexOf(t.id):-1;
      const gap=i>=0?gapButton(run,t,i):'<span class="idiom-unused" lang="ru" aria-label="Пропуск '+n+'">'+n+'</span>';
      html+='<span class="idiom-token">'+gap+h(match[2])+'</span>';
      pos=match.index+match[0].length;
      if (/[。！？]/u.test(match[2]) && pos<text.length && n!==all.at(-1).display.gap) html+='</p><p>';
    }
    return '<p>'+html+h(text.slice(pos))+'</p>';
  }
  function bank(run,t) {
    const picked=value(run,t), frozen=locked(run,t);
    return options(t).map((s,index)=>{
      const n=String(index+1);
      return '<button type="button" class="idiom-option" data-do="idiom-option" data-value="'+n+
        '" aria-pressed="'+(picked===n)+'" '+(frozen?'disabled':'aria-keyshortcuts="'+n+'"')+
        '><kbd aria-hidden="true">'+n+'</kbd><span lang="zh-Hans">'+h(s)+'</span></button>';
    }).join("");
  }
  function feedback(run,t) {
    const status=outcome(run,t);
    if (!status) return "";
    return '<strong>'+labels[status]+'.</strong>'+(status==="correct"?"":' Верный ответ — <span lang="zh-Hans">'+h(word(t,t.parts[0].answer))+'</span>.');
  }
  function answered(run,t) {return R.hasAnswer(run.answers[t.id]);}
  function canCheck(run,ids) {return ids.some(id=>answered(run,task(id)) && !locked(run,task(id)));}
  function page({t,p,run,review,route,mode,navigation},groupIds) {
    const members=groupIds.filter(id=>run.ids.includes(id));
    const first=run.ids.indexOf(members[0]), last=run.ids.indexOf(members.at(-1));
    const action=review?"review-jump":"jump";
    const prev=first>0?button(action,"Назад","plain",first-1):"";
    const next=last+1<run.ids.length?button(action,"Следующее задание","primary",last+1):
      review?'<a class="primary" href="'+C.runHref(run.id)+'">К результатам</a>':button("end-last","К результатам","primary");
    const check=!review && run.mode==="practice"?button("idiom-check","Проверить ответы","outline","",canCheck(run,members)?"":"disabled"):"";
    const finish=review?"":button("finish",run.mode==="exam"?"Сдать вариант":"Завершить раунд","plain");
    const stage=p.stage==="Заключительный"?"Финал":"Отбор";
    const range=task(members[0]).number+(members.length>1?"–"+task(members.at(-1)).number:"");
    const orig=C.exerciseView.sourceLink(t,run,members);
    const hint=review?"Выберите пропуск, чтобы увидеть результат и верный ответ.":
      "Выберите пропуск и нажмите на идиому или её цифру. Ответ можно заменить"+(run.mode==="exam"?" до сдачи варианта.":" до проверки.");
    return '<div class="source-work"><div class="lesson-top"><div><a href="'+route+'">'+(review?"К результатам":run.mode==="exam"?"К вариантам":"К темам")+'</a><span>'+h(mode)+'</span></div>'+navigation+'</div>'+
      '<article class="exercise spbu-card source-sheet idiom-sheet" data-source-sheet data-idiom-sheet tabindex="-1" aria-labelledby="exercise-title">'+
      '<header><p>'+h(range+" · "+stage+" "+R.year(p.year)+" · "+C.gradeName(p.grade)+" · "+p.variant)+'</p><h1 id="exercise-title">Вставьте идиомы в текст</h1>'+
      '<p class="idiom-hint">'+h(hint)+'</p></header><div class="idiom-work"><div class="idiom-passage preserve" lang="zh-Hans">'+passage(run,groupIds)+'</div>'+
      '<section class="idiom-bank" aria-labelledby="idiom-bank-title"><div class="idiom-bank-head"><h2 id="idiom-bank-title">Идиомы</h2><span data-idiom-active>Для пропуска '+t.display.gap+'</span></div>'+
      '<div class="idiom-options">'+bank(run,t)+'</div><p class="idiom-feedback" role="status">'+feedback(run,t)+'</p><div data-idiom-note>'+ (locked(run,t)?C.solutionNote(t,0,value(run,t)):"")+'</div></section></div>'+
      '<div class="idiom-actions">'+check+'<span class="source-count">Заполнено <b>'+members.filter(id=>answered(run,task(id))).length+'</b> из '+members.length+'</span></div>'+
      '<div class="lesson-turn"><div>'+prev+'</div><div>'+next+'</div></div></article><div class="idiom-foot"><span data-group-source>'+orig+'</span>'+finish+'</div></div>';
  }

  function paint(run) {
    const t=currentTask(run), body=sheet(), entries=gaps();
    for (const el of entries) {
      const i=gapIndex(el), q=task(run.ids[i]), picked=word(q,value(run,q)), status=outcome(run,q);
      el.setAttribute("aria-pressed",String(i===run.at));
      el.setAttribute("aria-label","Пропуск "+q.display.gap+(picked?", "+picked:"")+(status?", "+labels[status]:""));
      el.className="idiom-gap "+status;
      el.innerHTML='<span class="idiom-number">'+q.display.gap+'</span>'+(picked?'<span class="idiom-word" lang="zh-Hans">'+h(picked)+'</span>':'')+
        (status?'<span class="idiom-mark" aria-hidden="true">'+signs[status]+'</span>':'');
    }
    body.querySelector("[data-idiom-active]").textContent="Для пропуска "+t.display.gap;
    body.querySelector(".idiom-options").innerHTML=bank(run,t);
    body.querySelector(".idiom-feedback").innerHTML=feedback(run,t);
    body.querySelector("[data-idiom-note]").innerHTML=locked(run,t)?C.solutionNote(t,0,value(run,t)):"";
    const ids=entries.map(el=>run.ids[gapIndex(el)]);
    main.querySelector("[data-group-source]").innerHTML=C.exerciseView.sourceLink(t,run,ids);
    body.querySelector(".source-count b").textContent=ids.filter(id=>answered(run,task(id))).length;
    const check=body.querySelector('[data-do="idiom-check"]');
    if (check) check.disabled=!canCheck(run,ids);
    const map=main.querySelector(".question-map");
    if (!map) return;
    map.querySelector("summary").textContent="Задание "+(run.at+1)+" из "+run.ids.length;
    for (const cell of map.querySelectorAll(".cell")) {
      const i=Number(cell.dataset.value), q=task(run.ids[i]), status=run.marks[q.id]?.status;
      cell.classList.toggle("current",i===run.at);
      if (i===run.at) cell.setAttribute("aria-current","step"); else cell.removeAttribute("aria-current");
      if (!ids.includes(q.id)) continue;
      if (status) cell.classList.add(status);
      cell.setAttribute("aria-label","Задание "+q.number+", "+(labels[status] || (answered(run,q)?"Есть ответ":"Без ответа")));
    }
  }
  function select(run,i) {
    if (run.at===i) return;
    run.at=i;
    if (run.finished) history.replaceState(history.state,"",C.runHref(run.id)+"/review/"+i);
    else C.save(run);
    paint(run);
  }
  function focusIndex(run,i) {
    const gap=sheet()?.querySelector('[data-idiom-gap="'+i+'"]');
    if (!gap || !run) return false;
    select(run,i);
    main.querySelector(".question-map")?.removeAttribute("open");
    gap.focus({preventScroll:true});
    const bankBox=sheet().querySelector(".idiom-bank"), bounds=gap.getBoundingClientRect();
    const top=getComputedStyle(bankBox).position==="sticky" && innerWidth<=760 ? bankBox.offsetHeight+8 : 8;
    if (bounds.top<top || bounds.bottom>innerHeight-12) gap.scrollIntoView({block:"center"});
    return true;
  }
  function restoreFocus(run) {
    if (run && (run.finished || run.at!==gapIndex(gaps()[0]))) focusIndex(run,run.at);
  }
  handlers["idiom-focus"]=v=>focusIndex(currentRun(),Number(v));
  handlers["idiom-option"]=v=>{
    const run=currentRun();
    if (!run || !sheet() || run.finished) return;
    const t=currentTask(run);
    if (locked(run,t) || !word(t,v)) return;
    run.answers[t.id]=[String(v)];
    const order=gaps().map(gapIndex);
    const remain=order.filter(i=>!answered(run,task(run.ids[i])) && !locked(run,task(run.ids[i])));
    run.at=remain.find(i=>order.indexOf(i)>order.indexOf(run.at)) ?? remain[0] ?? run.at;
    C.save(run); paint(run); focusIndex(run,run.at);
  };
  handlers["idiom-check"]=()=>{
    const run=currentRun();
    if (!run || !sheet() || run.finished || run.mode!=="practice") return;
    const ids=gaps().map(el=>run.ids[gapIndex(el)]);
    if (!canCheck(run,ids)) return;
    const checked=ids.filter(id=>answered(run,task(id)) && !run.marks[id]);
    for (const id of checked) run.marks[id]={status:R.autoStatus(task(id),run),time:Date.now()};
    const examine=checked.find(id=>run.marks[id].status==="wrong") || checked[0];
    run.at=run.ids.indexOf(examine);
    C.save(run); paint(run); focusIndex(run,run.at);
  };
  main.addEventListener("focusin",event=>{
    const gap=event.target.closest("[data-idiom-gap]");
    if (gap) select(currentRun(),gapIndex(gap));
  });
  main.addEventListener("keydown",e=>{
    const target=e.target;
    if (!target.closest("[data-idiom-sheet]") || target.closest("a,summary,input,textarea") || e.isComposing || e.keyCode===229 ||
      e.altKey || e.ctrlKey || e.metaKey || e.shiftKey) return;
    if (target.closest("button") && !target.closest("[data-idiom-gap],.idiom-option")) return;
    const run=currentRun(), t=currentTask(run), order=gaps().map(gapIndex), at=order.indexOf(run.at);
    if (/^[1-9]$/u.test(e.key) && !locked(run,t) && word(t,e.key)) {
      e.preventDefault(); if (!e.repeat) handlers["idiom-option"](e.key); return;
    }
    if (e.key==="ArrowLeft" || e.key==="ArrowRight") {
      e.preventDefault();
      focusIndex(run,order[Math.max(0,Math.min(order.length-1,at+(e.key==="ArrowLeft"?-1:1)))]);
    } else if (["Backspace","Delete"].includes(e.key) && !locked(run,t)) {
      e.preventDefault(); if (!e.repeat) {delete run.answers[t.id]; C.save(run); paint(run); focusIndex(run,run.at);}
    } else if (["Enter"," "].includes(e.key) && !target.closest(".idiom-option")) {
      e.preventDefault(); if (e.repeat) return;
      const check=sheet().querySelector('[data-do="idiom-check"]:enabled');
      if (check) {check.click(); return;}
      if (at+1<order.length) focusIndex(run,order[at+1]);
      else sheet().querySelector(".lesson-turn .primary")?.click();
    }
  });
  C.spbuIdioms={matches,page,focusIndex,restoreFocus};
})();
