(function(){
  "use strict";
  const C = window.OlympiadShell;
  const bank = window.OLYMPIAD_BANK;
  if (!C || !bank?.papers?.length || (bank.school && bank.school !== C.school)) return;
  const {R, main, school, olympiad, h, path, runHref, pages, handlers} = C;
  const {papers, files = {}} = bank;
  papers.sort((a,b) => b.year.localeCompare(a.year) || a.stage.localeCompare(b.stage,"ru") || parseInt(a.grade)-parseInt(b.grade) || (a.variant || "").localeCompare(b.variant || "","ru",{numeric:true}));
  const byPaper = new Map(papers.map(p => [p.id,p]));
  const byTask = new Map();
  for (const p of papers) for (const t of p.tasks) byTask.set(t.id, {t,p});
  const years = [...new Set(papers.map(p => p.year))];
  const button = (action,label,cls="",value="",extra="") => `<button type="button" class="${cls}" data-do="${action}" data-value="${h(value)}" ${extra}>${h(label)}</button>`;
  const field = (label,name,options,current,all) => `<label class="filter"><span>${h(label)}</span><select data-filter="${name}">${all === null ? "" : `<option value="">${h(all)}</option>`}${options.map(o => {const [val,txt]=Array.isArray(o)?o:[o,o];return `<option value="${h(val)}"${String(current)===String(val)?" selected":""}>${h(txt)}</option>`;}).join("")}</select></label>`;
  const taskCount = n => R.numeral(n,["задание","задания","заданий"]);
  const paperCount = n => R.numeral(n,["комплект","комплекта","комплектов"]);
  const gradeName = g => g + (/[–-]/.test(g) ? " классы" : " класс");
  const localFile = rel => files[String(rel || "").normalize("NFC")];
  const linkFile = (rel,label,page) => {
    const path = localFile(rel);
    const download = /\.docx?$/i.test(path || "") ? ` download="${h(rel.split("/").at(-1))}"` : "";
    return path ? `<a${download} href="${h(path)}${Number(page)>0 && /\.pdf$/i.test(path) ? "#page="+Number(page) : ""}" target="_blank" rel="noopener">${h(label || rel.split("/").at(-1))}</a>` : "";
  };
  const filters = {archive:{}, practice:{size:"10",topics:new Map(),openTopics:new Set()}, sources:{}};
  const runs = new Map();
  const store = C.runStorage;
  const memoryOnly = new Set();
  const validRun = run => run && typeof run.id === "string" && Array.isArray(run.ids) && run.ids.length && run.ids.every(id=>byTask.has(id)) && run.answers && run.marks;
  function restoreRun(run) {
    if (!validRun(run)) return;
    // Open corrections used to store a single string, including unfinished drafts.
    for (const id of Object.keys(run.answers)) {
      if (byTask.get(id)?.t.parts?.[0]?.inputKind === "correction" && typeof run.answers[id] === "string") {
        run.answers[id] = [run.answers[id]];
      }
    }
    for (const [id,mark] of Object.entries(run.marks)) {
      const task=byTask.get(id)?.t;
      const oldSelfMark = mark.status === "self" && task?.parts?.[0]?.inputKind === "correction";
      if (oldSelfMark || (task?.mode === "auto" && ["correct","wrong"].includes(mark.status))) {
        mark.status=R.autoStatus(task,run);
      }
    }
    runs.set(run.id,run);
    store.track(run);
    return run;
  }
  function loadRuns() {
    try {
      for (const id of store.loadIds()) {
        try {restoreRun(store.read(id));} catch {/* One invalid record must not hide the rest. */}
      }
    } catch {notify("Браузер ограничил сохранение. Ответы сохранятся только в этой вкладке.");}
  }
  function notify(message) {
    const node=document.getElementById("notice");node.textContent=message;node.hidden=false;
  }
  function syncRun(id,catchUp=true) {
    const current=runs.get(id);
    if(memoryOnly.has(id))return current;
    const active=path()[0]==="run" && path()[1]===id;
    try {return restoreRun(store.read(id,active && current ? store.position(current) : null,catchUp)) || current;}
    catch {return current;}
  }
  function save(run) {
    run.updated = Date.now();
    runs.set(run.id,run);
    if(memoryOnly.has(run.id))return;
    try {
      if(!store.write(run)){syncRun(run.id);queueMicrotask(()=>render());}
    } catch {
      memoryOnly.add(run.id);
      notify("Браузер не смог сохранить попытку на диске. Завершите её в этой вкладке.");
    }
  }
  function start(mode,title,ids,paperId=null,partScope=null,assignment=null,fromStudentLink=false) {
    if (!ids.length) return;
    const sources=C.groups;
    if (mode==="practice" && sources?.expand && !partScope && !assignment) ids=sources.expand(ids);
    const run = {id:crypto.randomUUID?.() || Date.now().toString(36)+Math.random().toString(36).slice(2),mode,title,paperId,ids,at:0,answers:{},marks:{},finished:false,started:Date.now()};
    if (partScope) run.partScope=partScope;
    if (assignment) run.assignment=assignment;
    if (fromStudentLink) run.fromStudentLink=true;
    save(run);
    if(path()[0]==="assignment")location.replace(runHref(run.id));
    else location.hash=runHref(run.id);
    return run;
  }
  let previousHash;
  function render(reset=false){
    const [route=olympiad.defaultRoute,id,sub,index]=path();
    const name = Object.hasOwn(pages,route) ? route : "home";
    if (location.hash !== previousHash && name === "practice" &&
        id === "grade" && (sub === "all" || C.grades.includes(sub))) {
      Object.assign(filters[name], {grade:sub === "all" ? "" : sub, year:"", stage:""});
    }
    previousHash = location.hash;
    const nav = name==="run" ? (runs.get(id)?.mode==="exam" ? "archive" : "practice") : name==="compare" ? "progress" : name;
    for (const a of document.querySelectorAll(".mast nav a")) {
      if (a.dataset.route===nav) a.setAttribute("aria-current","page"); else a.removeAttribute("aria-current");
    }
    const focusExercise = reset || document.activeElement===document.body || !!document.activeElement?.closest(".exercise");
    const html=pages[name](id,sub,index);
    const playing=main.querySelector("audio[data-run]");
    if(playing) {
      const view=document.createElement("template");
      view.innerHTML=html;
      const nextPlayer=view.content.querySelector("audio[data-run]");
      if(nextPlayer && nextPlayer.dataset.run===playing.dataset.run && nextPlayer.getAttribute("src")===playing.getAttribute("src")){
        // Keep the media element (and its playhead, speed and volume) between questions.
        const oldNodes=[...main.childNodes];
        const slot=document.createComment("player");
        nextPlayer.replaceWith(slot);
        main.append(view.content);
        const parent=slot.parentNode;
        const resume=!playing.paused && !playing.ended;
        if(parent.moveBefore)parent.moveBefore(playing,slot);
        else parent.insertBefore(playing,slot);
        // Chromium can leave the native controls blank after moving a playing element.
        if(playing.controls){playing.controls=false;playing.controls=true;}
        slot.remove();
        oldNodes.forEach(node=>node.remove());
        if(resume && playing.paused)playing.play().catch(()=>{});
      } else main.replaceChildren(view.content);
    } else main.innerHTML=html;
    C.updateMast(name);
    if (name === "archive") {
      const selected = main.querySelector('.archive-year[aria-pressed="true"]');
      if (selected && selected.parentElement.scrollWidth > selected.parentElement.clientWidth) {
        selected.parentElement.scrollLeft = selected.offsetLeft - selected.parentElement.clientWidth / 2 + selected.offsetWidth / 2;
      }
    }
    const exercise=main.querySelector(".exercise[tabindex]");
    if (focusExercise && exercise) exercise.focus({preventScroll:true});
    else if (reset) main.focus({preventScroll:true});
    if (reset) window.scrollTo(0,0);
    if (name === "run") {
      if(runs.has(id))store.remember(runs.get(id));
      C.groups?.restoreFocus?.(runs.get(id));
    }
  }
  Object.assign(C, {bank,papers,files,byPaper,byTask,years,button,field,taskCount,paperCount,gradeName,
    localFile,linkFile,filters,runs,save,syncRun,start,render});
  window.OlympiadApp = window.EloApp = C;
  loadRuns();
  // Keep the IME and caret in the field the learner is editing.
  let composing=false, deferred=false;
  function refreshSharedRun() {
    if(composing){deferred=true;return;}
    const active=document.activeElement;
    const inputs=() => [...main.querySelectorAll("[data-response],[data-group-input]")];
    const index=inputs().indexOf(active);
    const caret=index>=0?[active.selectionStart,active.selectionEnd,active.selectionDirection]:null;
    render();
    const next=caret && inputs()[index];
    if(next && !next.readOnly){
      next.focus({preventScroll:true});
      next.setSelectionRange(...caret);
    }
  }
  function beforeRunAction() {
    const [route,id]=path();
    if(route!=="run" || memoryOnly.has(id))return;
    try {
      if(!store.hasPending(id))return;
      const before=runs.get(id), run=syncRun(id);
      if(!before?.finished && run?.finished)queueMicrotask(refreshSharedRun);
    } catch { /* In-memory attempts still work. */ }
  }
  for(const type of ["focusin","click","input","keydown"])main.addEventListener(type,beforeRunAction,true);
  main.addEventListener("compositionstart",()=>{composing=true;});
  main.addEventListener("compositionend",()=>{
    composing=false;
    if(deferred){deferred=false;setTimeout(refreshSharedRun,0);}
  });
  window.addEventListener("storage", e => {
    if(e.storageArea!==localStorage)return;
    const id=store.changedId(e.key,e.newValue);
    if(!id)return;
    const before=runs.get(id);
    const run=syncRun(id,false);
    if(!run || !pages[path()[0] || olympiad.defaultRoute])return;
    if(path()[0]==="run"){
      if(path()[1]!==id)return;
      const content=r=>r && [r.ids,r.answers,r.marks,r.steps,r.finished];
      if(JSON.stringify(content(before))!==JSON.stringify(content(run)))refreshSharedRun();
    }else if(!document.activeElement?.closest("input,textarea,select"))render();
  });
  main.addEventListener("change",e=>{
    const el=e.target;
    if (!el.dataset.filter) return;
    const section=path()[0] || "archive";
    if (!filters[section]) return;
    if (section === "practice" && el.dataset.filter === "grade" && path()[1] === "grade") {
      history.replaceState(null, "", "#/" + section);
    }
    filters[section][el.dataset.filter]=el.value;
    if (section === "archive") C.writeArchiveLink();
    if(section==="practice"){
      filters.practice.showFilters=!!main.querySelector(".practice-refine")?.open;
    }
    render();
    main.querySelector(`[data-filter="${el.dataset.filter}"]`)?.focus({preventScroll:true});
  });
})();
