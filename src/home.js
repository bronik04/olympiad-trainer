(function () {
  "use strict";
  const app = window.EloApp;
  if (!app) return;
  const grades = app.grades = ["7", "8", "9", "10", "11"];
  const schools = {
    elo: {short:"ЕЛО", name:"Евразийская лингвистическая олимпиада", entry:"index.html"},
    spbu: {short:"СПбГУ", name:"Олимпиада школьников СПбГУ", entry:"spbu.html"}
  };
  const here = app.school;
  let school = here, grade = "8";
  const selection = "olympiad-trainer:home";
  try {
    const saved = JSON.parse(localStorage.getItem(selection));
    if (saved && Object.hasOwn(schools,saved.school)) school = saved.school;
    if (saved && grades.includes(saved.grade)) grade = saved.grade;
  } catch { /* Selection also travels in the home URL. */ }

  function entry(route, target = school) {
    return (target === here ? "" : schools[target].entry) + "#/" + route;
  }
  function href(route) {
    return entry(route + (["practice","archive"].includes(route) ? "/grade/" + grade : ""));
  }
  function total() {
    const count = window.OLYMPIAD_CATALOG[school].grades[grade];
    const forms = school === "spbu" ? ["комплект","комплекта","комплектов"] : ["вариант","варианта","вариантов"];
    return app.R.numeral(count,forms) + " в архиве";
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
    history.replaceState(history.state, "", "#/home/" + school + "/" + grade);
    try { localStorage.setItem(selection, JSON.stringify({school,grade})); } catch {}
    syncSelection();
    app.updateMast("home");
  }
  app.handlers["home-grade"] = value => {
    if (grades.includes(value)) { grade = value; choose(); }
  };
  app.main.addEventListener("change", event => {
    if (event.target.name !== "olympiad" || !Object.hasOwn(schools,event.target.value)) return;
    school = event.target.value;
    choose();
  });

  app.updateMast = name => {
    const isHome = name === "home";
    const filterGrade = app.filters[name]?.grade;
    if (!isHome && grades.includes(filterGrade)) grade = filterGrade;
    const target = isHome ? school : here;
    const label = schools[target];
    const sub = isHome ? "Китайский язык" : label.short + " · Китайский язык";
    const brand = document.querySelector(".brand");
    brand.querySelector("small").textContent = sub;
    brand.href = entry("home/" + target + "/" + grade, "elo");
    brand.setAttribute("aria-label","Олимпиадный тренажёр — на главную");
    document.title = isHome ? "Олимпиадный тренажёр · Китайский язык" : label.short + " · Олимпиадный тренажёр";
    for (const link of document.querySelectorAll(".mast nav a")) {
      link.href = isHome ? href(link.dataset.route) : entry(link.dataset.route, here);
    }
    document.querySelector("footer > span").textContent = isHome ? "Олимпиадный тренажёр · Китайский язык" : label.name;
    document.querySelector("footer > a").href = entry("sources",target);
  };

  app.pages.home = (which, selectedGrade) => {
    if (Object.hasOwn(schools,which)) school = which;
    else if (grades.includes(which)) { school = "elo"; selectedGrade = which; }
    if (grades.includes(selectedGrade)) grade = selectedGrade;
    const cards = Object.entries(schools).map(([id,s]) => {
      const seasons = app.R.numeral(window.OLYMPIAD_CATALOG[id].seasons,["учебный сезон","учебных сезона","учебных сезонов"]);
      return '<label><input type="radio" name="olympiad" value="'+id+'" '+(id===school?"checked":"")+'><span class="card-copy"><strong>'+s.name+'</strong><small>'+s.short+' · '+seasons+'</small></span></label>';
    }).join("");
    return `<div class="elo-home"><section class="home-heading chooser-heading"><h1>Выберите олимпиаду</h1></section>
      <fieldset class="org-choices"><legend class="visually-hidden">Олимпиада по китайскому языку</legend>${cards}</fieldset>
      <div class="choose-grade"><span>Мой класс</span><div class="home-grades" role="group" aria-label="Класс">
      ${grades.map(g => '<button type="button" data-do="home-grade" data-value="'+g+'" aria-pressed="'+(g===grade)+'">'+g+'<span> класс</span></button>').join("")}
      </div></div>
      <div id="home-resume">${app.resumeCard(school)}</div>
      <section class="home-spread" aria-labelledby="home-group"><div class="home-band" aria-live="polite" aria-atomic="true"><strong id="home-group">${schools[school].short} · ${grade} класс</strong><span id="home-total">${total()}</span></div>
      <div class="home-leaves"><article><div class="home-leaf-title"><span lang="zh-Hans" aria-hidden="true">练</span><h2>Практика по темам</h2></div>
      <p>Соберите раунд из заданий по грамматике, лексике или иероглифике.</p><a class="primary" data-destination="practice" href="${href("practice")}">Выбрать темы <span aria-hidden="true">→</span></a></article>
      <article><div class="home-leaf-title"><span lang="zh-Hans" aria-hidden="true">卷</span><h2>Варианты по годам</h2></div><p>Выберите сезон и пройдите отборочный или заключительный этап для своего класса.</p>
      <a class="outline" data-destination="archive" href="${href("archive")}">К вариантам <span aria-hidden="true">→</span></a></article></div></section>
      <a class="home-progress" data-destination="progress" href="${href("progress")}"><b>Мой прогресс</b><span>Попытки по выбранной олимпиаде</span><span aria-hidden="true">→</span></a></div>`;
  };
})();
