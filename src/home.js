(function () {
  "use strict";
  const app = window.OlympiadShell;
  if (!app) return;
  const schools = app.olympiads;
  const {h} = app;
  const here = app.school;
  function availableGrade(target, preferred) {
    const grades = Object.keys(schools[target].grades);
    if (grades.includes(preferred)) return preferred;
    return grades.includes("8") ? "8" : grades[0];
  }
  let school = here, grade = availableGrade(here);
  const selection = "olympiad-trainer:home";
  try {
    const saved = JSON.parse(localStorage.getItem(selection));
    if (saved && Object.hasOwn(schools,saved.school)) school = saved.school;
    if (saved) grade = availableGrade(school, saved.grade);
  } catch { /* Selection also travels in the home URL. */ }

  function entry(route, target = school) {
    return (target === here ? "" : schools[target].entry) + "#/" + route;
  }
  function href(route, target = school, selectedGrade = grade) {
    return entry(route + (["practice","archive"].includes(route) ? "/grade/" + encodeURIComponent(selectedGrade || "all") : ""), target);
  }
  function homeRoute(target, selectedGrade) {
    return "home/" + encodeURIComponent(target) + "/" + encodeURIComponent(selectedGrade);
  }
  function gradeButtons() {
    return Object.keys(schools[school].grades).map(g =>
      '<button type="button" data-do="home-grade" data-value="'+h(g)+'" aria-pressed="'+(g===grade)+'">'+h(g)+'<span> класс</span></button>'
    ).join("");
  }
  function savedDraft(target) {
    let latest;
    const prefix = target + "-trainer:run:v1:";
    try {
      for (const key of Object.keys(localStorage)) {
        if (!key?.startsWith(prefix)) continue;
        let run;
        try { run = JSON.parse(localStorage.getItem(key)); } catch { continue; }
        if (!run?.id || !run.ids?.length || run.finished) continue;
        let cursor;
        try { cursor = JSON.parse(localStorage.getItem(target+"-trainer:cursor:v1:"+run.id)); } catch {}
        run.updated = Math.max(run.updated || 0, cursor?.updated || 0);
        if (!latest || run.updated > latest.updated) latest = run;
      }
    } catch { /* The chooser also works when local history is unavailable. */ }
    return latest;
  }

  app.resumeCard = (target = here) => {
    const hasBank = target === here && app.runs;
    const run = hasBank ? app.sortRuns().find(r => !r.finished) : savedDraft(target);
    if (!run) return "";
    let detail = "Открыть →";
    if (hasBank) {
      const counts = app.R.responseSummary(run, app.byTask);
      detail = "Отвечено " + counts.answered + " из " + counts.total + " →";
    }
    const link = (target === here ? "" : schools[target].entry) + app.runHref(run.id);
    return `<a class="resume-round" data-resume-run href="${h(link)}"><span><strong>Продолжить ${run.mode === "exam" ? "вариант" : "тренировку"}</strong><small>${h(run.title)}</small></span><span>${detail}</span></a>`;
  };

  function total() {
    const selected = schools[school];
    return app.R.numeral(selected.grades[grade], selected.nounForms) + " в архиве";
  }
  function syncSelection() {
    for (const input of app.main.querySelectorAll("[name=olympiad]")) input.checked = input.value === school;
    for (const button of app.main.querySelectorAll("[data-do=home-grade]")) button.setAttribute("aria-pressed", String(grade === button.dataset.value));
    for (const link of app.main.querySelectorAll("[data-destination]")) link.href = href(link.dataset.destination);
    document.getElementById("home-resume").innerHTML=app.resumeCard(school);
    document.getElementById("home-group").textContent = schools[school].short + " · " + grade + " класс";
    document.getElementById("home-total").textContent = total();
  }
  function choose() {
    history.replaceState(history.state, "", "#/" + homeRoute(school, grade));
    try { localStorage.setItem(selection, JSON.stringify({school,grade})); } catch {}
    syncSelection();
    app.updateMast("home");
  }
  app.handlers["home-grade"] = value => {
    if (Object.hasOwn(schools[school].grades,value)) { grade = value; choose(); }
  };
  app.main.addEventListener("change", event => {
    if (event.target.name !== "olympiad" || !Object.hasOwn(schools,event.target.value)) return;
    school = event.target.value;
    grade = availableGrade(school, grade);
    app.main.querySelector(".home-grades").innerHTML = gradeButtons();
    choose();
  });

  let sectionGrade = "";
  app.updateMast = name => {
    const isHome = name === "home";
    const filterGrade = app.filters[name]?.grade;
    if (isHome) sectionGrade = grade;
    else if (name === "practice" || name === "archive") {
      sectionGrade = filterGrade || "";
      if (sectionGrade) grade = availableGrade(here, sectionGrade);
    }
    const target = isHome ? school : here;
    const label = schools[target];
    const sub = isHome ? "Китайский язык" : label.short + " · Китайский язык";
    const brand = document.querySelector(".brand");
    brand.querySelector("small").textContent = sub;
    brand.href = entry(homeRoute(target, grade), app.homeSchool);
    brand.setAttribute("aria-label","Олимпиадный тренажёр — на главную");
    document.title = isHome ? "Олимпиадный тренажёр · Китайский язык" : label.short + " · Олимпиадный тренажёр";
    for (const link of document.querySelectorAll(".mast nav a")) {
      link.href = href(link.dataset.route, target, sectionGrade);
    }
    document.querySelector("footer > span").textContent = isHome ? "Олимпиадный тренажёр · Китайский язык" : label.name;
    document.querySelector("footer > a").href = entry("sources",target);
  };

  app.pages.home = (which, selectedGrade) => {
    if (Object.hasOwn(schools,which)) school = which;
    else if (Object.hasOwn(schools[app.homeSchool].grades,which)) { school = app.homeSchool; selectedGrade = which; }
    grade = availableGrade(school, selectedGrade || grade);
    const cards = Object.entries(schools).map(([id,s]) => {
      const seasons = app.R.numeral(s.seasons,["учебный сезон","учебных сезона","учебных сезонов"]);
      return '<label><input type="radio" name="olympiad" aria-label="'+h(s.name)+'" value="'+h(id)+'" '+(id===school?"checked":"")+'><span class="card-copy"><strong>'+h(s.name)+'</strong><b class="school-short">'+h(s.short)+'</b><small>'+h(s.short)+' · '+h(seasons)+'</small></span></label>';
    }).join("");
    return `<div class="elo-home"><section class="home-heading chooser-heading"><h1>Выберите олимпиаду</h1></section>
      <fieldset class="org-choices"><legend class="visually-hidden">Олимпиада по китайскому языку</legend>${cards}</fieldset>
      <div class="choose-grade"><span>Мой класс</span><div class="home-grades" role="group" aria-label="Класс">
      ${gradeButtons()}
      </div></div>
      <div id="home-resume">${app.resumeCard(school)}</div>
      <section class="home-spread" aria-labelledby="home-group"><div class="home-band" aria-live="polite" aria-atomic="true"><strong id="home-group">${h(schools[school].short)} · ${h(grade)} класс</strong><span id="home-total">${h(total())}</span></div>
      <div class="home-leaves"><article><div class="home-leaf-title"><span lang="zh-Hans" aria-hidden="true">练</span><h2>Практика по темам</h2></div>
      <p>Выберите одну или несколько тем и соберите раунд из заданий олимпиады.</p><a class="primary" data-destination="practice" href="${h(href("practice"))}">Выбрать темы <span aria-hidden="true">→</span></a></article>
      <article><div class="home-leaf-title"><span lang="zh-Hans" aria-hidden="true">卷</span><h2>Варианты по годам</h2></div><p>Выберите учебный год и решите вариант для своего класса.</p>
      <a class="outline" data-destination="archive" href="${h(href("archive"))}">К вариантам <span aria-hidden="true">→</span></a></article></div></section>
      <a class="home-progress" data-destination="progress" href="${h(href("progress"))}"><b>Мой прогресс</b><span>Попытки по выбранной олимпиаде</span><span aria-hidden="true">→</span></a></div>`;
  };
})();
