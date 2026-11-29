(function(){
  "use strict";
  const main = document.getElementById("main");
  if (!window.ELO_BANK?.papers?.length) {
    const help = location.protocol === "file:"
      ? "Проверьте, что папка data находится рядом с открытым HTML-файлом."
      : "Проверьте подключение к интернету и попробуйте ещё раз.";
    main.innerHTML = '<section class="page-title"><h1>Банк заданий не загрузился</h1><p>'+help+'</p><button type="button" class="primary">Повторить загрузку</button></section>';
    main.querySelector("button").addEventListener("click",()=>location.reload());

    return;
  }
  const R = window.EloRules;
  const school = window.ELO_BANK.school || "elo";
  const {papers, files} = window.ELO_BANK;
  papers.sort((a,b) => b.year.localeCompare(a.year) || a.stage.localeCompare(b.stage,"ru") || parseInt(a.grade)-parseInt(b.grade) || a.variant.localeCompare(b.variant,"ru",{numeric:true}));
  const byPaper = new Map(papers.map(p => [p.id,p]));
  const byTask = new Map();
  for (const p of papers) for (const t of p.tasks) byTask.set(t.id, {t,p});
  const years = [...new Set(papers.map(p => p.year))];
  const h = value => String(value ?? "").replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"})[c]);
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
  const path = () => location.hash.replace(/^#\/?/, "").split("/").filter(Boolean).map(part => {try{return decodeURIComponent(part)}catch{return ""}});
  const runHref = id => "#/run/" + encodeURIComponent(id);
  const filters = {archive:{}, practice:{size:"10",topics:new Map(),openTopics:new Set()}, sources:{}};
  const handlers = {};
  const pages = {};
  const runs = new Map();
  const key = school + "-trainer:run:v1:";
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
      if (oldSelfMark || ((task?.layout?.conflictParts?.length || task?.layout?.reviewedKeys) && ["correct","wrong"].includes(mark.status))) {
        mark.status=R.autoStatus(task,run);
      }
    }
    runs.set(run.id,run);
  }
  function loadRuns() {
    try {
      for (let i=0; i<localStorage.length; i++) {
        const name=localStorage.key(i);
        if (!name?.startsWith(key)) continue;
        try {const run=JSON.parse(localStorage.getItem(name)); restoreRun(run);} catch {/* One invalid record must not hide the rest. */}
      }
    } catch {notify("Браузер ограничил сохранение. Ответы сохранятся только в этой вкладке.");}
  }
  function notify(message) {
    const node=document.getElementById("notice");node.textContent=message;node.hidden=false;
  }
  function save(run) {
    run.updated = Date.now();
    runs.set(run.id,run);
    try {localStorage.setItem(key+run.id,JSON.stringify(run));}catch{notify("Браузер не смог сохранить попытку на диске. Завершите её в этой вкладке.");}
  }
  function start(mode,title,ids,paperId=null,partScope=null,assignment=null) {
    if (!ids.length) return;
    const sources=C.spbuGroups || C.eloSources;
    if (mode==="practice" && sources && !partScope && !assignment) ids=sources.expand(ids);
    const run = {id:crypto.randomUUID?.() || Date.now().toString(36)+Math.random().toString(36).slice(2),mode,title,paperId,ids,at:0,answers:{},marks:{},finished:false,started:Date.now()};
    if (partScope) run.partScope=partScope;
    if (assignment) run.assignment=assignment;
    save(run);
    if(path()[0]==="assignment")location.replace(runHref(run.id));
    else location.hash=runHref(run.id);
    return run;
  }
  let previousHash;
  function render(reset=false){
    const [route=school === "spbu" ? "archive" : "home",id,sub,index]=path();
    const name = Object.hasOwn(pages,route) ? route : "home";
    if (location.hash !== previousHash && name === "practice" &&
        id === "grade" && C.grades.includes(sub)) {
      Object.assign(filters[name], {grade:sub, year:"", stage:""});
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
      C.spbuGroups?.restoreFocus(runs.get(id));
      C.eloSources?.restoreFocus(runs.get(id));
    }
  }
  const C=window.EloApp={R,school,papers,files,byPaper,byTask,main,years,h,button,field,taskCount,paperCount,gradeName,localFile,linkFile,path,runHref,filters,handlers,pages,runs,save,start,render};
  loadRuns();
  window.addEventListener("storage", e => {
    if (!e.key?.startsWith(key) || !e.newValue) return;
    try { const run=JSON.parse(e.newValue); if(validRun(run)) {restoreRun(run);if (document.activeElement?.closest("input,textarea,select")==null) render();}} catch {}
  });
  main.addEventListener("click", e => {
    const b=e.target.closest("[data-do]");
    if(b && handlers[b.dataset.do]) handlers[b.dataset.do](b.dataset.value,b);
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
  window.addEventListener("hashchange",()=>{ if (location.hash==="#main") return; render(true);});
  window.addEventListener("DOMContentLoaded",()=>render(),{once:true});
})();
