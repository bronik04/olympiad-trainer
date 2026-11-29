(function(){
  "use strict";
  const C=window.OlympiadApp;
  if (!C) return;
  const {R, byTask, runs, pages, handlers, h, button, labelFor, describe}=C;
  const names={correct:"Верно", wrong:"Ошибка", skipped:"Пропущено", outside:"Вне попытки", disputed:"Расхождение в ключе"};
  const finished=()=>[...runs.values()].filter(run=>run.finished).sort((a,b)=>a.started-b.started || a.id.localeCompare(b.id));
  const address=(a,b,task)=>"#/compare/"+[a.id,b.id,...(task?[task]:[])].map(encodeURIComponent).join("/");
  function commonTasks(first,second) {
    const olderIds=new Set(first.ids);
    return second.ids.filter(id=>{
      if (!olderIds.has(id)) return false;
      const {t}=byTask.get(id);
      if (t.mode!=="auto" || !t.parts?.length) return false;
      const older=R.partIndices(t,first), newer=R.partIndices(t,second);
      return newer.some(i=>older.includes(i) && (R.hasAnswer(first.answers[id]?.[i]) || R.hasAnswer(second.answers[id]?.[i])));
    });
  }
  // For each run, find the most recent earlier run with a shared, answered item.
  function comparisons(history) {
    const seen=new Map(), answered=new Map(), previous=new Map();
    for (const [n,run] of history.entries()) {
      let latest=-1;
      for (const id of run.ids) {
        const {t}=byTask.get(id);
        if (t.mode!=="auto" || !t.parts?.length) continue;
        for (const i of R.partIndices(t,run)) {
          const slot=id+"/"+i, filled=R.hasAnswer(run.answers[id]?.[i]);
          latest=Math.max(latest,(filled?seen:answered).get(slot) ?? -1);
          seen.set(slot,n);
          if (filled) answered.set(slot,n);
        }
      }
      if (latest>=0) previous.set(run,history[latest]);
    }
    return previous;
  }
  function findPair(history,previous,wanted) {
    const last=wanted || [...previous.keys()].at(-1);
    if (previous.has(last)) return [previous.get(last),last];
    if (wanted) {
      const later=history.slice(history.indexOf(wanted)+1).find(r=>previous.has(r) && commonTasks(wanted,r).length);
      if (later) return [wanted,later];
    }
    return null;
  }
  C.compareLink=run=>{
    const history=finished(), pair=findPair(history,comparisons(history),run);
    if (!pair && run) return "";
    const href=pair?address(...pair):"#/compare";
    return `<a class="outline" href="${h(href)}">Сравнить попытки</a>`;
  };
  function selector(label,name,options,value) {
    return `<label class="filter"><span>${label}</span><select data-compare="${name}">${options.map(([id,text])=>`<option value="${h(id)}"${id===value?" selected":""}>${h(text)}</option>`).join("")}</select></label>`;
  }
  const date=new Intl.DateTimeFormat("ru-RU",{day:"numeric",month:"short",year:"numeric",hour:"2-digit",minute:"2-digit"});
  function runTitle(run,number) {
    return "№ "+number+" · "+date.format(run.started)+" · "+run.title;
  }
  function cell(task,run,i,status,again="") {
    const answer=run.answers[task.id]?.[i];
    const text=R.hasAnswer(answer) ? describe(task.layout.parts[i],[String(answer)]) : "";
    return `<td><span class="compare-status ${status}">${names[status]}</span>${text && status!=="outside"?'<span class="compare-answer">'+h(text)+'</span>':""}${again}</td>`;
  }
  function compareTask(t,first,second) {
    const older=R.partOutcomes(t,first), newer=R.partOutcomes(t,second);
    const indices=t.parts.map((_,i)=>i).filter(i=>older[i]!=="outside" || newer[i]!=="outside");
    const wrong=indices.filter(i=>newer[i]==="wrong");
    const correctCount=statuses=>statuses.filter(s=>s==="correct").length;
    const counts=statuses=>correctCount(statuses)+" из "+statuses.filter(s=>!["outside","disputed"].includes(s)).length;
    const rows=indices.map(i=>{
      const part=t.layout.parts[i], name=labelFor(t,i);
      let caption=h(part.stem);
      if (part.insertion) {
        const {segments,keys,word,labels=keys}=part.insertion;
        const sentence=segments.map((segment,j)=>h(segment)+(j<keys.length?'<small class="compare-position">'+h(labels[j])+'</small>':"")).join("");
        const target=t.layout.instruction.includes(word)?"":" （"+h(word)+"）";
        caption='<span lang="zh-Hans">'+sentence+target+'</span>';
      }
      const again=wrong.length>1 && newer[i]==="wrong" ? button("compare-retry","Повторить "+name,"plain retry-part",t.id,`data-index="${i}" aria-label="Повторить пункт ${h(name)}"`) : "";
      return `<tr><th scope="row"><span class="compare-letter">${h(name)}</span>${caption?'<span class="compare-stem">'+caption+'</span>':""}</th>${cell(t,first,i,older[i])}${cell(t,second,i,newer[i],again)}</tr>`;
    }).join("");
    const retry=wrong.length===1?"Повторить пункт "+labelFor(t,wrong[0]):"Повторить ошибки ("+wrong.map(i=>labelFor(t,i)).join(", ")+")";
    const {p}=byTask.get(t.id);
    return `<article class="compare-sheet"><header><p class="compare-origin">${h(C.title(p))} · Задание ${h(t.number)}</p><h2>${h(t.skill||t.topic)}</h2><p>${h(t.layout.instruction)}</p></header>
      <table class="compare-table"><caption class="visually-hidden">Ответы по пунктам задания ${h(t.number)}</caption><thead><tr><th scope="col">Пункт</th><th scope="col">Первая попытка<small>Верно ${counts(older)}</small></th><th scope="col">Вторая попытка<small>Верно ${counts(newer)}</small></th></tr></thead><tbody>${rows}</tbody></table>
      ${wrong.length?button("compare-retry",retry,"primary",t.id):""}</article>`;
  }
  pages.compare=(firstId,secondId,taskId)=>{
    const history=finished(), second=runs.get(secondId), first=runs.get(firstId);
    const valid=first?.finished && second?.finished && history.indexOf(first)<history.indexOf(second) && commonTasks(first,second).length;
    const previous=comparisons(history);
    const pair=valid ? [first,second] : findPair(history,previous);
    const heading='<section class="page-title compare-title"><a href="#/progress">К моему прогрессу</a><h1>Сравнение попыток</h1></section>';
    if (!pair) return heading+'<section class="empty"><h2>Пока нечего сравнить</h2><p>Завершите две попытки с общим заданием на проверку по ключу. В результатах первой попытки нажмите «Пройти ещё раз».</p><a href="#/progress">Открыть мои попытки</a></section>';
    const [a,b]=pair, ids=commonTasks(a,b);
    const chosen=ids.includes(taskId)?taskId:(ids.find(id=>R.partOutcomes(byTask.get(id).t,b).includes("wrong"))||ids[0]);
    const opts=list=>list.map(r=>[r.id,runTitle(r,history.indexOf(r)+1)]);
    const prior=history.slice(0,history.indexOf(b)).filter(r=>commonTasks(r,b).length);
    const later=[...previous.keys()];
    const tasks=ids.map(id=>{
      const {t,p}=byTask.get(id);
      return [id,"№ "+t.number+" · "+(t.skill||t.topic)+" · "+C.title(p)];
    });
    return heading+`<div class="compare-filters" data-first="${h(a.id)}" data-second="${h(b.id)}">
      ${selector("Первая попытка","first",opts(prior),a.id)}${selector("Вторая попытка","second",opts(later),b.id)}
      ${ids.length>1?selector("Общее задание","task",tasks,chosen):""}</div>${compareTask(byTask.get(chosen).t,a,b)}`;
  };
  C.main.addEventListener("change",event=>{
    const input=event.target, which=input.dataset.compare;
    if (!which) return;
    const {first,second}=input.closest(".compare-filters").dataset;
    let a=runs.get(first), b=runs.get(second), task;
    if (which==="first") a=runs.get(input.value);
    if (which==="second") {
      b=runs.get(input.value);
      const history=finished(), before=history.slice(0,history.indexOf(b));
      if (!before.includes(a) || !commonTasks(a,b).length) a=before.reverse().find(r=>commonTasks(r,b).length);
    }
    if (which==="task") task=input.value;
    const href=address(a,b,task);
    if (href===location.hash) return;
    window.addEventListener("hashchange",()=>C.main.querySelector(`[data-compare="${which}"]`)?.focus({preventScroll:true}),{once:true});
    location.hash=href;
  });
  handlers["compare-retry"]=(id,el)=>{
    const dataset=C.main.querySelector(".compare-filters")?.dataset;
    const run=dataset && runs.get(dataset.second), task=byTask.get(id)?.t;
    if (!run?.finished || !run.ids.includes(id) || task?.mode!=="auto") return;
    const wrong=R.partOutcomes(task,run).flatMap((status,i)=>status==="wrong"?[i]:[]);
    const selected=el.dataset.index===undefined ? wrong : wrong.filter(i=>i===Number(el.dataset.index));
    if (selected.length) C.start("practice","Повторение · "+(task.skill||task.topic),[id],null,{[id]:selected});
  };
})();
